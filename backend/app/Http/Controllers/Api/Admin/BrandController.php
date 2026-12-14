<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\BrandRequest;
use App\Http\Resources\BrandResource;
use App\Models\Brand;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class BrandController extends Controller
{
    // GET /api/admin/brands?page=&per_page=&keyword=&status=&all=
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Brand::query()
            ->when($request->filled('keyword'), fn ($q) =>
                $q->where('name', 'like', '%' . $request->input('keyword') . '%'))
            ->when($request->filled('status'), fn ($q) =>
                $q->where('status', $request->integer('status')))
            ->orderBy('sort_order')
            ->orderByDesc('id');

        if ($request->boolean('all')) {
            return BrandResource::collection($query->get());
        }

        $perPage = max(1, min($request->integer('per_page', 10), 50));

        return BrandResource::collection($query->paginate($perPage)->withQueryString());
    }

    // POST /api/admin/brands
    public function store(BrandRequest $request): JsonResponse
    {
        $brand = Brand::create($request->validated());

        return (new BrandResource($brand->refresh()))
            ->additional(['message' => 'Thêm thương hiệu thành công.'])
            ->response()
            ->setStatusCode(201);
    }

    // GET /api/admin/brands/{brand}
    public function show(Brand $brand): BrandResource
    {
        return new BrandResource($brand);
    }

    // PUT /api/admin/brands/{brand}
    public function update(BrandRequest $request, Brand $brand): BrandResource
    {
        $brand->update($request->validated());

        return (new BrandResource($brand))
            ->additional(['message' => 'Cập nhật thương hiệu thành công.']);
    }

    // PATCH /api/admin/brands/{brand}/toggle
    public function toggle(Brand $brand): BrandResource
    {
        $brand->status = $brand->status ? 0 : 1;
        $brand->save();

        return (new BrandResource($brand))
            ->additional([
                'message' => $brand->status
                    ? "Đã bật hiển thị thương hiệu '{$brand->name}'."
                    : "Đã ẩn thương hiệu '{$brand->name}'.",
            ]);
    }

    // DELETE /api/admin/brands/{brand} - xóa mềm
    public function destroy(Brand $brand): JsonResponse
    {
        if (DB::table('products')->where('brand_id', $brand->id)->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa: thương hiệu đang có sản phẩm.'], 422);
        }

        $brand->delete();

        return response()->json(['message' => 'Đã xóa thương hiệu.']);
    }

    // GET /api/admin/brands/trashed
    public function trashed(Request $request): AnonymousResourceCollection
    {
        $perPage = max(1, min($request->integer('per_page', 10), 50));

        $brands = Brand::onlyTrashed()
            ->when($request->filled('keyword'), fn ($q) =>
                $q->where('name', 'like', '%' . $request->input('keyword') . '%'))
            ->orderByDesc('deleted_at')
            ->paginate($perPage)
            ->withQueryString();

        return BrandResource::collection($brands);
    }

    // PATCH /api/admin/brands/{id}/restore
    public function restore(int $id): JsonResponse
    {
        $brand = Brand::onlyTrashed()->findOrFail($id);
        $brand->restore();

        return (new BrandResource($brand))
            ->additional(['message' => 'Đã khôi phục thương hiệu.'])
            ->response();
    }

    // DELETE /api/admin/brands/{id}/force
    public function forceDelete(int $id): JsonResponse
    {
        $brand = Brand::onlyTrashed()->findOrFail($id);

        if (DB::table('products')->where('brand_id', $id)->exists()) {
            return response()->json(
                ['message' => 'Không thể xóa vĩnh viễn: thương hiệu đang có sản phẩm.'], 422);
        }

        $brand->forceDelete();

        return response()->json(['message' => 'Đã xóa vĩnh viễn thương hiệu.']);
    }
}
