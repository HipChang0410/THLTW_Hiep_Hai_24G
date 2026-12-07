<?php

namespace Tests\Feature;

use App\Mail\PasswordOtpMail;
use App\Models\Admin;
use App\Models\Member;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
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
        $this->get('/api/auth/me')
            ->assertUnauthorized()
            ->assertHeader('content-type', 'application/json')
            ->assertJsonStructure(['message']);

        $this->get('/api/admin/categories')
            ->assertUnauthorized()
            ->assertHeader('content-type', 'application/json')
            ->assertJsonStructure(['message']);

        $this->get('/api/categories/khong-co-that')
            ->assertNotFound()
            ->assertHeader('content-type', 'application/json')
            ->assertJsonStructure(['message']);
    }

    public function test_member_auth_flow_register_login_me_logout_and_throttle(): void
    {
        // #1 POST /api/auth/register hợp lệ -> 201 + token + member
        $register = $this->postJson('/api/auth/register', [
            'full_name'             => 'Trần Minh Quân',
            'email'                 => 'quan.tran@example.com',
            'password'              => '123456',
            'password_confirmation' => '123456',
            'phone'                 => '0987654321',
            'address'               => 'Đà Nẵng',
        ]);

        $register->assertCreated()
            ->assertJsonPath('message', 'Đăng ký thành công.')
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('member.full_name', 'Trần Minh Quân')
            ->assertJsonPath('member.email', 'quan.tran@example.com')
            ->assertJsonPath('member.status', 1)
            ->assertJsonMissingPath('member.password')
            ->assertJsonMissingPath('member.reset_token');

        $this->assertNotEmpty($register->json('token'));

        // #2 Trùng email -> 422 errors.email
        $this->postJson('/api/auth/register', [
            'full_name'             => 'Trùng Email',
            'email'                 => 'quan.tran@example.com',
            'password'              => '123456',
            'password_confirmation' => '123456',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);

        // #3 password_confirmation không khớp -> 422 errors.password
        $this->postJson('/api/auth/register', [
            'full_name'             => 'Sai Xác Nhận',
            'email'                 => 'khac@example.com',
            'password'              => '123456',
            'password_confirmation' => '654321',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);

        // #4 POST /api/auth/login thành công -> 200 + token
        $login = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ]);

        $login->assertOk()
            ->assertJsonPath('message', 'Đăng nhập thành công.')
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('member.email', 'an.nguyen@example.com')
            ->assertJsonMissingPath('member.password');

        $memberToken = $login->json('token');

        // #5 Đăng nhập tài khoản bị khóa -> 403
        $this->postJson('/api/auth/login', [
            'email'    => 'member.locked@example.com',
            'password' => '123456',
        ])->assertForbidden();

        // #6 GET /api/auth/me với Bearer token -> 200
        $this->withToken($memberToken)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'an.nguyen@example.com')
            ->assertJsonPath('data.full_name', 'Nguyễn Văn An');

        // #7 GET /api/auth/me không có token -> 401
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me')->assertUnauthorized();

        // #8 POST /api/auth/logout -> 200
        $this->withToken($memberToken)
            ->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Đã đăng xuất.');

        // #9 Dùng lại token đã đăng xuất -> 401
        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();

        // #10 Sai mật khẩu -> 401, vượt quá 5 lần/phút trên /auth/login (đã gọi 2 lần + thêm 3 lần = 5, lần 6 -> 429)
        $this->flushHeaders();
        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/auth/login', [
                'email'    => 'an.nguyen@example.com',
                'password' => 'sai123',
            ])->assertUnauthorized();
        }
        $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => 'sai123',
        ])->assertTooManyRequests();
    }

    public function test_admin_auth_flow_login_me_register_roles_and_logout(): void
    {
        // Admin bị khóa -> 403
        $this->postJson('/api/admin/login', [
            'username' => 'admin_locked',
            'password' => '123456',
        ])->assertForbidden();

        // #2 Đăng nhập bằng email thành viên vào /admin/login -> 401
        $this->postJson('/api/admin/login', [
            'username' => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertUnauthorized();

        // #1 POST /api/admin/login thành công + cập nhật last_login
        $adminLogin = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => '123456',
        ]);

        $adminLogin->assertOk()
            ->assertJsonPath('message', 'Đăng nhập thành công.')
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('admin.username', 'admin')
            ->assertJsonPath('admin.role', 'admin')
            ->assertJsonMissingPath('admin.password');

        $this->assertNotNull(Admin::where('username', 'admin')->first()->last_login);
        $adminToken = $adminLogin->json('token');

        // #3 GET /api/admin/me với admin_token -> 200
        $this->withToken($adminToken)
            ->getJson('/api/admin/me')
            ->assertOk()
            ->assertJsonPath('data.username', 'admin');

        // #4 GET /api/admin/me với member_token -> 403
        $this->flushHeaders();
        $memberToken = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->getJson('/api/admin/me')
            ->assertForbidden();

        // #5 POST /api/admin/register tạo tài khoản editor1 -> 201 (không trả token)
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->postJson('/api/admin/register', [
                'username'              => 'editor1',
                'full_name'             => 'Biên tập 1',
                'password'              => '123456',
                'password_confirmation' => '123456',
                'role'                  => 'editor',
            ])
            ->assertCreated()
            ->assertJsonPath('message', 'Tạo tài khoản quản trị thành công.')
            ->assertJsonPath('data.username', 'editor1')
            ->assertJsonPath('data.role', 'editor')
            ->assertJsonMissingPath('token');

        // #6 Trùng username editor1 -> 422
        $this->withToken($adminToken)
            ->postJson('/api/admin/register', [
                'username'              => 'editor1',
                'full_name'             => 'Trùng Username',
                'password'              => '123456',
                'password_confirmation' => '123456',
                'role'                  => 'editor',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['username']);

        // #7 Đăng nhập bằng editor1 rồi cố tạo admin mới -> 403 (authorize() trả false)
        $this->flushHeaders();
        $editorToken = $this->postJson('/api/admin/login', [
            'username' => 'editor1',
            'password' => '123456',
        ])->assertOk()->json('token');

        $this->app['auth']->forgetGuards();
        $this->withToken($editorToken)
            ->postJson('/api/admin/register', [
                'username'              => 'sale1',
                'full_name'             => 'Nhân viên Sale 1',
                'password'              => '123456',
                'password_confirmation' => '123456',
                'role'                  => 'sale',
            ])
            ->assertForbidden();

        // #8 POST /api/admin/logout -> 200, sau đó gọi /api/admin/me -> 401
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->postJson('/api/admin/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Đã đăng xuất.');

        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/admin/me')
            ->assertUnauthorized();
    }

    public function test_crud_routes_protection_for_categories_and_brands(): void
    {
        $adminToken = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => '123456',
        ])->assertOk()->json('token');

        $memberToken = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        // #1 API công khai vẫn trả 200 không cần token
        $this->getJson('/api/categories')->assertOk();
        $this->getJson('/api/brands')->assertOk();

        // #2 Không có token gọi /admin/categories & /admin/brands -> 401
        $this->getJson('/api/admin/categories')->assertUnauthorized();
        $this->getJson('/api/admin/brands')->assertUnauthorized();

        // #3 Member token gọi /admin/categories & /admin/brands -> 403
        $this->withToken($memberToken)->getJson('/api/admin/categories')->assertForbidden();
        $this->withToken($memberToken)->getJson('/api/admin/brands')->assertForbidden();

        // #4, #5 Admin token xem và thêm danh mục -> 200, 201
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/admin/categories')
            ->assertOk()
            ->assertJsonStructure(['data', 'links', 'meta']);

        $created = $this->withToken($adminToken)
            ->postJson('/api/admin/categories', ['name' => 'Đồng hồ'])
            ->assertCreated();
        $categoryId = $created->json('data.id');

        // #6 Member token sửa danh mục -> 403
        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->putJson("/api/admin/categories/{$categoryId}", ['name' => 'Hack'])
            ->assertForbidden();

        // #7 Không có token xóa danh mục -> 401
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $this->deleteJson("/api/admin/categories/{$categoryId}")
            ->assertUnauthorized();

        // #8, #9 Admin xóa mềm và xem thùng rác -> 200
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->deleteJson("/api/admin/categories/{$categoryId}")
            ->assertOk();

        $this->withToken($adminToken)
            ->getJson('/api/admin/categories/trashed')
            ->assertOk()
            ->assertJsonFragment(['name' => 'Đồng hồ']);

        // #11 Admin bị khóa sau khi đã có token -> 403
        Admin::where('username', 'admin')->update(['status' => 0]);
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/admin/categories')
            ->assertForbidden()
            ->assertJsonPath('message', 'Tài khoản đã bị khóa.');
    }

    public function test_member_change_password_otp_validation_cases(): void
    {
        Mail::fake();

        $memberToken = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        // #11 Admin token không được gọi API đổi mật khẩu thành viên -> 403
        $adminToken = $this->postJson('/api/admin/login', [
            'username' => 'admin',
            'password' => '123456',
        ])->assertOk()->json('token');

        $this->withToken($adminToken)
            ->putJson('/api/auth/password', [
                'otp'                   => '123456',
                'password'              => '654321',
                'password_confirmation' => '654321',
            ])
            ->assertForbidden();

        // #1 Sai mật khẩu hiện tại khi gửi OTP -> 422
        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => 'sai123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        // #2 Đúng mật khẩu hiện tại -> 200 + gửi email + lưu bản băm vào reset_token
        $otpRes = $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertOk()
            ->assertJsonPath('expires_in', 300);

        $this->assertStringContainsString('an*******@example.com', $otpRes->json('message'));

        $capturedOtp = null;
        Mail::assertSent(PasswordOtpMail::class, function (PasswordOtpMail $mail) use (&$capturedOtp) {
            $capturedOtp = $mail->otp;
            $mail->assertHasSubject('Mã OTP xác nhận đổi mật khẩu');
            $mail->assertSeeInHtml($mail->otp);
            $mail->assertSeeInHtml('Nguyễn Văn An');

            return $mail->hasTo('an.nguyen@example.com')
                && preg_match('/^\d{6}$/', $mail->otp) === 1
                && $mail->minutes === 5;
        });

        $member = Member::where('email', 'an.nguyen@example.com')->firstOrFail();
        $this->assertNotSame($capturedOtp, $member->reset_token);
        $this->assertTrue(Hash::check($capturedOtp, $member->reset_token));
        $this->assertNotNull($member->reset_expires);

        // #3 Sai OTP -> 422
        $this->withToken($memberToken)
            ->putJson('/api/auth/password', [
                'otp'                   => $capturedOtp === '000000' ? '111111' : '000000',
                'password'              => '654321',
                'password_confirmation' => '654321',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['otp']);

        // #4 Xác nhận mật khẩu không khớp -> 422
        $this->withToken($memberToken)
            ->putJson('/api/auth/password', [
                'otp'                   => $capturedOtp,
                'password'              => '654321',
                'password_confirmation' => '999999',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        // #5 Mật khẩu mới trùng mật khẩu cũ -> 422
        $this->withToken($memberToken)
            ->putJson('/api/auth/password', [
                'otp'                   => $capturedOtp,
                'password'              => '123456',
                'password_confirmation' => '123456',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_member_change_password_otp_success_revokes_other_tokens_and_invalidates_otp(): void
    {
        Mail::fake();

        // Đăng nhập 2 thiết bị để kiểm tra thu hồi token thiết bị khác sau khi đổi mật khẩu
        $tokenDevice1 = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        $tokenDevice2 = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        $this->withToken($tokenDevice1)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertOk();

        $capturedOtp = null;
        Mail::assertSent(PasswordOtpMail::class, function (PasswordOtpMail $mail) use (&$capturedOtp) {
            $capturedOtp = $mail->otp;

            return true;
        });

        // #6 Đổi mật khẩu thành công -> 200, xóa reset_token & reset_expires, thu hồi token thiết bị 2
        $this->withToken($tokenDevice1)
            ->putJson('/api/auth/password', [
                'otp'                   => $capturedOtp,
                'password'              => '654321',
                'password_confirmation' => '654321',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Đổi mật khẩu thành công.');

        $member = Member::where('email', 'an.nguyen@example.com')->firstOrFail();
        $this->assertNull($member->reset_token);
        $this->assertNull($member->reset_expires);

        // #7 Dùng lại OTP cũ -> 422
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenDevice1)
            ->putJson('/api/auth/password', [
                'otp'                   => $capturedOtp,
                'password'              => 'abcdef',
                'password_confirmation' => 'abcdef',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['otp']);

        // Thiết bị hiện tại (tokenDevice1) vẫn dùng được; thiết bị khác (tokenDevice2) bị thu hồi -> 401
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenDevice1)->getJson('/api/auth/me')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($tokenDevice2)->getJson('/api/auth/me')->assertUnauthorized();

        // #8 Đăng nhập bằng mật khẩu cũ -> 401, mật khẩu mới -> 200
        $this->flushHeaders();
        $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertUnauthorized();

        $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '654321',
        ])->assertOk();
    }

    public function test_otp_expiry_and_otp_send_throttle(): void
    {
        Mail::fake();

        $memberToken = $this->postJson('/api/auth/login', [
            'email'    => 'an.nguyen@example.com',
            'password' => '123456',
        ])->assertOk()->json('token');

        // #9 Gửi OTP, chỉnh reset_expires về quá khứ -> PUT /api/auth/password báo 422
        $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertOk();

        $expiredOtp = null;
        Mail::assertSent(PasswordOtpMail::class, function (PasswordOtpMail $mail) use (&$expiredOtp) {
            $expiredOtp = $mail->otp;

            return true;
        });

        Member::where('email', 'an.nguyen@example.com')->update([
            'reset_expires' => now()->subMinute(),
        ]);

        // Xóa cache guard để đọc lại reset_expires mới từ CSDL
        $this->app['auth']->forgetGuards();
        $this->withToken($memberToken)
            ->putJson('/api/auth/password', [
                'otp'                   => $expiredOtp,
                'password'              => '654321',
                'password_confirmation' => '654321',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['otp']);

        // #10 Gọi POST /api/auth/password/otp quá 3 lần/phút (đã gọi 1 lần ở trên + 2 lần nữa = 3, lần 4 -> 429)
        $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertOk();
        $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertOk();
        $this->withToken($memberToken)
            ->postJson('/api/auth/password/otp', ['current_password' => '123456'])
            ->assertTooManyRequests();
    }
}
