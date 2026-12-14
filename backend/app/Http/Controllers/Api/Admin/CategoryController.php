<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    // GET /api/admin/categories?page=&per_page=&keyword=&status=&all=
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Category::with('parent')
            ->when($request->filled('keyword'), fn ($q) =>
                $q->where('name', 'like', '%' . $request->input('keyword') . '%'))
            ->when($request->filled('status'), fn ($q) =>
                $q->where('status', $request->integer('status')))
            ->orderBy('sort_order')
            ->orderByDesc('id');

        // ?all=1 -> trả toàn bộ (dùng cho ô chọn danh mục cha)
        if ($request->boolean('all')) {
            return CategoryResource::collection($query->get());
        }

        $perPage = max(1, min($request->integer('per_page', 10), 50));

        return CategoryResource::collection($query->paginate($perPage)->withQueryString());
    }

    // POST /api/admin/categories
    public function store(CategoryRequest $request): JsonResponse
    {
        $category = Category::create($request->validated());

        return (new CategoryResource($category->refresh()))
            ->additional(['message' => 'Thêm danh mục thành công.'])
            ->response()
            ->setStatusCode(201);
    }

    // GET /api/admin/categories/{category} - theo id, kể cả danh mục đang ẩn
    public function show(Category $category): CategoryResource
    {
        $category->load(['parent', 'children' => fn ($q) => $q->orderBy('sort_order')]);

        return new CategoryResource($category);
    }

    // PUT /api/admin/categories/{category}
    public function update(CategoryRequest $request, Category $category): CategoryResource
    {
        $category->update($request->validated());

        return (new CategoryResource($category->load('parent')))
            ->additional(['message' => 'Cập nhật danh mục thành công.']);
    }

    // PATCH /api/admin/categories/{category}/toggle
    public function toggle(Category $category): CategoryResource
    {
        $category->status = $category->status ? 0 : 1;
        $category->save();

        return (new CategoryResource($category->load('parent')))
            ->additional([
                'message' => $category->status
                    ? "Đã bật hiển thị danh mục '{$category->name}'."
                    : "Đã ẩn danh mục '{$category->name}'.",
            ]);
    }

    // DELETE /api/admin/categories/{category} - xóa mềm
    public function destroy(Category $category): JsonResponse
    {
        if ($category->children()->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa: danh mục đang có danh mục con.'], 422);
        }

        if (DB::table('products')->where('category_id', $category->id)->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa: danh mục đang chứa sản phẩm.'], 422);
        }

        $category->delete();

        return response()->json(['message' => 'Đã xóa danh mục.']);
    }

    // GET /api/admin/categories/trashed
    public function trashed(Request $request): AnonymousResourceCollection
    {
        $perPage = max(1, min($request->integer('per_page', 10), 50));

        $categories = Category::onlyTrashed()
            ->with(['parent' => fn ($q) => $q->withTrashed()])
            ->when($request->filled('keyword'), fn ($q) =>
                $q->where('name', 'like', '%' . $request->input('keyword') . '%'))
            ->orderByDesc('deleted_at')
            ->paginate($perPage)
            ->withQueryString();

        return CategoryResource::collection($categories);
    }

    // PATCH /api/admin/categories/{id}/restore
    public function restore(int $id): JsonResponse
    {
        $category = Category::onlyTrashed()->findOrFail($id);

        if ($category->parent_id && ! Category::whereKey($category->parent_id)->exists()) {
            return response()->json(
                ['message' => 'Hãy khôi phục danh mục cha trước.'], 422);
        }

        $category->restore();

        return (new CategoryResource($category))
            ->additional(['message' => 'Đã khôi phục danh mục.'])
            ->response();
    }

    // DELETE /api/admin/categories/{id}/force
    public function forceDelete(int $id): JsonResponse
    {
        $category = Category::onlyTrashed()->findOrFail($id);

        if (Category::withTrashed()->where('parent_id', $id)->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa vĩnh viễn: vẫn còn danh mục con (kể cả trong thùng rác).'], 422);
        }

        if (DB::table('products')->where('category_id', $id)->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa vĩnh viễn: danh mục đang chứa sản phẩm.'], 422);
        }

        $category->forceDelete();

        return response()->json(['message' => 'Đã xóa vĩnh viễn danh mục.']);
    }
}
