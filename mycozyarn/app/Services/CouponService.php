<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Product;
use Illuminate\Support\Facades\DB;

class CouponService
{
    /** @return array{total: int, discount: int, code: ?string} */
    public function apply(?string $code, int $subtotal, int $shippingFee, int $total): array
    {
        $code = strtoupper(trim((string) $code));
        if ($code === '') {
            return ['total' => $total, 'discount' => 0, 'code' => null];
        }

        $coupon = Coupon::where('code', $code)->where('active', true)->first();
        if (!$coupon || !$this->isValid($coupon, $subtotal + $shippingFee)) {
            return ['total' => $total, 'discount' => 0, 'code' => null];
        }

        $before = $total;
        if ($coupon->type === 'percent') {
            $total -= (int) floor($total * $coupon->value / 100);
        } else {
            $total -= (int) $coupon->value;
        }
        $total = max(0, $total);

        return [
            'total'    => $total,
            'discount' => max(0, $before - $total),
            'code'     => $coupon->code,
        ];
    }

    public function incrementUsage(?string $code): void
    {
        if (!$code) {
            return;
        }
        Coupon::where('code', $code)->increment('used_count');
    }

    /** @return list<array{code: string, label: string}> */
    public function listActiveForDisplay(): array
    {
        return Coupon::where('active', true)
            ->orderBy('code')
            ->get()
            ->map(function (Coupon $c) {
                $label = $c->type === 'percent'
                    ? "Giảm {$c->value}% toàn bộ đơn"
                    : 'Giảm ' . number_format($c->value, 0, ',', '.') . ' ₫ (đơn từ ' . number_format($c->min_order, 0, ',', '.') . ' ₫)';
                return ['code' => $c->code, 'label' => $label];
            })
            ->all();
    }

    private function isValid(Coupon $coupon, int $orderTotal): bool
    {
        if ($coupon->expires_at && now()->gt($coupon->expires_at)) {
            return false;
        }
        if ($orderTotal < (int) $coupon->min_order) {
            return false;
        }
        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            return false;
        }
        return true;
    }
}
