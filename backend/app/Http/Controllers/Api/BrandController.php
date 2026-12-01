<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BrandResource;
use App\Models\Brand;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BrandController extends Controller
{
    /** GET /api/brands?page=1&per_page=12 - danh sách có phân trang */
    public function index(): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) request('per_page', 12), 100));

        return BrandResource::collection(
            Brand::active()->orderBy('sort_order')->paginate($perPage)->withQueryString()
        );
    }

    /** GET /api/brands/{slug} - chi tiết theo slug */
    public function show(string $slug): BrandResource
    {
        return new BrandResource(
            Brand::active()->where('slug', $slug)->firstOrFail()
        );
    }

    /** GET /api/brands/id/{id} - chi tiết theo id */
    public function showById(int $id): BrandResource
    {
        return new BrandResource(
            Brand::active()->where('id', $id)->firstOrFail()
        );
    }
}
