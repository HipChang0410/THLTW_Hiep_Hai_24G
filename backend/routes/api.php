<?php

use App\Http\Controllers\Api\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Api\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\MemberController as AdminMemberController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\Admin\UploadController as AdminUploadController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\MemberAuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// ================= CÔNG KHAI (không cần token) =================
// Route cố định phải khai báo trước route có tham số {slug}
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/id/{id}', [CategoryController::class, 'showById']);
Route::get('/categories/{slug}', [CategoryController::class, 'show']);

Route::get('/brands', [BrandController::class, 'index']);
Route::get('/brands/id/{id}', [BrandController::class, 'showById']);
Route::get('/brands/{slug}', [BrandController::class, 'show']);

Route::get('/products/featured', [ProductController::class, 'featured']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/id/{id}', [ProductController::class, 'showById']);
Route::get('/products/{slug}', [ProductController::class, 'show']);

Route::get('/coupons', [CouponController::class, 'index']);

// ================= THÀNH VIÊN =================
Route::prefix('auth')->group(function () {
    // Không cần token
    Route::post('/register', [MemberAuthController::class, 'register']);
    Route::post('/login', [MemberAuthController::class, 'login'])->middleware('throttle:5,1,member-login');

    // Cần token thành viên
    Route::middleware(['auth:sanctum', 'user.type:member'])->group(function () {
        Route::post('/logout', [MemberAuthController::class, 'logout']);
        Route::get('/me', [MemberAuthController::class, 'me']);
        Route::put('/me', [MemberAuthController::class, 'updateProfile']);

        // Đổi mật khẩu bằng OTP gửi qua email (Mục 8)
        Route::post('/password/otp', [MemberAuthController::class, 'sendPasswordOtp'])
            ->middleware('throttle:3,1,password-otp');
        Route::put('/password', [MemberAuthController::class, 'changePassword'])
            ->middleware('throttle:5,1,password-change');
    });
});

// ================= GIỎ HÀNG & ĐẶT HÀNG (Cần token Member) =================
Route::middleware(['auth:sanctum', 'user.type:member'])->group(function () {
    // Giỏ hàng
    Route::get('/cart', [CartController::class, 'index']);
    Route::post('/cart/items', [CartController::class, 'store']);
    Route::put('/cart/items', [CartController::class, 'update']);
    Route::delete('/cart/items/{product_id}', [CartController::class, 'destroyItem'])->whereNumber('product_id');
    Route::delete('/cart', [CartController::class, 'clear']);

    // Khuyến mãi & Đặt hàng
    Route::post('/orders/apply-coupon', [OrderController::class, 'applyCoupon']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
    Route::patch('/orders/{id}/cancel', [OrderController::class, 'cancel'])->whereNumber('id');
});

// ================= QUẢN TRỊ =================
Route::prefix('admin')->group(function () {
    // (1) Đăng nhập: chưa có token nên nằm NGOÀI nhóm middleware
    Route::post('/login', [AdminAuthController::class, 'login'])->middleware('throttle:5,1,admin-login');

    // (2) Mọi route bên dưới bắt buộc có token của Admin
    Route::middleware(['auth:sanctum', 'user.type:admin'])->group(function () {
        // Tài khoản quản trị
        Route::post('/logout', [AdminAuthController::class, 'logout']);
        Route::get('/me', [AdminAuthController::class, 'me']);
        Route::get('/admins', [AdminAuthController::class, 'index']);
        Route::post('/register', [AdminAuthController::class, 'register']);
        Route::patch('/admins/{admin}/status', [AdminAuthController::class, 'toggleStatus'])
            ->whereNumber('admin');

        // Upload ảnh
        Route::post('/upload', [AdminUploadController::class, 'store']);

        // Tổng quan đồng bộ
        Route::get('/overview', [AdminDashboardController::class, 'overview']);

        // Sản phẩm (Đồng bộ trực tiếp với trang chủ)
        Route::patch('/products/{product}/toggle', [AdminProductController::class, 'toggle'])
            ->whereNumber('product');
        Route::apiResource('products', AdminProductController::class);

        // Đơn hàng
        Route::get('/orders', [AdminOrderController::class, 'index']);
        Route::get('/orders/{order}', [AdminOrderController::class, 'show'])
            ->whereNumber('order');
        Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])
            ->whereNumber('order');

        // Mã giảm giá
        Route::patch('/coupons/{coupon}/toggle', [AdminCouponController::class, 'toggle'])
            ->whereNumber('coupon');
        Route::apiResource('coupons', AdminCouponController::class)->except(['show']);

        // Thành viên
        Route::get('/members', [AdminMemberController::class, 'index']);
        Route::get('/members/{member}', [AdminMemberController::class, 'show'])
            ->whereNumber('member');
        Route::patch('/members/{member}/status', [AdminMemberController::class, 'toggleStatus'])
            ->whereNumber('member');

        // Danh mục (Phần 2): route cố định /trashed khai báo TRƯỚC apiResource
        Route::get('/categories/trashed', [AdminCategoryController::class, 'trashed']);
        Route::patch('/categories/{id}/restore', [AdminCategoryController::class, 'restore'])
            ->whereNumber('id');
        Route::delete('/categories/{id}/force', [AdminCategoryController::class, 'forceDelete'])
            ->whereNumber('id');
        Route::patch('/categories/{category}/toggle', [AdminCategoryController::class, 'toggle'])
            ->whereNumber('category');
        Route::apiResource('categories', AdminCategoryController::class);

        // Thương hiệu (Bài tập Phần 2 + Bài tập 5 Phần 3): tự động được bảo vệ bởi nhóm middleware
        Route::get('/brands/trashed', [AdminBrandController::class, 'trashed']);
        Route::patch('/brands/{id}/restore', [AdminBrandController::class, 'restore'])
            ->whereNumber('id');
        Route::delete('/brands/{id}/force', [AdminBrandController::class, 'forceDelete'])
            ->whereNumber('id');
        Route::patch('/brands/{brand}/toggle', [AdminBrandController::class, 'toggle'])
            ->whereNumber('brand');
        Route::apiResource('brands', AdminBrandController::class);
    });
});