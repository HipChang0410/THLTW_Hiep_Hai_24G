<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $coupons = [
            [
                'code'             => 'GIAM10',
                'discount_type'    => 'percent',
                'discount_value'   => 10,
                'min_order_amount' => 1000000,
                'usage_limit'      => 100,
                'used_count'       => 0,
                'expires_at'       => now()->addMonths(6),
                'status'           => 1,
            ],
            [
                'code'             => 'GIAM500K',
                'discount_type'    => 'fixed',
                'discount_value'   => 500000,
                'min_order_amount' => 5000000,
                'usage_limit'      => 50,
                'used_count'       => 0,
                'expires_at'       => now()->addMonths(6),
                'status'           => 1,
            ],
            [
                'code'             => 'WELCOME100K',
                'discount_type'    => 'fixed',
                'discount_value'   => 100000,
                'min_order_amount' => 500000,
                'usage_limit'      => null,
                'used_count'       => 0,
                'expires_at'       => now()->addYear(),
                'status'           => 1,
            ],
            [
                'code'             => 'HETHAN',
                'discount_type'    => 'percent',
                'discount_value'   => 20,
                'min_order_amount' => 0,
                'usage_limit'      => 10,
                'used_count'       => 0,
                'expires_at'       => now()->subDay(),
                'status'           => 1,
            ],
        ];

        foreach ($coupons as $item) {
            Coupon::updateOrCreate(['code' => $item['code']], $item);
        }
    }
}
