<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CouponController extends Controller
{
    // GET /api/admin/coupons
    public function index(Request $request): JsonResponse
    {
        $coupons = Coupon::query()
            ->when($request->filled('keyword'), fn ($q) =>
                $q->where('code', 'like', '%' . strtoupper(trim((string) $request->input('keyword'))) . '%'))
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $coupons,
        ]);
    }

    // POST /api/admin/coupons
    public function store(Request $request): JsonResponse
    {
        $request->merge([
            'code' => strtoupper(trim((string) $request->input('code'))),
        ]);

        $data = $request->validate([
            'code'             => ['required', 'string', 'max:50', 'unique:coupons,code'],
            'discount_type'    => ['required', Rule::in(['percent', 'fixed'])],
            'discount_value'   => ['required', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit'      => ['nullable', 'integer', 'min:1'],
            'expires_at'       => ['nullable', 'date'],
            'status'           => ['sometimes', 'boolean'],
        ]);

        if ($data['discount_type'] === 'percent' && $data['discount_value'] > 100) {
            return response()->json([
                'message' => 'Phần trăm giảm giá không được vượt quá 100%.',
            ], 422);
        }

        $data['min_order_amount'] = $data['min_order_amount'] ?? 0;
        $data['status'] = isset($data['status']) ? (int) $data['status'] : 1;

        $coupon = Coupon::create($data);

        return response()->json([
            'status' => true,
            'message' => 'Thêm mã giảm giá thành công.',
            'data' => $coupon,
        ], 201);
    }

    // PUT /api/admin/coupons/{coupon}
    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        $request->merge([
            'code' => strtoupper(trim((string) $request->input('code', $coupon->code))),
        ]);

        $data = $request->validate([
            'code'             => ['required', 'string', 'max:50', Rule::unique('coupons', 'code')->ignore($coupon->id)],
            'discount_type'    => ['required', Rule::in(['percent', 'fixed'])],
            'discount_value'   => ['required', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit'      => ['nullable', 'integer', 'min:1'],
            'expires_at'       => ['nullable', 'date'],
            'status'           => ['sometimes', 'boolean'],
        ]);

        if ($data['discount_type'] === 'percent' && $data['discount_value'] > 100) {
            return response()->json([
                'message' => 'Phần trăm giảm giá không được vượt quá 100%.',
            ], 422);
        }

        $data['min_order_amount'] = $data['min_order_amount'] ?? 0;
        if (array_key_exists('status', $data)) {
            $data['status'] = (int) $data['status'];
        }

        $coupon->update($data);

        return response()->json([
            'status' => true,
            'message' => 'Cập nhật mã giảm giá thành công.',
            'data' => $coupon->fresh(),
        ]);
    }

    // PATCH /api/admin/coupons/{coupon}/toggle
    public function toggle(Coupon $coupon): JsonResponse
    {
        $coupon->status = $coupon->status ? 0 : 1;
        $coupon->save();

        return response()->json([
            'status' => true,
            'message' => $coupon->status
                ? "Đã kích hoạt mã giảm giá {$coupon->code}."
                : "Đã tạm tắt mã giảm giá {$coupon->code}.",
            'data' => $coupon->fresh(),
        ]);
    }

    // DELETE /api/admin/coupons/{coupon}
    public function destroy(Coupon $coupon): JsonResponse
    {
        $coupon->delete();

        return response()->json([
            'status' => true,
            'message' => 'Đã xóa mã giảm giá.',
        ]);
    }
}
