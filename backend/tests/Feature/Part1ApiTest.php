<?php

namespace Tests\Feature;

use App\Models\Admin;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class Part1ApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_categories_index_returns_active_root_categories_with_children_sorted(): void
    {
        $response = $this->getJson('/api/categories');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'parent_id', 'name', 'slug', 'description', 'image', 'sort_order', 'children'],
                ],
            ]);

        $data = $response->json('data');

        // 3 danh mục gốc đang hiển thị, đúng thứ tự sort_order
        $this->assertSame(['dien-thoai', 'laptop', 'phu-kien'], array_column($data, 'slug'));
        $this->assertNotContains('hang-thanh-ly', array_column($data, 'slug'));

        // Kiểm tra danh mục con của Phụ kiện
        $accessory = $data[2];
        $this->assertSame(['tai-nghe', 'sac-cap', 'op-lung-bao-da'], array_column($accessory['children'], 'slug'));

        // Không lộ cột nội bộ trên API công khai
        $this->assertArrayNotHasKey('deleted_at', $data[0]);
        $this->assertArrayNotHasKey('status', $data[0]);
        $this->assertArrayNotHasKey('children', $accessory['children'][0]);
    }

    public function test_category_show_returns_200_for_active_slug_and_404_for_missing_or_hidden(): void
    {
        $this->getJson('/api/categories/phu-kien')
            ->assertOk()
            ->assertJsonPath('data.slug', 'phu-kien')
            ->assertJsonCount(3, 'data.children');

        $this->getJson('/api/categories/khong-co-that')
            ->assertNotFound();

        $this->getJson('/api/categories/hang-thanh-ly')
            ->assertNotFound();
    }

    public function test_brands_index_and_show_filter_active_and_handle_404(): void
    {
        $response = $this->getJson('/api/brands');

        $response->assertOk()
            ->assertJsonCount(6, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'slug', 'image', 'description', 'sort_order'],
                ],
                'links',
                'meta',
            ]);

        $slugs = array_column($response->json('data'), 'slug');
        $this->assertSame(['apple', 'samsung', 'sony', 'xiaomi', 'asus', 'anker'], $slugs);
        $this->assertNotContains('thuong-hieu-tam-an', $slugs);
        $this->assertArrayNotHasKey('deleted_at', $response->json('data.0'));

        $this->getJson('/api/brands/apple')
            ->assertOk()
            ->assertJsonPath('data.slug', 'apple');

        $this->getJson('/api/brands/khong-co-that')->assertNotFound();
        $this->getJson('/api/brands/thuong-hieu-tam-an')->assertNotFound();
    }

    public function test_products_index_paginates_12_per_page_and_supports_page_2(): void
    {
        // Trang 1: đúng 12 sản phẩm + links & meta
        $page1 = $this->getJson('/api/products');
        $page1->assertOk()
            ->assertJsonCount(12, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 12)
            ->assertJsonPath('meta.total', 18)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'slug', 'price', 'sale_price', 'qty', 'featured', 'category', 'brand'],
                ],
                'links' => ['first', 'last', 'prev', 'next'],
                'meta'  => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        // Trang 2: 6 sản phẩm còn lại, không chứa sản phẩm ẩn (status = 0)
        $page2 = $this->getJson('/api/products?page=2');
        $page2->assertOk()
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.total', 18);

        $allSlugs = array_merge(
            array_column($page1->json('data'), 'slug'),
            array_column($page2->json('data'), 'slug')
        );
        $this->assertNotContains('san-pham-ngung-kinh-doanh', $allSlugs);
    }

    public function test_products_featured_route_takes_precedence_over_slug_and_show_handles_404(): void
    {
        $featured = $this->getJson('/api/products/featured');
        $featured->assertOk();
        $this->assertNotEmpty($featured->json('data'));
        foreach ($featured->json('data') as $product) {
            $this->assertTrue($product['featured']);
        }

        $this->getJson('/api/products/iphone-16-pro-max-256gb')
            ->assertOk()
            ->assertJsonPath('data.slug', 'iphone-16-pro-max-256gb')
            ->assertJsonPath('data.brand.slug', 'apple');

        $this->getJson('/api/products/khong-co-that')->assertNotFound();
        $this->getJson('/api/products/san-pham-ngung-kinh-doanh')->assertNotFound();
    }

    public function test_error_status_codes_401_and_422_and_admin_fields(): void
    {
        // 401 khi gọi route cần Sanctum token mà không gửi token
        $this->getJson('/api/user')->assertUnauthorized();
        $this->getJson('/api/admin/categories')->assertUnauthorized();

        // Xác thực bằng Admin token cho các route quản trị
        $admin = Admin::where('email', 'admin@gmail.com')->firstOrFail();
        Sanctum::actingAs($admin);

        // 422 khi FormRequest từ chối dữ liệu sai
        $this->postJson('/api/admin/categories', ['name' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        // Admin index bao gồm cả danh mục ẩn và các cột quản trị (status, deleted_at...)
        $adminList = $this->getJson('/api/admin/categories?all=1');
        $adminList->assertOk();
        $this->assertContains('hang-thanh-ly', array_column($adminList->json('data'), 'slug'));
        $this->assertArrayHasKey('status', $adminList->json('data.0'));
        $this->assertArrayHasKey('deleted_at', $adminList->json('data.0'));
    }
}
