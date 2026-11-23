<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CategoryController extends Controller
{
    /** GET /api/categories?page=1&per_page=12 - danh sách có phân trang */
    public function index(): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) request('per_page', 12), 100));

        return CategoryResource::collection(
            Category::active()->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])->orderBy('sort_order')->paginate($perPage)
        );
    }

    /** GET /api/categories/{slug} - chi tiết theo slug */
    public function show(string $slug): CategoryResource
    {
        return new CategoryResource(
            Category::active()->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])->where('slug', $slug)->firstOrFail()
        );
    }

    /** GET /api/categories/id/{id} - chi tiết theo id */
    public function showById(int $id): CategoryResource
    {
        return new CategoryResource(
            Category::active()->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])->where('id', $id)->firstOrFail()
        );
    }
}
