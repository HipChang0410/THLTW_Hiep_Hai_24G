<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CategoryController extends Controller
{
    /**
     * GET /api/categories
     * Mặc định: cây danh mục gốc kèm danh mục con (không phân trang, dùng dựng menu).
     * Có ?page= hoặc ?per_page= thì trả danh sách phân trang.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Category::active()
            ->whereNull('parent_id')
            ->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])
            ->orderBy('sort_order');

        if ($request->hasAny(['page', 'per_page'])) {
            $perPage = max(1, min($request->integer('per_page', 12), 100));

            return CategoryResource::collection($query->paginate($perPage)->withQueryString());
        }

        return CategoryResource::collection($query->get());
    }

    /** GET /api/categories/{slug} - chi tiết theo slug (chỉ danh mục đang hiển thị) */
    public function show(string $slug): CategoryResource
    {
        $category = Category::active()
            ->where('slug', $slug)
            ->with([
                'parent',
                'children' => fn ($q) => $q->active()->orderBy('sort_order'),
            ])
            ->firstOrFail();

        return new CategoryResource($category);
    }

    /** GET /api/categories/id/{id} - chi tiết theo id */
    public function showById(int $id): CategoryResource
    {
        $category = Category::active()
            ->where('id', $id)
            ->with([
                'parent',
                'children' => fn ($q) => $q->active()->orderBy('sort_order'),
            ])
            ->firstOrFail();

        return new CategoryResource($category);
    }
}
