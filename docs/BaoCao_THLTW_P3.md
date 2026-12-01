# BÁO CÁO PHẦN 3 — XÁC THỰC BẰNG TOKEN (LARAVEL SANCTUM)

- **Học phần:** Thực hành Lập trình Web (229221) — Bài giảng P3: Xác thực
- **Dự án:** `THLTW_Hiep_Hai_24G` (Laravel 12 + Sanctum + MySQL)

---

## 1. Chuẩn bị hạ tầng xác thực

1. **Bảng token (`personal_access_tokens`):** Đã cài `laravel/sanctum`, xuất cấu hình `config/sanctum.php` và chạy migration tạo bảng `personal_access_tokens` (quan hệ đa hình `morphTo` dùng chung cho cả `Member` và `Admin`).
2. **Luôn trả lỗi JSON cho route API (`backend/bootstrap/app.php`):**
   - `$middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/login')` — tránh lỗi `Route [login] not defined` khi chưa đăng nhập.
   - `$exceptions->shouldRenderJsonWhen(fn (Request $request, Throwable $e) => $request->is('api/*') || $request->expectsJson())` — mọi lỗi (`401`, `403`, `404`, `422`, `500`) trên `/api/*` luôn trả về JSON kể cả khi client quên gửi header `Accept: application/json`.
3. **Middleware phân tách 2 loại tài khoản (`backend/app/Http/Middleware/EnsureUserType.php`):**
   - Đăng ký alias `user.type` trong `bootstrap/app.php`.
   - `user.type:member` chỉ cho phép token thuộc `App\Models\Member` đang hoạt động (`status = 1`).
   - `user.type:admin` chỉ cho phép token thuộc `App\Models\Admin` đang hoạt động (`status = 1`).
   - Dùng sai loại token trả về `403 Forbidden`.

---

## 2. Hai loại tài khoản (Thành viên & Quản trị viên)

| Loại tài khoản | Bảng CSDL | Model | Tài khoản mẫu (Seeder) |
|---|---|---|---|
| **Thành viên** | `members` | `App\Models\Member` (`HasApiTokens`) | `member@gmail.com` / `12345678` (khóa: `member.locked@gmail.com`) |
| **Quản trị viên** | `admins` | `App\Models\Admin` (`HasApiTokens`) | `admin@gmail.com` / `12345678` (khóa: `admin.locked@gmail.com`) |

---

## 3. Lộ trình đầy đủ 9 API trong bài

| STT | Nhóm | Method | Endpoint | Middleware | Chức năng |
|---:|---|---|---|---|---|
| 1 | Thành viên | `POST` | `/api/auth/register` | Công khai | Đăng ký thành viên mới, cấp Bearer token (`201`) |
| 2 | Thành viên | `POST` | `/api/auth/login` | Công khai | Đăng nhập thành viên, kiểm tra mật khẩu & `status = 1` |
| 3 | Thành viên | `GET` | `/api/auth/me` | `auth:sanctum`, `user.type:member` | Xem thông tin thành viên đang đăng nhập |
| 4 | Thành viên | `PUT` | `/api/auth/profile` | `auth:sanctum`, `user.type:member` | Cập nhật thông tin cá nhân (`name`, `phone`, `address`, `avatar`) |
| 5 | Thành viên | `PUT` | `/api/auth/change-password` | `auth:sanctum`, `user.type:member` | Đổi mật khẩu (xác minh `current_password`) |
| 6 | Thành viên | `POST` | `/api/auth/logout` | `auth:sanctum`, `user.type:member` | Đăng xuất — thu hồi token hiện tại |
| 7 | Quản trị viên | `POST` | `/api/admin/auth/login` | Công khai | Đăng nhập quản trị viên, cấp Bearer token |
| 8 | Quản trị viên | `GET` | `/api/admin/auth/me` | `auth:sanctum`, `user.type:admin` | Xem thông tin quản trị viên đang đăng nhập |
| 9 | Quản trị viên | `POST` | `/api/admin/auth/logout` | `auth:sanctum`, `user.type:admin` | Đăng xuất quản trị viên — thu hồi token hiện tại |

Ngoài ra, toàn bộ nhóm CRUD quản trị (`/api/admin/categories*`, `/api/admin/brands*`) đã được bảo vệ bởi `['auth:sanctum', 'user.type:admin']`.

---

## 4. Kiểm thử

- **Tự động (PHPUnit):** `php artisan test` (`Part1ApiTest` + `Part3AuthTest`) — **12/12 test passed (292 assertions)**.
- **Postman:** Import `docs/THLTW_P3_Auth_Postman_Collection.json` (tự lưu `member_token` và `admin_token` sau khi đăng nhập).
