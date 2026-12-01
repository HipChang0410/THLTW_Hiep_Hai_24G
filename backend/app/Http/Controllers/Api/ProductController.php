<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    /** GET /api/products?page=1&per_page=12 - danh sách có phân trang */
    public function index(): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) request('per_page', 12), 100));

        return ProductResource::collection(
            Product::active()->with(['category', 'brand'])->orderBy('id')->paginate($perPage)->withQueryString()
        );
    }

    /** GET /api/products/{slug} - chi tiết theo slug */
    public function show(string $slug): ProductResource
    {
        return new ProductResource(
            Product::active()->with(['category', 'brand'])->where('slug', $slug)->firstOrFail()
        );
    }

    /** GET /api/products/id/{id} - chi tiết theo id */
    public function showById(int $id): ProductResource
    {
        return new ProductResource(
            Product::active()->with(['category', 'brand'])->where('id', $id)->firstOrFail()
        );
    }

    /** GET /api/products/featured - sản phẩm nổi bật */
    public function featured(): AnonymousResourceCollection
    {
        return ProductResource::collection(
            Product::featured()->with(['category', 'brand'])->take(8)->get()
        );
    }
}
