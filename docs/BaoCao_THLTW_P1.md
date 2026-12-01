# BÁO CÁO HOÀN CHỈNH — XÂY DỰNG API VỚI LARAVEL (PHẦN 1)

- **Học phần:** Thực hành Lập trình Web (229221)
- **Tài liệu gốc:** `BaiGiang_API_Laravel_THLTW_P1.docx`
- **Dự án:** `THLTW_Hiep_Hai_24G` (Laravel 12 Backend API + Next.js Frontend + MySQL `thltw_hiep_hai_24g`)

---

## 1. Chuẩn bị dự án (Mục 2)

| Hạng mục | Trạng thái | Chi tiết triển khai |
|---|---|---|
| Cấu hình `.env` | Hoàn tất | `DB_CONNECTION=mysql`, `DB_DATABASE=thltw_hiep_hai_24g`, đã chạy `php artisan config:clear` |
| Cài đặt API & Sanctum | Hoàn tất | Đã cài `laravel/sanctum` (`^4.5`), xuất `config/sanctum.php`, migration `personal_access_tokens`, cấu hình `routes/api.php` và `bootstrap/app.php` |
| Cơ sở dữ liệu & dữ liệu mẫu | Hoàn tất | Đã chạy toàn bộ migration (`categories`, `brands`, `products`, `softDeletes`, `personal_access_tokens`) và `DatabaseSeeder` (11 danh mục gồm 1 ẩn, 7 thương hiệu gồm 1 ẩn, 19 sản phẩm gồm 1 ẩn -> đúng 18 sản phẩm hiển thị để test phân trang 12 sp/trang) |
| Chạy server & kiểm thử | Hoàn tất | `php artisan serve` tại `http://localhost:8000`, `php artisan test` đạt 8/8 test (243 assertions) |

---

## 2. Triển khai theo Quy trình 6 bước (Mục 3 & Mục 6.3)

Toàn bộ API tuân thủ đúng 6 bước: **Model → FormRequest (chỉ CRUD) → Controller → Resource → Route → Test**.

### 2.1. Ví dụ mẫu — `GET /api/categories`
- **Model:** `backend/app/Models/Category.php` — khai báo `$fillable`, `casts()`, quan hệ tự liên kết `parent()` (`belongsTo`), `children()` (`hasMany`), `products()` (`hasMany`) và `scopeActive()`.
- **Controller:** `backend/app/Http/Controllers/Api/CategoryController.php` (`index`) — lọc `Category::active()->whereNull('parent_id')->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])->orderBy('sort_order')`.
- **Resource:** `backend/app/Http/Resources/CategoryResource.php` — bọc dữ liệu trong `data`, dùng `whenLoaded('children')` tránh lồng vô hạn, ẩn các cột nội bộ (`status`, `created_at`, `updated_at`, `deleted_at`) ở API công khai.
- **Route:** `Route::get('/categories', [CategoryController::class, 'index']);` trong `backend/routes/api.php`.

### 2.2. Bài thực hành 1 — `GET /api/categories/{slug}`
- **Yêu cầu:** Trả về chi tiết một danh mục đang hiển thị theo `slug`; không tìm thấy (hoặc đang ẩn `status = 0`) trả về `404`.
- **Controller:** `CategoryController@show(string $slug)` sử dụng `Category::active()->where('slug', $slug)->with(['parent', 'children' => ...])->firstOrFail()` và trả về `new CategoryResource($category)`.
- **Route:** `Route::get('/categories/{slug}', [CategoryController::class, 'show']);` (khai báo sau route cố định).
- **Kết quả kiểm thử:**
  - `GET /api/categories/phu-kien` → `200 OK` (có `data` và 3 danh mục con).
  - `GET /api/categories/khong-co-that` → `404 Not Found` (JSON).
  - `GET /api/categories/hang-thanh-ly` (`status = 0`) → `404 Not Found` (JSON).

