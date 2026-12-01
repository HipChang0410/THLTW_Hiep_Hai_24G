<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\AdminResource;
use App\Models\Admin;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // 7. POST /api/admin/auth/login
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $admin = Admin::where('email', $credentials['email'])->first();

        if (! $admin || ! Hash::check($credentials['password'], $admin->password)) {
            return response()->json([
                'message' => 'Email hoặc mật khẩu quản trị viên không chính xác.',
            ], 401);
        }

        if ((int) $admin->status !== 1) {
            return response()->json([
                'message' => 'Tài khoản quản trị viên đã bị khóa.',
            ], 403);
        }

        $token = $admin->createToken('admin-token')->plainTextToken;

        return response()->json([
            'message'    => 'Đăng nhập quản trị viên thành công.',
            'token_type' => 'Bearer',
            'token'      => $token,
            'data'       => new AdminResource($admin),
        ]);
    }

    // 8. GET /api/admin/auth/me
    public function me(Request $request): AdminResource
    {
        return new AdminResource($request->user());
    }

    // 9. POST /api/admin/auth/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Đăng xuất quản trị viên thành công.',
        ]);
    }
}
