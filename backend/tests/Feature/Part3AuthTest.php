<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Part3AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_api_routes_always_render_json_errors_even_without_accept_header(): void
    {
        // Không gửi Accept: application/json vẫn phải trả về JSON (nhờ shouldRenderJsonWhen trong bootstrap/app.php)
        $this->get('/api/auth/me')
            ->assertUnauthorized()
            ->assertHeader('content-type', 'application/json')
            ->assertJsonStructure(['message']);

        $this->get('/api/categories/khong-co-that')
            ->assertNotFound()
            ->assertHeader('content-type', 'application/json')
            ->assertJsonStructure(['message']);
    }

    public function test_member_full_auth_flow_register_me_profile_change_password_and_logout(): void
    {
        // 1. POST /api/auth/register
        $register = $this->postJson('/api/auth/register', [
            'name'                  => 'Trần Minh Quân',
            'email'                 => 'quan.member@gmail.com',
            'password'              => '12345678',
            'password_confirmation' => '12345678',
            'phone'                 => '0987654321',
            'address'               => 'Đà Nẵng',
        ]);

        $register->assertCreated()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('data.email', 'quan.member@gmail.com')
            ->assertJsonMissingPath('data.password');

        $token = $register->json('token');
        $this->assertNotEmpty($token);

        // Đăng ký trùng email -> 422
        $this->postJson('/api/auth/register', [
            'name'                  => 'Trùng Email',
            'email'                 => 'quan.member@gmail.com',
            'password'              => '12345678',
            'password_confirmation' => '12345678',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);

        // 3. GET /api/auth/me với Bearer token
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'quan.member@gmail.com')
            ->assertJsonPath('data.name', 'Trần Minh Quân');

        // 4. PUT /api/auth/profile
        $this->withToken($token)
            ->putJson('/api/auth/profile', [
                'name'    => 'Trần Minh Quân (Updated)',
                'phone'   => '0900111222',
                'address' => 'Quận 1, TP.HCM',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Trần Minh Quân (Updated)')
            ->assertJsonPath('data.phone', '0900111222');

        // 5. PUT /api/auth/change-password (sai mật khẩu hiện tại -> 422)
        $this->withToken($token)
            ->putJson('/api/auth/change-password', [
                'current_password'      => 'sai-mat-khau',
                'password'              => 'newpass123',
                'password_confirmation' => 'newpass123',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        // Đổi mật khẩu thành công
        $this->withToken($token)
            ->putJson('/api/auth/change-password', [
                'current_password'      => '12345678',
                'password'              => 'newpass123',
                'password_confirmation' => 'newpass123',
            ])
            ->assertOk();

        // 6. POST /api/auth/logout -> thu hồi token hiện tại
        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertOk();

        // Token cũ bị thu hồi, xóa cache guard trong test rồi gọi lại phải trả 401
        $this->app['auth']->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();

        // 2. POST /api/auth/login với mật khẩu mới -> 200
        $this->postJson('/api/auth/login', [
            'email'    => 'quan.member@gmail.com',
            'password' => 'newpass123',
        ])->assertOk()->assertJsonStructure(['token_type', 'token', 'data']);
    }

    public function test_member_login_rejects_wrong_password_and_locked_account(): void
    {
        $this->postJson('/api/auth/login', [
            'email'    => 'member@gmail.com',
            'password' => 'wrong-password',
        ])->assertUnauthorized();

        $this->postJson('/api/auth/login', [
            'email'    => 'member.locked@gmail.com',
            'password' => '12345678',
        ])->assertForbidden();
    }

    public function test_admin_auth_flow_and_role_isolation_between_member_and_admin(): void
    {
        // Admin bị khóa -> 403
        $this->postJson('/api/admin/auth/login', [
            'email'    => 'admin.locked@gmail.com',
            'password' => '12345678',
        ])->assertForbidden();

        // 7. POST /api/admin/auth/login thành công
        $adminLogin = $this->postJson('/api/admin/auth/login', [
            'email'    => 'admin@gmail.com',
            'password' => '12345678',
        ]);
        $adminLogin->assertOk()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('data.email', 'admin@gmail.com')
            ->assertJsonMissingPath('data.password');

        $adminToken = $adminLogin->json('token');

        // 8. GET /api/admin/auth/me -> 200
        $this->withToken($adminToken)
            ->getJson('/api/admin/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@gmail.com');

        // Admin truy cập CRUD quản trị -> 200
        $this->withToken($adminToken)
            ->getJson('/api/admin/categories')
            ->assertOk();

        // Admin token KHÔNG được gọi route của Member (/api/auth/me) -> 403
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/auth/me')
            ->assertForbidden();

        // Đăng nhập Member -> lấy Member token
        $memberToken = $this->postJson('/api/auth/login', [
            'email'    => 'member@gmail.com',
            'password' => '12345678',
        ])->assertOk()->json('token');

        // Member token KHÔNG được gọi route của Admin (/api/admin/auth/me và /api/admin/categories) -> 403
        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->getJson('/api/admin/auth/me')
            ->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->getJson('/api/admin/categories')
            ->assertForbidden();

        // 9. POST /api/admin/auth/logout -> thu hồi token admin
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->postJson('/api/admin/auth/logout')
            ->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/admin/auth/me')
            ->assertUnauthorized();
    }
}
