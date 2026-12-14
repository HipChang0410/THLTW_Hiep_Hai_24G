<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminRegisterRequest;
use App\Http\Resources\AdminResource;
use App\Models\Admin;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // POST /api/admin/login
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $admin = Admin::where('username', $data['username'])->first();

        if (! $admin || ! Hash::check($data['password'], $admin->password)) {
            return response()->json(['message' => 'Tên đăng nhập hoặc mật khẩu không đúng.'], 401);
        }

        if ($admin->status !== 1) {
            return response()->json(['message' => 'Tài khoản quản trị đã bị vô hiệu hóa.'], 403);
        }

        $admin->update(['last_login' => now()]);

        return response()->json([
            'message'    => 'Đăng nhập thành công.',
            'token'      => $admin->createToken('admin-token')->plainTextToken,
            'token_type' => 'Bearer',
            'admin'      => new AdminResource($admin),
        ]);
    }

    // POST /api/admin/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Đã đăng xuất.']);
    }

    // GET /api/admin/me
    public function me(Request $request): AdminResource
    {
        return new AdminResource($request->user());
    }

    // POST /api/admin/register — admin đang đăng nhập tạo tài khoản quản trị mới
    public function register(AdminRegisterRequest $request): JsonResponse
    {
        $admin = Admin::create($request->validated());

        return (new AdminResource($admin->refresh()))
            ->additional(['message' => 'Tạo tài khoản quản trị thành công.'])
            ->response()
            ->setStatusCode(201);
    }

    // GET /api/admin/admins — danh sách tài khoản quản trị
    public function index(): JsonResponse
    {
        $admins = Admin::query()->orderBy('id')->get();

        return response()->json([
            'status' => true,
            'data'   => AdminResource::collection($admins),
        ]);
    }

    // PATCH /api/admin/admins/{admin}/status — khóa / mở khóa tài khoản quản trị
    public function toggleStatus(Request $request, Admin $admin): JsonResponse
    {
        if ($request->user()->id === $admin->id) {
            return response()->json([
                'message' => 'Không thể tự khóa tài khoản quản trị đang đăng nhập.',
            ], 422);
        }

        $admin->status = $admin->status ? 0 : 1;
        $admin->save();

        if ($admin->status === 0) {
            $admin->tokens()->delete();
        }

        return response()->json([
            'status'  => true,
            'message' => $admin->status
                ? "Đã mở khóa tài khoản quản trị @{$admin->username}."
                : "Đã khóa tài khoản quản trị @{$admin->username}.",
            'data'    => new AdminResource($admin->fresh()),
        ]);
    }
}
