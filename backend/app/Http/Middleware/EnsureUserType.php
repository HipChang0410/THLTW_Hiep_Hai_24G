<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\Member;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserType
{
    /**
     * Kiểm tra loại tài khoản đang xác thực qua Sanctum (member hoặc admin).
     */
    public function handle(Request $request, Closure $next, string $type): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Bạn chưa đăng nhập.',
            ], 401);
        }

        $expectedClass = match ($type) {
            'member' => Member::class,
            'admin'  => Admin::class,
            default  => null,
        };

        if (! $expectedClass || ! ($user instanceof $expectedClass)) {
            return response()->json([
                'message' => 'Bạn không có quyền truy cập tài nguyên này.',
            ], 403);
        }

        if (isset($user->status) && (int) $user->status !== 1) {
            return response()->json([
                'message' => 'Tài khoản của bạn đã bị khóa.',
            ], 403);
        }

        return $next($request);
    }
}
