<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    // GET /api/admin/orders?status=&keyword=&per_page=
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['member:id,full_name,email,phone', 'coupon:id,code', 'items'])
            ->when($request->filled('status') && $request->input('status') !== 'all', fn ($q) =>
                $q->where('status', $request->input('status')))
            ->when($request->filled('keyword'), function ($q) use ($request) {
                $kw = trim((string) $request->input('keyword'));
                $q->where(function ($sub) use ($kw) {
                    $sub->where('order_code', 'like', "%{$kw}%")
                        ->orWhere('shipping_name', 'like', "%{$kw}%")
                        ->orWhere('shipping_phone', 'like', "%{$kw}%");
                });
            })
            ->latest();

        $orders = $query->take(100)->get();

        return response()->json([
            'status' => true,
            'data' => $orders,
        ]);
    }

    // GET /api/admin/orders/{order}
    public function show(Order $order): JsonResponse
    {
        $order->load(['member:id,full_name,email,phone,address', 'coupon:id,code', 'items']);

        return response()->json([
            'status' => true,
            'data' => $order,
        ]);
    }

    // PATCH /api/admin/orders/{order}/status
    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['pending', 'confirmed', 'shipping', 'completed', 'cancelled'])],
        ]);

        $newStatus = $validated['status'];
        $oldStatus = $order->status;

        if ($oldStatus === $newStatus) {
            return response()->json([
                'status' => true,
                'message' => 'Trạng thái đơn hàng không thay đổi.',
                'data' => $order->load(['member:id,full_name,email,phone', 'coupon:id,code', 'items']),
            ]);
        }

        try {
            DB::transaction(function () use ($order, $oldStatus, $newStatus) {
                $order->load('items');

                // Nếu hủy đơn: hoàn trả tồn kho cho các sản phẩm
                if ($newStatus === 'cancelled' && $oldStatus !== 'cancelled') {
                    foreach ($order->items as $item) {
                        Product::where('id', $item->product_id)->increment('qty', $item->quantity);
                    }
                }

                // Nếu khôi phục từ trạng thái đã hủy: kiểm tra và trừ lại tồn kho
                if ($oldStatus === 'cancelled' && $newStatus !== 'cancelled') {
                    foreach ($order->items as $item) {
                        $product = Product::where('id', $item->product_id)->lockForUpdate()->first();
                        if (! $product || $product->qty < $item->quantity) {
                            throw new \RuntimeException(
                                "Không đủ tồn kho để mở lại đơn hàng cho sản phẩm '{$item->product_name}'."
                            );
                        }
                        $product->decrement('qty', $item->quantity);
                    }
                }

                $order->status = $newStatus;
                $order->save();
            });

            $labels = [
                'pending' => 'Chờ xác nhận',
                'confirmed' => 'Đã xác nhận',
                'shipping' => 'Đang giao hàng',
                'completed' => 'Hoàn thành',
                'cancelled' => 'Đã hủy',
            ];

            return response()->json([
                'status' => true,
                'message' => "Đã cập nhật trạng thái đơn {$order->order_code} sang '" . ($labels[$newStatus] ?? $newStatus) . "'.",
                'data' => $order->fresh()->load(['member:id,full_name,email,phone', 'coupon:id,code', 'items']),
            ]);
        } catch (\RuntimeException $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
