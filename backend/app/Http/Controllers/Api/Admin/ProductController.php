<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    // GET /api/admin/products?page=&per_page=&keyword=&category_id=&brand_id=&status=&featured=
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Product::with(['category', 'brand'])
            ->when($request->filled('keyword'), function ($q) use ($request) {
                $kw = trim((string) $request->input('keyword'));
                $q->where(function ($sub) use ($kw) {
                    $sub->where('name', 'like', "%{$kw}%")
                        ->orWhere('slug', 'like', "%{$kw}%");
                });
            })
            ->when($request->filled('category_id'), fn ($q) =>
                $q->where('category_id', $request->integer('category_id')))
            ->when($request->filled('brand_id'), fn ($q) =>
                $q->where('brand_id', $request->integer('brand_id')))
            ->when($request->filled('status'), fn ($q) =>
                $q->where('status', $request->integer('status')))
            ->when($request->filled('featured'), fn ($q) =>
                $q->where('featured', $request->integer('featured')))
            ->orderByDesc('id');

        $perPage = max(1, min($request->integer('per_page', 50), 100));

        return ProductResource::collection($query->paginate($perPage)->withQueryString());
    }

    // POST /api/admin/products
    public function store(ProductRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['status'] = isset($data['status']) ? (int) $data['status'] : 1;
        $data['featured'] = isset($data['featured']) ? (int) $data['featured'] : 0;

        $product = Product::create($data);
        $product->load(['category', 'brand']);

        return (new ProductResource($product))
            ->additional(['message' => 'Thêm sản phẩm thành công và đã đồng bộ lên cửa hàng.'])
            ->response()
            ->setStatusCode(201);
    }

    // GET /api/admin/products/{product}
    public function show(Product $product): ProductResource
    {
        $product->load(['category', 'brand']);

        return new ProductResource($product);
    }

    // PUT /api/admin/products/{product}
    public function update(ProductRequest $request, Product $product): ProductResource
    {
        $data = $request->validated();
        if (array_key_exists('status', $data)) {
            $data['status'] = (int) $data['status'];
        }
        if (array_key_exists('featured', $data)) {
            $data['featured'] = (int) $data['featured'];
        }

        $product->update($data);
        $product->load(['category', 'brand']);

        return (new ProductResource($product))
            ->additional(['message' => 'Cập nhật sản phẩm thành công và đã đồng bộ lên cửa hàng.']);
    }

    // PATCH /api/admin/products/{product}/toggle
    public function toggle(Request $request, Product $product): ProductResource
    {
        $field = $request->input('field');
        if ($field === 'featured') {
            $product->featured = $product->featured ? 0 : 1;
        } else {
            $product->status = $product->status ? 0 : 1;
        }
        $product->save();
        $product->load(['category', 'brand']);

        return (new ProductResource($product))
            ->additional(['message' => 'Đã cập nhật trạng thái sản phẩm.']);
    }

    // DELETE /api/admin/products/{product}
    public function destroy(Product $product): JsonResponse
    {
        if (DB::table('order_items')->where('product_id', $product->id)->exists()) {
            return response()->json([
                'message' => 'Không thể xóa vĩnh viễn: sản phẩm đã phát sinh trong đơn hàng. Hãy chuyển trạng thái sang Ẩn (0) thay vì xóa.',
            ], 422);
        }

        DB::table('cart_items')->where('product_id', $product->id)->delete();
        $product->delete();

        return response()->json([
            'message' => 'Đã xóa sản phẩm và đồng bộ với cửa hàng.',
        ]);
    }
}
