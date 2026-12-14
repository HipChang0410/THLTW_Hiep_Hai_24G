<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Member;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    // GET /api/admin/overview
    public function overview(): JsonResponse
    {
        $totalProducts = Product::count();
        $activeProducts = Product::where('status', 1)->count();
        $featuredProducts = Product::where('status', 1)->where('featured', 1)->count();
        $lowStockProductsCount = Product::where('qty', '<=', 5)->count();
        $lowStockProducts = Product::with(['category:id,name', 'brand:id,name'])
            ->where('qty', '<=', 5)
            ->orderBy('qty')
            ->take(6)
            ->get(['id', 'name', 'slug', 'qty', 'price', 'sale_price', 'status', 'category_id', 'brand_id']);

        $totalCategories = Category::count();
        $activeCategories = Category::where('status', 1)->count();
        $trashedCategories = Category::onlyTrashed()->count();

        $totalBrands = Brand::count();
        $activeBrands = Brand::where('status', 1)->count();
        $trashedBrands = Brand::onlyTrashed()->count();

        $totalCoupons = Coupon::count();
        $activeCoupons = Coupon::where('status', 1)->count();

        $totalOrders = Order::count();
        $pendingOrders = Order::where('status', 'pending')->count();
        $confirmedOrders = Order::where('status', 'confirmed')->count();
        $shippingOrders = Order::where('status', 'shipping')->count();
        $completedOrders = Order::where('status', 'completed')->count();
        $cancelledOrders = Order::where('status', 'cancelled')->count();
        $totalRevenue = (float) Order::where('status', '!=', 'cancelled')->sum('total_amount');

        $totalMembers = Member::count();
        $activeMembers = Member::where('status', 1)->count();
        $totalAdmins = Admin::count();

        $recentOrders = Order::with(['member:id,full_name,email,phone', 'coupon:id,code', 'items'])
            ->latest()
            ->take(6)
            ->get();

        return response()->json([
            'status' => true,
            'data' => [
                'products' => [
                    'total' => $totalProducts,
                    'active' => $activeProducts,
                    'hidden' => $totalProducts - $activeProducts,
                    'featured' => $featuredProducts,
                    'low_stock' => $lowStockProductsCount,
                ],
                'categories' => [
                    'total' => $totalCategories,
                    'active' => $activeCategories,
                    'trashed' => $trashedCategories,
                ],
                'brands' => [
                    'total' => $totalBrands,
                    'active' => $activeBrands,
                    'trashed' => $trashedBrands,
                ],
                'coupons' => [
                    'total' => $totalCoupons,
                    'active' => $activeCoupons,
                ],
                'orders' => [
                    'total' => $totalOrders,
                    'pending' => $pendingOrders,
                    'confirmed' => $confirmedOrders,
                    'shipping' => $shippingOrders,
                    'completed' => $completedOrders,
                    'cancelled' => $cancelledOrders,
                    'revenue' => $totalRevenue,
                ],
                'members' => [
                    'total' => $totalMembers,
                    'active' => $activeMembers,
                    'locked' => $totalMembers - $activeMembers,
                ],
                'admins' => [
                    'total' => $totalAdmins,
                ],
                'low_stock_products' => $lowStockProducts,
                'recent_orders' => $recentOrders,
                'synced_at' => now()->toDateTimeString(),
            ],
        ]);
    }
}
