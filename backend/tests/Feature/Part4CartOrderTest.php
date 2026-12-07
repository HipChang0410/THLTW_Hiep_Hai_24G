<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Product;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Part4CartOrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function loginMember(): string
    {
        return $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');
    }

    public function test_cart_and_orders_require_member_token(): void
    {
        $this->getJson('/api/cart')->assertUnauthorized();
        $this->postJson('/api/cart/items', ['product_id' => 1, 'quantity' => 1])->assertUnauthorized();

        $adminToken = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => '123456',
        ])->assertOk()->json('token');

        $this->withToken($adminToken)->getJson('/api/cart')->assertForbidden();
        $this->withToken($adminToken)->getJson('/api/orders')->assertForbidden();
    }

    public function test_cart_crud_add_view_update_remove_and_clear(): void
    {
        $token  = $this->loginMember();
        $iphone = Product::where('slug', 'iphone-16-pro-max-256gb')->firstOrFail(); // 32,990,000
        $anker  = Product::where('slug', 'cu-sac-nhanh-anker-ganprime-67w')->firstOrFail(); // 890,000

        // 1. Xem giỏ hàng trống
        $this->withToken($token)
            ->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.total_items', 0);

        // 2. Thêm vào giỏ hàng
        $this->withToken($token)
            ->postJson('/api/cart/items', ['product_id' => $iphone->id, 'quantity' => 1])
            ->assertCreated()
            ->assertJsonPath('data.total_items', 1)
            ->assertJsonPath('data.subtotal', 32990000);

        // Cộng dồn số lượng
        $this->withToken($token)
            ->postJson('/api/cart/items', ['product_id' => $iphone->id, 'quantity' => 1])
            ->assertCreated()
            ->assertJsonPath('data.total_items', 2);

        // Thêm sản phẩm thứ 2
        $this->withToken($token)
            ->postJson('/api/cart/items', ['product_id' => $anker->id, 'quantity' => 2])
            ->assertCreated()
            ->assertJsonPath('data.total_items', 4);

        // 3. Sửa số lượng
        $this->withToken($token)
            ->putJson('/api/cart/items', ['product_id' => $iphone->id, 'quantity' => 1])
            ->assertOk()
            ->assertJsonPath('data.total_items', 3);

        // 4. Xóa 1 phần tử theo product_id
        $this->withToken($token)
            ->deleteJson("/api/cart/items/{$iphone->id}")
            ->assertOk()
            ->assertJsonPath('data.total_items', 2);

        // 5. Xóa toàn bộ giỏ hàng
        $this->withToken($token)
            ->deleteJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.total_items', 0);
    }

    public function test_apply_coupon_and_place_order_deducts_stock_and_clears_cart(): void
    {
        $token      = $this->loginMember();
        $iphone     = Product::where('slug', 'iphone-16-pro-max-256gb')->firstOrFail();
        $initialQty = $iphone->qty;

        $this->withToken($token)
            ->postJson('/api/cart/items', ['product_id' => $iphone->id, 'quantity' => 1])
            ->assertCreated();

        // Mã hết hạn -> 422
        $this->withToken($token)
            ->postJson('/api/orders/apply-coupon', ['coupon_code' => 'HETHAN'])
            ->assertUnprocessable();

        // Mã hợp lệ GIAM500K -> 200
        $this->withToken($token)
            ->postJson('/api/orders/apply-coupon', ['coupon_code' => 'GIAM500K'])
            ->assertOk()
            ->assertJsonPath('data.coupon_code', 'GIAM500K')
            ->assertJsonPath('data.discount_amount', 500000)
            ->assertJsonPath('data.total_amount', 32990000 - 500000);

        // Đặt hàng -> 201
        $orderRes = $this->withToken($token)
            ->postJson('/api/orders', [
                'shipping_name'    => 'Nguyễn Văn An',
                'shipping_phone'   => '0912345678',
                'shipping_address' => '123 Lê Lợi, Q.1, TP.HCM',
                'note'             => 'Giao giờ hành chính',
                'coupon_code'      => 'GIAM500K',
            ])
            ->assertCreated()
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonCount(1, 'data.items');

        $orderId = $orderRes->json('data.id');

        // Kiểm tra tồn kho bị trừ, used_count tăng, giỏ hàng đã xóa
        $this->assertSame($initialQty - 1, $iphone->fresh()->qty);
        $this->assertSame(1, Coupon::where('code', 'GIAM500K')->first()->used_count);

        $this->withToken($token)
            ->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.total_items', 0);

        // Xem danh sách & chi tiết đơn hàng
        $this->withToken($token)
            ->getJson('/api/orders')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withToken($token)
            ->getJson("/api/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.id', $orderId);
    }
}
