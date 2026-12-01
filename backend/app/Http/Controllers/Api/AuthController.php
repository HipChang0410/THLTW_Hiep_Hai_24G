<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Http\Resources\MemberResource;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // 1. POST /api/auth/register
    public function register(RegisterRequest $request): JsonResponse
    {
        $member = Member::create(array_merge($request->validated(), [
            'status' => 1,
        ]));

        $token = $member->createToken('member-token')->plainTextToken;

        return response()->json([
            'message'    => 'Đăng ký thành viên thành công.',
            'token_type' => 'Bearer',
            'token'      => $token,
            'data'       => new MemberResource($member->refresh()),
        ], 201);
    }

    // 2. POST /api/auth/login
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $member = Member::where('email', $credentials['email'])->first();

        if (! $member || ! Hash::check($credentials['password'], $member->password)) {
            return response()->json([
                'message' => 'Email hoặc mật khẩu không chính xác.',
            ], 401);
        }

        if ((int) $member->status !== 1) {
            return response()->json([
                'message' => 'Tài khoản thành viên đã bị khóa.',
            ], 403);
        }

        $token = $member->createToken('member-token')->plainTextToken;

        return response()->json([
            'message'    => 'Đăng nhập thành công.',
            'token_type' => 'Bearer',
            'token'      => $token,
            'data'       => new MemberResource($member),
        ]);
    }

    // 3. GET /api/auth/me
    public function me(Request $request): MemberResource
    {
        return new MemberResource($request->user());
    }

    // 4. PUT /api/auth/profile
    public function updateProfile(UpdateProfileRequest $request): MemberResource
    {
        /** @var Member $member */
        $member = $request->user();
        $member->update($request->validated());

        return (new MemberResource($member->refresh()))
            ->additional(['message' => 'Cập nhật thông tin cá nhân thành công.']);
    }

    // 5. PUT /api/auth/change-password
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        /** @var Member $member */
        $member = $request->user();

        if (! Hash::check($request->validated('current_password'), $member->password)) {
            return response()->json([
                'message' => 'Mật khẩu hiện tại không chính xác.',
                'errors'  => [
                    'current_password' => ['Mật khẩu hiện tại không chính xác.'],
                ],
            ], 422);
        }

        $member->update([
            'password' => $request->validated('password'),
        ]);

        return response()->json([
            'message' => 'Đổi mật khẩu thành công.',
        ]);
    }

    // 6. POST /api/auth/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Đăng xuất thành công.',
        ]);
    }
}
