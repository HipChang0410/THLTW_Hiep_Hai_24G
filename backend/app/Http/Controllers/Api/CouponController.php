<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;

class CouponController extends Controller
{
    /** GET /api/coupons - Danh sách mã giảm giá đang hoạt động cho cửa hàng */
    public function index(): JsonResponse
    {
        $coupons = Coupon::query()
            ->where('status', 1)
            ->where(function ($q) {
                $q->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->where(function ($q) {
                $q->whereNull('usage_limit')
                    ->orWhereColumn('used_count', '<', 'usage_limit');
            })
            ->orderByDesc('id')
            ->get([
                'id',
                'code',
                'discount_type',
                'discount_value',
                'min_order_amount',
                'usage_limit',
                'used_count',
                'expires_at',
                'status',
            ]);

        return response()->json([
            'status' => true,
            'data' => $coupons,
        ]);
    }
}
