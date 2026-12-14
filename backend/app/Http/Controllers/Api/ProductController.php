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
    /** GET /api/products?page=1&per_page=12&keyword=&category=&brand=&min_price=&max_price=&in_stock=&on_sale=&featured=&sort= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) $request->input('per_page', 12), 100));
        $effectivePriceSql = 'COALESCE(NULLIF(sale_price, 0), price)';

        $query = Product::active()->with(['category', 'brand']);

        $kw = trim((string) ($request->input('keyword') ?? $request->input('q') ?? ''));
        if ($kw !== '') {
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

        if ($request->filled('price') && str_contains((string) $request->input('price'), '-')) {
            [$pMin, $pMax] = explode('-', (string) $request->input('price'), 2);
            if ($pMin !== '' && is_numeric($pMin)) {
                $query->whereRaw("{$effectivePriceSql} >= ?", [(float) $pMin]);
            }
            if ($pMax !== '' && is_numeric($pMax)) {
                $query->whereRaw("{$effectivePriceSql} <= ?", [(float) $pMax]);
            }
        }

        if ($request->filled('min_price') && is_numeric($request->input('min_price'))) {
            $query->whereRaw("{$effectivePriceSql} >= ?", [(float) $request->input('min_price')]);
        }

        if ($request->filled('max_price') && is_numeric($request->input('max_price'))) {
            $query->whereRaw("{$effectivePriceSql} <= ?", [(float) $request->input('max_price')]);
        }

        if ($request->boolean('in_stock')) {
            $query->where('qty', '>', 0);
        }

        if ($request->boolean('on_sale') || $request->boolean('sale')) {
            $query->whereNotNull('sale_price')
                ->where('sale_price', '>', 0)
                ->whereColumn('sale_price', '<', 'price');
        }

        if ($request->boolean('featured')) {
            $query->where('featured', 1);
        }

        switch ($request->input('sort')) {
            case 'latest':
                $query->orderByDesc('id');
                break;
            case 'price_asc':
                $query->orderByRaw("{$effectivePriceSql} ASC")->orderByDesc('id');
                break;
            case 'price_desc':
                $query->orderByRaw("{$effectivePriceSql} DESC")->orderByDesc('id');
                break;
            case 'featured':
                $query->orderByDesc('featured')->orderByDesc('id');
                break;
            case 'discount':
                $query->orderByRaw('CASE WHEN sale_price IS NOT NULL AND sale_price > 0 AND price > 0 AND sale_price < price THEN (price - sale_price) / price ELSE 0 END DESC')
                    ->orderByDesc('id');
                break;
            default:
                $query->orderBy('id');
                break;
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
