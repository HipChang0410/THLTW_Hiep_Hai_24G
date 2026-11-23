<?php

use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// 1. Categories API
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/id/{id}', [CategoryController::class, 'showById']);
Route::get('/categories/{slug}', [CategoryController::class, 'show']);

// 2. Brands API
Route::get('/brands', [BrandController::class, 'index']);
Route::get('/brands/id/{id}', [BrandController::class, 'showById']);
Route::get('/brands/{slug}', [BrandController::class, 'show']);

// 3. Products API (LÆ°u Ã½: route tÄ©nh /products/featured pháº£i khai bÃ¡o trÆ°á»›c route Ä‘á»™ng /products/{slug})
Route::get('/products/featured', [ProductController::class, 'featured']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/id/{id}', [ProductController::class, 'showById']);
Route::get('/products/{slug}', [ProductController::class, 'show']);

