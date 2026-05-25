<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $coupons = [
            ['code' => 'COZY10',  'type' => 'percent', 'value' => 10,  'min_order' => 200000],
            ['code' => 'YARN50K', 'type' => 'fixed',   'value' => 50000, 'min_order' => 300000],
        ];

        foreach ($coupons as $c) {
            Coupon::updateOrCreate(
                ['code' => $c['code']],
                [
                    'type'       => $c['type'],
                    'value'      => $c['value'],
                    'min_order'  => $c['min_order'],
                    'active'     => true,
                    'used_count' => 0,
                ],
            );
        }

        $this->command?->info('Seeded coupons.');
    }
}
