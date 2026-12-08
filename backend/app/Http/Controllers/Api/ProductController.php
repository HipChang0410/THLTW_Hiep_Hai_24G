<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    /** GET /api/products?page=1&per_page=12&keyword=&category=&brand=&sort= - danh sách có phân trang */
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) $request->input('per_page', 12), 100));

        $query = Product::active()->with(['category', 'brand']);

        if ($request->filled('keyword')) {
            $kw = trim((string) $request->input('keyword'));
            $query->where(function ($q) use ($kw) {
                $q->where('name', 'like', "%{$kw}%")
                    ->orWhere('description', 'like', "%{$kw}%");
            });
        }

        if ($request->filled('category') && $request->input('category') !== 'all') {
            $slug = (string) $request->input('category');
            $cat = Category::with('children')->where('slug', $slug)->first();
            if ($cat) {
                $ids = array_merge([$cat->id], $cat->children->pluck('id')->all());
                $query->whereIn('category_id', $ids);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        if ($request->filled('brand') && $request->input('brand') !== 'all') {
            $brandSlug = (string) $request->input('brand');
            $query->whereHas('brand', fn ($q) => $q->where('slug', $brandSlug));
        }

        if ($request->input('sort') === 'latest') {
            $query->orderByDesc('id');
        } else {
            $query->orderBy('id');
        }

        return ProductResource::collection(
            $query->paginate($perPage)->withQueryString()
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
            Product::featured()->with(['category', 'brand'])->orderByDesc('id')->take(8)->get()
        );
    }
}
