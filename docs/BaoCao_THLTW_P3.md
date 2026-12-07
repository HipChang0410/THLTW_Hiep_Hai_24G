# BÁO CÁO PHẦN 3 — XÁC THỰC BẰNG TOKEN (LARAVEL SANCTUM) & OTP EMAIL

- **Học phần:** Thực hành Lập trình Web (229221) — Tài liệu `BaiGiang_API_Laravel_THLTW_P3_AUTH.docx`
- **Dự án:** `THLTW_Hiep_Hai_24G` (Laravel 12 + Sanctum + MySQL)

---

## 1. Chuẩn bị & Hạ tầng xác thực (Mục 2, 3, 4)

1. **Sanctum & bảng token (`personal_access_tokens`):**
   - Đã cài `laravel/sanctum`, có migration `create_personal_access_tokens_table` dùng chung cho cả `Member` và `Admin` (quan hệ đa hình `tokenable_type` / `tokenable_id`).
2. **Trả lỗi JSON cho mọi route `/api/*` (`backend/bootstrap/app.php`):**
   - Đăng ký alias middleware `'user.type' => EnsureUserType::class`.
   - Cấu hình `shouldRenderJsonWhen` (và `redirectGuestsTo` trả `null` cho `api/*`) để mọi lỗi `401`, `403`, `404`, `422`, `429`, `500` luôn trả về JSON.
3. **Model & Bảng CSDL:**
   - `App\Models\Member` (`members`): kế thừa `Authenticatable`, dùng `HasApiTokens`, cast `'password' => 'hashed'`, `'status' => 'integer'`, `'reset_expires' => 'datetime'`; ẩn `password`, `reset_token`.
   - `App\Models\Admin` (`admins`): kế thừa `Authenticatable`, dùng `HasApiTokens`, `const UPDATED_AT = null;`, đăng nhập bằng `username`, có `role` (`admin`, `editor`, `sale`) và `last_login`.
   - Seeder `AdminSeeder` + `DatabaseSeeder` tạo sẵn tài khoản mẫu:
     - Admin: `username = admin`, `password = 123456` (`admin@thltw.local`, `role = admin`, `status = 1`)
     - Member: `email = an.nguyen@example.com`, `password = 123456` (`status = 1`)
4. **Middleware `EnsureUserType` (`backend/app/Http/Middleware/EnsureUserType.php`):**
   - Kiểm tra đúng loại tài khoản (`user.type:admin` hoặc `user.type:member`), sai trả `403`.
   - Kiểm tra lại `status === 1` trên mỗi request (chặn ngay cả khi tài khoản bị khóa sau khi đã đăng nhập), trả `403`.

---

## 2. Lộ trình đầy đủ 11 API trong Phần 3

| # | Phương thức | URL (sau `/api`) | Middleware | Chức năng |
|---:|---|---|---|---|
| 1 | `POST` | `/auth/register` | Công khai | Thành viên đăng ký (trả `201` + Bearer token) |
| 2 | `POST` | `/auth/login` | `throttle:5,1` | Thành viên đăng nhập bằng `email` + `password` |
| 3 | `POST` | `/auth/logout` | `auth:sanctum`, `user.type:member` | Thành viên đăng xuất (xóa token hiện tại) |
| 4 | `GET` | `/auth/me` | `auth:sanctum`, `user.type:member` | Thông tin thành viên đang đăng nhập |
| 5 | `POST` | `/admin/login` | `throttle:5,1` | Quản trị viên đăng nhập bằng `username` + `password`, cập nhật `last_login` |
| 6 | `POST` | `/admin/logout` | `auth:sanctum`, `user.type:admin` | Quản trị viên đăng xuất |
| 7 | `GET` | `/admin/me` | `auth:sanctum`, `user.type:admin` | Thông tin quản trị viên đang đăng nhập |
| 8 | `POST` | `/admin/register` | `auth:sanctum`, `user.type:admin` | Admin có `role = admin` tạo tài khoản quản trị mới (`AdminRegisterRequest::authorize()`) |
| 9 | `*` | `/admin/categories/*`, `/admin/brands/*` | `auth:sanctum`, `user.type:admin` | Bảo vệ toàn bộ API CRUD & xóa mềm của Phần 2 |
| 10 | `POST` | `/auth/password/otp` | `auth:sanctum`, `user.type:member`, `throttle:3,1` | Kiểm tra `current_password`, sinh OTP 6 số (`random_int`), lưu bản băm vào `reset_token` (hạn 5 phút), gửi email bằng `PasswordOtpMail` |
| 11 | `PUT` | `/auth/password` | `auth:sanctum`, `user.type:member`, `throttle:5,1` | Xác nhận OTP đúng & còn hạn, đổi mật khẩu mới (khác mật khẩu cũ), hủy OTP và đăng xuất mọi thiết bị khác |

---

## 3. Cấu hình gửi Email OTP (Mục 8.3 & 8.4)

- Mailable: `backend/app/Mail/PasswordOtpMail.php`
- View Blade: `backend/resources/views/emails/password-otp.blade.php`
- Hiện `.env` đang đặt `MAIL_MAILER=log` (email và mã OTP được ghi vào `backend/storage/logs/laravel.log`). Khi muốn gửi thật qua Gmail SMTP, cấu hình `MAIL_MAILER=smtp`, `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_USERNAME`, `MAIL_PASSWORD` (App Password 16 ký tự) rồi chạy `php artisan config:clear`.

---

## 4. Kiểm thử

- **Tự động (PHPUnit):** `php artisan test` chạy toàn bộ `Part1ApiTest` + `Part3AuthTest` (bao gồm kiểm tra phân quyền, khóa tài khoản, throttle `429`, gửi email OTP, OTP hết hạn/dùng lại, thu hồi token thiết bị khác).
- **Kiểm tra route & middleware:**
  - `php artisan route:list --path=api/admin -v`
  - `php artisan route:list --path=api/auth -v`
- **Postman:** Import `docs/THLTW_P3_Auth_Postman_Collection.json` (tự động lưu `member_token` / `admin_token` sau khi đăng nhập).
