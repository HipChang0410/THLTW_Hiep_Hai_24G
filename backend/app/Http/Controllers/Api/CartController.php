<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\Request;

class CartController extends Controller
{
    private function getOrCreateCart($member)
    {
        return Cart::firstOrCreate(['member_id' => $member->id]);
    }

    private function formatCartResponse(Cart $cart)
    {
        $cart->load('items.product');
        $subtotal = 0;

        $items = $cart->items->map(function ($item) use (&$subtotal) {
            $product = $item->product;
            $unitPrice = ($product->sale_price !== null && $product->sale_price > 0)
                ? (float) $product->sale_price
                : (float) $product->price;
            $lineTotal = $unitPrice * $item->quantity;
            $subtotal += $lineTotal;

            return [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $product->name,
                'product_slug' => $product->slug,
                'thumb' => $product->thumb,
                'original_price' => (float) $product->price,
                'unit_price' => $unitPrice,
                'quantity' => $item->quantity,
                'stock_available' => $product->qty,
                'line_total' => $lineTotal,
            ];
        });

        return [
            'cart_id' => $cart->id,
            'items' => $items,
            'total_items' => $items->sum('quantity'),
            'subtotal' => $subtotal,
        ];
    }

    // 1. Xem giỏ hàng: GET /api/cart
    public function index(Request $request)
    {
        $cart = $this->getOrCreateCart($request->user());

        return response()->json([
            'status' => true,
            'message' => 'Lấy giỏ hàng thành công',
            'data' => $this->formatCartResponse($cart),
        ]);
    }

    // 2. Thêm vào giỏ hàng: POST /api/cart/items
    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $product = Product::where('id', $data['product_id'])
            ->where('status', 1)
            ->first();

        if (! $product) {
            return response()->json([
                'status' => false,
                'message' => 'Sản phẩm không tồn tại hoặc đã ngừng kinh doanh',
            ], 404);
        }

        $cart = $this->getOrCreateCart($request->user());
        $existingItem = $cart->items()->where('product_id', $product->id)->first();
        $newQuantity = ($existingItem ? $existingItem->quantity : 0) + $data['quantity'];

        if ($newQuantity > $product->qty) {
            return response()->json([
                'status' => false,
                'message' => "Số lượng vượt quá tồn kho hiện có ({$product->qty})",
            ], 422);
        }

        if ($existingItem) {
            $existingItem->update(['quantity' => $newQuantity]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'quantity' => $data['quantity'],
            ]);
        }

        return response()->json([
            'status' => true,
            'message' => 'Đã thêm sản phẩm vào giỏ hàng',
            'data' => $this->formatCartResponse($cart),
        ], 201);
    }

    // 3. Sửa giỏ hàng: PUT /api/cart/items
    public function update(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $cart = $this->getOrCreateCart($request->user());
        $cartItem = $cart->items()->where('product_id', $data['product_id'])->first();

        if (! $cartItem) {
            return response()->json([
                'status' => false,
                'message' => 'Sản phẩm không có trong giỏ hàng',
            ], 404);
        }

        $product = Product::findOrFail($data['product_id']);
        if ($data['quantity'] > $product->qty) {
            return response()->json([
                'status' => false,
                'message' => "Số lượng vượt quá tồn kho hiện có ({$product->qty})",
            ], 422);
        }

        $cartItem->update(['quantity' => $data['quantity']]);

        return response()->json([
            'status' => true,
            'message' => 'Cập nhật số lượng thành công',
            'data' => $this->formatCartResponse($cart),
        ]);
    }

    // 4. Xóa 1 phần tử trong giỏ hàng: DELETE /api/cart/items/{product_id}
    public function destroyItem(Request $request, int $product_id)
    {
        $cart = $this->getOrCreateCart($request->user());
        $deleted = $cart->items()->where('product_id', $product_id)->delete();

        if (! $deleted) {
            return response()->json([
                'status' => false,
                'message' => 'Không tìm thấy sản phẩm này trong giỏ hàng',
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Đã xóa sản phẩm khỏi giỏ hàng',
            'data' => $this->formatCartResponse($cart),
        ]);
    }

    // 5. Xóa toàn bộ giỏ hàng: DELETE /api/cart
    public function clear(Request $request)
    {
        $cart = $this->getOrCreateCart($request->user());
        $cart->items()->delete();

        return response()->json([
            'status' => true,
            'message' => 'Đã xóa toàn bộ giỏ hàng',
            'data' => $this->formatCartResponse($cart),
        ]);
    }
}