### 2.3. Bài thực hành 2 — `GET /api/brands`
- **Yêu cầu:** Danh sách thương hiệu đang hiển thị (`status = 1`), tạo đủ Model, Controller, Resource, Route.
- **Model:** `backend/app/Models/Brand.php` — khai báo `$fillable`, `casts()`, `products()` (`hasMany`), `scopeActive()`.
- **Controller:** `backend/app/Http/Controllers/Api/BrandController.php` (`index`, `show`, `showById`).
- **Resource:** `backend/app/Http/Resources/BrandResource.php` — bọc `data`, không lộ cột thừa trên API công khai.
- **Route:** `Route::get('/brands', [BrandController::class, 'index']);`, `Route::get('/brands/{slug}', [BrandController::class, 'show']);`.
- **Kết quả kiểm thử:**
  - `GET /api/brands` → `200 OK` (6 thương hiệu hiển thị, loại bỏ `thuong-hieu-tam-an` có `status = 0`).
  - `GET /api/brands/apple` → `200 OK`.
  - `GET /api/brands/khong-co-that` → `404 Not Found`.

### 2.4. Bài thực hành 3 — `GET /api/products` (phân trang 12 sản phẩm/trang)
- **Yêu cầu:** Danh sách sản phẩm có phân trang 12 sản phẩm mỗi trang, trả đủ `data`, `links`, `meta` và hỗ trợ `?page=2`.
- **Model:** `backend/app/Models/Product.php` — khai báo `$fillable`, `casts()`, quan hệ `category()` (`belongsTo`), `brand()` (`belongsTo`), `scopeActive()`, `scopeFeatured()`.
- **Controller:** `backend/app/Http/Controllers/Api/ProductController.php` — dùng `Product::active()->with(['category', 'brand'])->orderBy('id')->paginate($perPage)->withQueryString()` với mặc định `$perPage = 12`.
- **Resource:** `backend/app/Http/Resources/ProductResource.php` — `ProductResource::collection(...)` tự sinh `links` và `meta`, nạp `category` và `brand` qua `whenLoaded()`.
- **Route (đúng thứ tự cố định trước tham số):**
  ```php
  Route::get('/products/featured', [ProductController::class, 'featured']);
  Route::get('/products', [ProductController::class, 'index']);
  Route::get('/products/id/{id}', [ProductController::class, 'showById']);
  Route::get('/products/{slug}', [ProductController::class, 'show']);
  ```
- **Kết quả kiểm thử:**
  - `GET /api/products` → `200 OK`, `data` có đúng **12** sản phẩm, `meta: { current_page: 1, last_page: 2, per_page: 12, total: 18 }`.
  - `GET /api/products?page=2` → `200 OK`, `data` có **6** sản phẩm còn lại, `meta.current_page = 2`.
  - `GET /api/products/featured` → `200 OK`, 8 sản phẩm nổi bật (không bị nhầm sang `{slug}`).
  - `GET /api/products/iphone-16-pro-max-256gb` → `200 OK`.
  - `GET /api/products/khong-co-that` → `404 Not Found`.

### 2.5. Mở rộng CRUD Quản trị & FormRequest (Mục 3.4 & 4.4)
- Đã có sẵn `CategoryRequest`, `BrandRequest` và `Api\Admin\CategoryController`, `Api\Admin\BrandController` hỗ trợ đủ `GET/POST/PUT/DELETE` + thùng rác (`trashed`, `restore`, `forceDelete`) dưới nhóm `/api/admin`.
- Kiểm thử lỗi:
  - `GET /api/user` không gửi token → `401 Unauthorized` (JSON).
  - `POST /api/admin/categories` với `{"name": ""}` → `422 Unprocessable Entity` kèm danh sách lỗi validation.

---

## 3. Đáp án 8 Câu hỏi ôn tập (Mục 6.2)

