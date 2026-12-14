<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\MemberResource;
use App\Mail\PasswordOtpMail;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class MemberAuthController extends Controller
{
    // Thời hạn hiệu lực của OTP (phút)
    private const OTP_MINUTES = 5;

    // POST /api/auth/register — Đăng ký thành viên
    public function register(RegisterRequest $request): JsonResponse
    {
        $member = Member::create($request->validated()); // password tự băm nhờ cast 'hashed'

        $token = $member->createToken('member-token')->plainTextToken;

        return response()->json([
            'message'    => 'Đăng ký thành công.',
            'token'      => $token,
            'token_type' => 'Bearer',
            'member'     => new MemberResource($member->refresh()),
        ], 201);
    }

    // POST /api/auth/login — Đăng nhập
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $member = Member::where('email', $data['email'])->first();

        // Không tiết lộ là sai email hay sai mật khẩu
        if (! $member || ! Hash::check($data['password'], $member->password)) {
            return response()->json(['message' => 'Email hoặc mật khẩu không đúng.'], 401);
        }

        if ($member->status !== 1) {
            return response()->json(['message' => 'Tài khoản đã bị khóa.'], 403);
        }

        $token = $member->createToken('member-token')->plainTextToken;

        return response()->json([
            'message'    => 'Đăng nhập thành công.',
            'token'      => $token,
            'token_type' => 'Bearer',
            'member'     => new MemberResource($member),
        ]);
    }

    // POST /api/auth/logout — Đăng xuất: xóa token đang dùng
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Đã đăng xuất.']);
    }

    // GET /api/auth/me — Thông tin tài khoản đang đăng nhập
    public function me(Request $request): MemberResource
    {
        return new MemberResource($request->user());
    }

    // PUT /api/auth/me — Cập nhật hồ sơ thành viên
    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'phone'     => ['nullable', 'string', 'max:20'],
            'address'   => ['nullable', 'string', 'max:255'],
        ], [
            'full_name.required' => 'Vui lòng nhập họ và tên.',
        ]);

        $member = $request->user();
        $member->update([
            'full_name' => trim($data['full_name']),
            'phone'     => isset($data['phone']) && trim((string) $data['phone']) !== '' ? trim((string) $data['phone']) : null,
            'address'   => isset($data['address']) && trim((string) $data['address']) !== '' ? trim((string) $data['address']) : null,
        ]);

        return response()->json([
            'message' => 'Cập nhật thông tin tài khoản thành công.',
            'data'    => new MemberResource($member->fresh()),
        ]);
    }

    // POST /api/auth/password/otp — Bước 1: kiểm tra mật khẩu hiện tại, gửi OTP vào email
    public function sendPasswordOtp(Request $request): JsonResponse
    {
        $data = $request->validate(
            ['current_password' => ['required', 'string']],
            ['current_password.required' => 'Vui lòng nhập mật khẩu hiện tại.'],
        );

        $member = $request->user();

        if (! Hash::check($data['current_password'], $member->password)) {
            return response()->json([
                'message' => 'Mật khẩu hiện tại không đúng.',
                'errors'  => ['current_password' => ['Mật khẩu hiện tại không đúng.']],
            ], 422);
        }

        // Sinh mã 6 chữ số, giữ số 0 ở đầu (ví dụ 004215)
        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        // reset_token, reset_expires không có trong $fillable -> dùng forceFill()->save()
        $member->forceFill([
            'reset_token'   => Hash::make($otp), // chỉ lưu bản băm
            'reset_expires' => now()->addMinutes(self::OTP_MINUTES),
        ])->save();

        Mail::to($member->email)->send(
            new PasswordOtpMail($member->full_name, $otp, self::OTP_MINUTES)
        );

        return response()->json([
            'message'    => 'Mã OTP đã được gửi tới email ' . $this->maskEmail($member->email) . '.',
            'expires_in' => self::OTP_MINUTES * 60, // giây
        ]);
    }

    // PUT /api/auth/password — Bước 2: xác nhận OTP và đặt mật khẩu mới
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $member = $request->user();
        $data   = $request->validated();

        // OTP hợp lệ = đã được cấp + còn hạn + khớp bản băm
        $otpValid = $member->reset_token
            && $member->reset_expires?->isFuture()
            && Hash::check($data['otp'], $member->reset_token);

        if (! $otpValid) {
            return response()->json([
                'message' => 'Mã OTP không đúng hoặc đã hết hạn.',
                'errors'  => ['otp' => ['Mã OTP không đúng hoặc đã hết hạn.']],
            ], 422);
        }

        if (Hash::check($data['password'], $member->password)) {
            return response()->json([
                'message' => 'Mật khẩu mới phải khác mật khẩu hiện tại.',
                'errors'  => ['password' => ['Mật khẩu mới phải khác mật khẩu hiện tại.']],
            ], 422);
        }

        // Đổi mật khẩu (cast 'hashed' tự băm) và hủy OTP để không dùng lại được
        $member->forceFill([
            'password'      => $data['password'],
            'reset_token'   => null,
            'reset_expires' => null,
        ])->save();

        // Đăng xuất mọi thiết bị khác, giữ lại token đang dùng
        $member->tokens()
            ->where('id', '!=', $member->currentAccessToken()->id)
            ->delete();

        return response()->json(['message' => 'Đổi mật khẩu thành công.']);
    }

    // an.nguyen@example.com -> an*******@example.com
    private function maskEmail(string $email): string
    {
        [$name, $domain] = explode('@', $email);

        return substr($name, 0, 2) . str_repeat('*', max(strlen($name) - 2, 1)) . '@' . $domain;
    }
}
