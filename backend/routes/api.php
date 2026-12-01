<?php

use App\Http\Controllers\Api\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Api\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// ===== XÁC THỰC THÀNH VIÊN (PHẦN 3 — 6 API) =====
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'user.type:member'])->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::put('/profile', [AuthController::class, 'updateProfile']);
        Route::put('/change-password', [AuthController::class, 'changePassword']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// ===== CÔNG KHAI =====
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

// ===== QUẢN TRỊ (PHẦN 3 — 3 API XÁC THỰC ADMIN + BẢO VỆ CRUD BẰNG SANCTUM & user.type:admin) =====
Route::prefix('admin')->group(function () {
    Route::post('/auth/login', [AdminAuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'user.type:admin'])->group(function () {
        Route::get('/auth/me', [AdminAuthController::class, 'me']);
        Route::post('/auth/logout', [AdminAuthController::class, 'logout']);

        // Route /trashed phải khai báo trước apiResource
        Route::get('/categories/trashed', [AdminCategoryController::class, 'trashed']);
        Route::patch('/categories/{id}/restore', [AdminCategoryController::class, 'restore'])->whereNumber('id');
        Route::delete('/categories/{id}/force', [AdminCategoryController::class, 'forceDelete'])->whereNumber('id');
        Route::apiResource('categories', AdminCategoryController::class);

        Route::get('/brands/trashed', [AdminBrandController::class, 'trashed']);
        Route::patch('/brands/{id}/restore', [AdminBrandController::class, 'restore'])->whereNumber('id');
        Route::delete('/brands/{id}/force', [AdminBrandController::class, 'forceDelete'])->whereNumber('id');
        Route::apiResource('brands', AdminBrandController::class);
    });
});