### Câu 1: Kể tên 6 thành phần mà một request đi qua trong Laravel và nhiệm vụ của từng thành phần.
1. **Route (`routes/api.php`):** Khớp URL và HTTP method với hàm xử lý tương ứng.
2. **Middleware:** Kiểm tra xác thực đăng nhập, phân quyền, giới hạn truy cập trước khi vào nghiệp vụ.
3. **FormRequest:** Kiểm tra và lọc dữ liệu hợp lệ từ người dùng gửi lên (dùng cho CRUD); nếu sai tự động trả `422`.
4. **Controller:** Điều phối luồng nghiệp vụ — nhận request, gọi Model xử lý/truy vấn dữ liệu, rồi chuyển sang Resource.
5. **Model (Eloquent):** Ánh xạ bảng CSDL, khai báo quan hệ, ép kiểu (`casts`), bộ lọc dùng lại (`scope`) và thực hiện truy vấn.
6. **Resource:** Định dạng cấu trúc JSON đầu ra (chọn trường cần trả, ẩn cột nhạy cảm, bọc trong khóa `data`).

### Câu 2: Vì sao API `GET /api/categories` không cần FormRequest?
- Vì FormRequest dùng để **kiểm tra dữ liệu người dùng gửi lên** (thường qua body của `POST`, `PUT`, `PATCH` khi thêm/sửa dữ liệu trong CRUD).
- `GET /api/categories` chỉ là API **đọc danh sách công khai**, không nhận payload dữ liệu cần validate ghi vào CSDL, nên bỏ qua Bước 2.

### Câu 3: `scopeActive()` được gọi thế nào trong controller? Lợi ích của scope là gì?
- **Cách gọi:** Bỏ tiền tố `scope` và viết chữ thường đầu tiên: `Category::active()->get();` (hoặc gọi nối trong closure `fn ($q) => $q->active()`).
- **Lợi ích:**
  - Tái sử dụng điều kiện lọc phổ biến (`where('status', 1)`) ở nhiều nơi mà không lặp lại code.
  - Code controller ngắn gọn, dễ đọc theo ngữ nghĩa nghiệp vụ.
  - Dễ bảo trì: nếu quy ước trạng thái thay đổi, chỉ cần sửa một chỗ duy nhất trong Model.

### Câu 4: N+1 query là gì? Trong ví dụ, dòng code nào giúp tránh nó?
- **N+1 query:** Khi chạy 1 truy vấn lấy N bản ghi cha (ví dụ N danh mục gốc), rồi lặp qua từng bản ghi lại phát sinh thêm 1 truy vấn riêng lẻ để lấy quan hệ con (`children`), tạo ra tổng cộng `N + 1` truy vấn SQL gây chậm hệ thống.
- **Dòng code tránh N+1 trong ví dụ:**
  ```php
  ->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])
  ```
  `with()` thực hiện Eager Loading — nạp sẵn toàn bộ quan hệ trong 1 truy vấn `WHERE parent_id IN (...)` thay vì N truy vấn.

### Câu 5: Nêu 3 lý do nên dùng Resource thay vì trả thẳng Model ra JSON.
1. **Bảo mật / che cột nhạy cảm:** Tránh vô tình để lộ `password`, `token`, `deleted_at` hoặc các cột nội bộ.
2. **Tùy biến định dạng đầu ra:** Dễ đổi tên trường, định dạng ngày/giá, hoặc thêm trường tính toán (như URL ảnh đầy đủ) và kiểm soát quan hệ bằng `whenLoaded()`.
3. **Ổn định hợp đồng API (Contract):** Khi bảng CSDL thêm hoặc sửa cột mới, JSON trả về vẫn giữ nguyên cấu trúc (luôn bọc trong khóa `data`), không làm hỏng frontend.

