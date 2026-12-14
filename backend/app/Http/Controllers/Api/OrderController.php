<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    private function validateCoupon(?string $code, float $subtotal): array
    {
        if (! $code) {
            return ['coupon' => null, 'discount' => 0, 'error' => null];
        }

        $coupon = Coupon::where('code', strtoupper(trim($code)))
            ->where('status', 1)
            ->first();

        if (! $coupon) {
            return ['coupon' => null, 'discount' => 0, 'error' => 'Mã khuyến mãi không tồn tại'];
        }

        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            return ['coupon' => null, 'discount' => 0, 'error' => 'Mã khuyến mãi đã hết hạn'];
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            return ['coupon' => null, 'discount' => 0, 'error' => 'Mã khuyến mãi đã hết lượt sử dụng'];
        }

        if ($subtotal < (float) $coupon->min_order_amount) {
            $minFormatted = number_format((float) $coupon->min_order_amount, 0, ',', '.') . '₫';
            return [
                'coupon' => null,
                'discount' => 0,
                'error' => "Đơn hàng tối thiểu {$minFormatted} để áp dụng mã này",
            ];
        }

        $discount = $coupon->discount_type === 'percent'
            ? round($subtotal * ((float) $coupon->discount_value / 100), 2)
            : (float) $coupon->discount_value;

        $discount = min($discount, $subtotal);

        return ['coupon' => $coupon, 'discount' => $discount, 'error' => null];
    }

    // Kiểm tra trước mã khuyến mãi trên giỏ hiện tại: POST /api/orders/apply-coupon
    public function applyCoupon(Request $request)
    {
        $request->validate(['coupon_code' => ['required', 'string']]);

        $cart = Cart::with('items.product')->where('member_id', $request->user()->id)->first();
        if (! $cart || $cart->items->isEmpty()) {
            return response()->json(['status' => false, 'message' => 'Giỏ hàng đang trống'], 422);
        }

        $subtotal = $cart->items->sum(function ($item) {
            $price = ($item->product->sale_price > 0) ? $item->product->sale_price : $item->product->price;
            return $price * $item->quantity;
        });

        $result = $this->validateCoupon($request->coupon_code, $subtotal);
        if ($result['error']) {
            return response()->json(['status' => false, 'message' => $result['error']], 422);
        }

        return response()->json([
            'status' => true,
            'message' => 'Áp mã khuyến mãi thành công',
            'data' => [
                'coupon_code' => $result['coupon']->code,
                'subtotal' => $subtotal,
                'discount_amount' => $result['discount'],
                'total_amount' => $subtotal - $result['discount'],
            ],
        ]);
    }

    // 6. Áp mã khuyến mãi -> Đặt hàng (Save): POST /api/orders
    public function store(Request $request)
    {
        $data = $request->validate([
            'shipping_name' => ['required', 'string', 'max:150'],
            'shipping_phone' => ['required', 'string', 'max:20'],
            'shipping_address' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string'],
            'coupon_code' => ['nullable', 'string'],
        ]);

        $member = $request->user();
        $cart = Cart::with('items')->where('member_id', $member->id)->first();

        if (! $cart || $cart->items->isEmpty()) {
            return response()->json([
                'status' => false,
                'message' => 'Giỏ hàng trống, không thể đặt hàng',
            ], 422);
        }

        try {
            $order = DB::transaction(function () use ($member, $cart, $data) {
                $subtotal = 0;
                $orderItemsData = [];

                foreach ($cart->items as $item) {
                    $product = Product::where('id', $item->product_id)->lockForUpdate()->first();

                    if (! $product || $product->status != 1) {
                        throw new \RuntimeException("Sản phẩm ID {$item->product_id} không khả dụng");
                    }

                    if ($item->quantity > $product->qty) {
                        throw new \RuntimeException("Sản phẩm '{$product->name}' chỉ còn {$product->qty} trong kho");
                    }

                    $unitPrice = ($product->sale_price !== null && $product->sale_price > 0)
                        ? (float) $product->sale_price
                        : (float) $product->price;
                    $lineTotal = $unitPrice * $item->quantity;
                    $subtotal += $lineTotal;

                    $orderItemsData[] = [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'price' => $unitPrice,
                        'quantity' => $item->quantity,
                        'total' => $lineTotal,
                    ];

                    // Trừ tồn kho trên server
                    $product->decrement('qty', $item->quantity);
                }

                $couponResult = $this->validateCoupon($data['coupon_code'] ?? null, $subtotal);
                if ($couponResult['error']) {
                    throw new \RuntimeException($couponResult['error']);
                }

                $coupon = $couponResult['coupon'];
                $discount = $couponResult['discount'];

                if ($coupon) {
                    $coupon->increment('used_count');
                }

                $order = Order::create([
                    'order_code' => 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5)),
                    'member_id' => $member->id,
                    'coupon_id' => $coupon?->id,
                    'subtotal' => $subtotal,
                    'discount_amount' => $discount,
                    'total_amount' => $subtotal - $discount,
                    'shipping_name' => $data['shipping_name'],
                    'shipping_phone' => $data['shipping_phone'],
                    'shipping_address' => $data['shipping_address'],
                    'note' => $data['note'] ?? null,
                    'status' => 'pending',
                ]);

                $order->items()->createMany($orderItemsData);

                // Xóa giỏ hàng sau khi đặt đơn thành công
                $cart->items()->delete();

                return $order->load('items', 'coupon');
            });

            return response()->json([
                'status' => true,
                'message' => 'Đặt hàng thành công',
                'data' => $order,
            ], 201);
        } catch (\RuntimeException $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    // Danh sách đơn hàng của Member: GET /api/orders
    public function index(Request $request)
    {
        $orders = Order::with(['items', 'coupon:id,code'])
            ->where('member_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json(['status' => true, 'data' => $orders]);
    }

    // Chi tiết đơn hàng: GET /api/orders/{id}
    public function show(Request $request, int $id)
    {
        $order = Order::with(['items', 'coupon'])
            ->where('member_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json(['status' => true, 'data' => $order]);
    }

    // Thành viên tự hủy đơn hàng ở trạng thái pending: PATCH /api/orders/{id}/cancel
    public function cancel(Request $request, int $id)
    {
        $order = Order::with('items')
            ->where('member_id', $request->user()->id)
            ->findOrFail($id);

        if ($order->status !== 'pending') {
            return response()->json([
                'status' => false,
                'message' => 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.',
            ], 422);
        }

        DB::transaction(function () use ($order) {
            foreach ($order->items as $item) {
                Product::where('id', $item->product_id)->increment('qty', $item->quantity);
            }

            if ($order->coupon_id) {
                Coupon::where('id', $order->coupon_id)
                    ->where('used_count', '>', 0)
                    ->decrement('used_count');
            }

            $order->status = 'cancelled';
            $order->save();
        });

        return response()->json([
            'status' => true,
            'message' => "Đã hủy đơn hàng {$order->order_code} và hoàn trả tồn kho.",
            'data' => $order->fresh()->load(['items', 'coupon:id,code']),
        ]);
    }
}