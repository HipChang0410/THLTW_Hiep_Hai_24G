<?php

use App\Http\Controllers\Api\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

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

// ===== QUẢN TRỊ (Phần 2 sẽ thêm middleware auth:sanctum + user.type:admin) =====
// Route /trashed phải khai báo trước apiResource
Route::prefix('admin')->group(function () {
    Route::get('/categories/trashed', [AdminCategoryController::class, 'trashed']);
    Route::patch('/categories/{id}/restore', [AdminCategoryController::class, 'restore'])->whereNumber('id');
    Route::delete('/categories/{id}/force', [AdminCategoryController::class, 'forceDelete'])->whereNumber('id');
    Route::apiResource('categories', AdminCategoryController::class);

    Route::get('/brands/trashed', [AdminBrandController::class, 'trashed']);
    Route::patch('/brands/{id}/restore', [AdminBrandController::class, 'restore'])->whereNumber('id');
    Route::delete('/brands/{id}/force', [AdminBrandController::class, 'forceDelete'])->whereNumber('id');
    Route::apiResource('brands', AdminBrandController::class);
});