### Câu 6: `belongsTo` được viết ở Model nào? Cho ví dụ trong dự án.
- **Quy tắc:** `belongsTo` luôn được viết ở **Model của bảng chứa cột khóa ngoại (foreign key)**.
- **Ví dụ trong dự án:**
  - Bảng `products` có cột `category_id` và `brand_id`, nên viết trong `app/Models/Product.php`:
    ```php
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }
    ```
  - Bảng `categories` có cột `parent_id` tự tham chiếu chính nó, nên viết `parent(): BelongsTo` trong `app/Models/Category.php`.

### Câu 7: Vì sao `/products/featured` phải khai báo trước `/products/{slug}`?
- Laravel khớp route **theo thứ tự từ trên xuống dưới**.
- `{slug}` là tham số động khớp với mọi chuỗi ký tự đơn. Nếu khai báo `/products/{slug}` trước, khi gọi `GET /api/products/featured`, Laravel sẽ hiểu `"featured"` là một `slug`, truy vấn `WHERE slug = 'featured'` không có bản ghi và trả về `404` thay vì chạy hàm `featured()`.

### Câu 8: Phân biệt mã trạng thái 401, 404 và 422.
| Mã trạng thái | Ý nghĩa | Khi nào gặp |
|---|---|---|
| **401 Unauthorized** | Chưa đăng nhập / thiếu xác thực | Gọi API có middleware `auth:sanctum` nhưng không gửi token hoặc token hết hạn/sai |
| **404 Not Found** | Không tìm thấy tài nguyên | Sai URL, chưa khai báo route, sai thứ tự route, hoặc `firstOrFail()` không tìm thấy bản ghi |
| **422 Unprocessable Entity** | Dữ liệu gửi lên không hợp lệ | `FormRequest` từ chối dữ liệu (thiếu trường bắt buộc, trùng slug, sai kiểu dữ liệu) hoặc vi phạm ràng buộc nghiệp vụ |

---

## 4. Hướng dẫn kiểm thử Postman và chụp ảnh nộp bài (Mục 4 & 6.3)

1. Khởi động server Laravel:
   ```powershell
   cd D:\THLTW_Hiep_Hai_24G\backend
   php artisan serve
   ```
2. Mở **Postman** → **Import** file `docs/THLTW_P1_Postman_Collection.json` (tên Collection: `THLTW_API_Part1`).
3. Mọi request trong collection đã gắn sẵn header `Accept: application/json` và script kiểm thử tự động (`Tests`).
4. Chạy từng request (hoặc bấm **Run Collection**) để chụp ảnh nộp bài đủ các trường hợp:
   - `GET /api/categories` (**200 OK**)
   - Bài 1: `GET /api/categories/phu-kien` (**200 OK**) và `GET /api/categories/khong-co-that` (**404 Not Found**)
   - Bài 2: `GET /api/brands` (**200 OK**) và `GET /api/brands/khong-co-that` (**404 Not Found**)
   - Bài 3: `GET /api/products` (**200 OK**, 12 sản phẩm + `links`/`meta`) và `GET /api/products?page=2` (**200 OK**, trang 2)
   - Bổ sung: `GET /api/products/featured` (**200 OK**), `GET /api/user` (**401**), `POST /api/admin/categories` rỗng (**422**).

---

## 5. Checklist Tiêu chí đánh giá (Mục 6.3)

- [x] Tuân thủ đúng thứ tự và vị trí file của 6 bước (`Model`, `FormRequest`, `Api/*Controller`, `Resource`, `routes/api.php`, `Postman/PHPUnit Test`)
- [x] JSON bọc trong khóa `data`, không lộ cột thừa (`status`, `created_at`, `updated_at`, `deleted_at` được ẩn trên API công khai)
- [x] Kiểm thử đầy đủ cả trường hợp đúng (`200`) và sai (`404`, `401`, `422`)
- [x] Bài 3 hiển thị đúng **12 sản phẩm** ở trang 1 và thông tin phân trang đầy đủ (`links`, `meta`, `?page=2`)
