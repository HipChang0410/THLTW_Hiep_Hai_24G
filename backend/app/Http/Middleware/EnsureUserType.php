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
     * Dùng trong route: ->middleware('user.type:admin') hoặc ->middleware('user.type:member')
     * $type nhận giá trị viết sau dấu hai chấm.
     */
    public function handle(Request $request, Closure $next, string $type): Response
    {
        $classes = [
            'admin'  => Admin::class,
            'member' => Member::class,
        ];

        $user  = $request->user(); // do auth:sanctum xác định từ token
        $class = $classes[$type] ?? null;

        // Sai loại tài khoản -> 403
        if (! $class || ! $user instanceof $class) {
            return response()->json(['message' => 'Bạn không có quyền truy cập chức năng này.'], 403);
        }

        // Tài khoản bị khóa sau khi đã đăng nhập -> 403
        if ((int) $user->status !== 1) {
            return response()->json(['message' => 'Tài khoản đã bị khóa.'], 403);
        }

        return $next($request); // hợp lệ -> cho đi tiếp vào controller
    }
}
