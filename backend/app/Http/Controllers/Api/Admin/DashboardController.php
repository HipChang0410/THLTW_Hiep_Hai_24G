<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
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
        $lowStockProducts = Product::where('qty', '<=', 5)->count();

        $totalCategories = Category::count();
        $activeCategories = Category::where('status', 1)->count();
        $totalBrands = Brand::count();
        $activeBrands = Brand::where('status', 1)->count();

        $totalCoupons = Coupon::count();
        $activeCoupons = Coupon::where('status', 1)->count();

        $totalOrders = Order::count();
        $pendingOrders = Order::where('status', 'pending')->count();
        $completedOrders = Order::where('status', 'completed')->count();
        $totalRevenue = (float) Order::where('status', '!=', 'cancelled')->sum('total_amount');

        $totalMembers = Member::count();

        $recentOrders = Order::with(['member:id,full_name,email,phone', 'items'])
            ->latest()
            ->take(5)
            ->get();

        return response()->json([
            'status' => true,
            'data' => [
                'products' => [
                    'total' => $totalProducts,
                    'active' => $activeProducts,
                    'hidden' => $totalProducts - $activeProducts,
                    'featured' => $featuredProducts,
                    'low_stock' => $lowStockProducts,
                ],
                'categories' => [
                    'total' => $totalCategories,
                    'active' => $activeCategories,
                ],
                'brands' => [
                    'total' => $totalBrands,
                    'active' => $activeBrands,
                ],
                'coupons' => [
                    'total' => $totalCoupons,
                    'active' => $activeCoupons,
                ],
                'orders' => [
                    'total' => $totalOrders,
                    'pending' => $pendingOrders,
                    'completed' => $completedOrders,
                    'revenue' => $totalRevenue,
                ],
                'members' => [
                    'total' => $totalMembers,
                ],
                'recent_orders' => $recentOrders,
                'synced_at' => now()->toDateTimeString(),
            ],
        ]);
    }
}
