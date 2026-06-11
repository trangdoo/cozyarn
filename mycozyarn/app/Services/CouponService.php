<?php

namespace App\Services;

use App\Models\Coupon;
use RuntimeException;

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

        return $this->computeDiscount($coupon, $total);
    }

    /**
     * Áp coupon hoặc throw — dùng khi user gửi mã cụ thể.
     * @return array{total: int, discount: int, code: string}
     */
    public function applyOrFail(?string $code, int $subtotal, int $shippingFee, int $total): array
    {
        $code = strtoupper(trim((string) $code));
        if ($code === '') {
            return ['total' => $total, 'discount' => 0, 'code' => null];
        }

        $result = $this->apply($code, $subtotal, $shippingFee, $total);
        if ($result['discount'] <= 0) {
            throw new RuntimeException('Mã giảm giá không hợp lệ, đã hết hạn hoặc không đủ điều kiện áp dụng.');
        }

        return $result;
    }

    /** Lock row + increment — gọi trong checkout transaction. */
    public function incrementUsageLocked(?string $code): void
    {
        if (!$code) {
            return;
        }

        $coupon = Coupon::where('code', $code)->lockForUpdate()->first();
        if (!$coupon) {
            return;
        }

        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            throw new RuntimeException('Mã giảm giá đã hết lượt sử dụng.');
        }

        $coupon->increment('used_count');
    }

    public function incrementUsage(?string $code): void
    {
        if (!$code) {
            return;
        }
        Coupon::where('code', $code)->increment('used_count');
    }

    public function decrementUsage(?string $code): void
    {
        if (!$code) {
            return;
        }
        Coupon::where('code', $code)->where('used_count', '>', 0)->decrement('used_count');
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

    /** @return array{total: int, discount: int, code: string} */
    private function computeDiscount(Coupon $coupon, int $total): array
    {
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
}
