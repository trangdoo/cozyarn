<?php

namespace App\Services;

use App\Models\Coupon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use RuntimeException;

class AdminCouponService
{
    public function paginate(array $filters = [], int $perPage = 20): LengthAwarePaginator
    {
        $q = Coupon::query()->orderByDesc('created_at');

        if (!empty($filters['q'])) {
            $term = '%' . $filters['q'] . '%';
            $q->where('code', 'like', $term);
        }

        if (isset($filters['active']) && $filters['active'] !== '') {
            $q->where('active', (bool) $filters['active']);
        }

        return $q->paginate($perPage)->withQueryString();
    }

    public function create(array $data): Coupon
    {
        $code = strtoupper(trim((string) ($data['code'] ?? '')));
        if ($code === '') {
            throw new RuntimeException('Mã coupon không được để trống.');
        }

        if (Coupon::where('code', $code)->exists()) {
            throw new RuntimeException('Mã coupon đã tồn tại.');
        }

        return Coupon::create([
            'code'       => $code,
            'type'       => $data['type'] ?? 'percent',
            'value'      => (int) ($data['value'] ?? 0),
            'min_order'  => (int) ($data['min_order'] ?? 0),
            'max_uses'   => isset($data['max_uses']) && $data['max_uses'] !== '' ? (int) $data['max_uses'] : null,
            'active'     => (bool) ($data['active'] ?? true),
            'expires_at' => !empty($data['expires_at']) ? $data['expires_at'] : null,
        ]);
    }

    public function update(Coupon $coupon, array $data): Coupon
    {
        $code = strtoupper(trim((string) ($data['code'] ?? $coupon->code)));
        if (Coupon::where('code', $code)->where('id', '!=', $coupon->id)->exists()) {
            throw new RuntimeException('Mã coupon đã tồn tại.');
        }

        $coupon->update([
            'code'       => $code,
            'type'       => $data['type'] ?? $coupon->type,
            'value'      => (int) ($data['value'] ?? $coupon->value),
            'min_order'  => (int) ($data['min_order'] ?? $coupon->min_order),
            'max_uses'   => isset($data['max_uses']) && $data['max_uses'] !== '' ? (int) $data['max_uses'] : null,
            'active'     => (bool) ($data['active'] ?? $coupon->active),
            'expires_at' => !empty($data['expires_at']) ? $data['expires_at'] : null,
        ]);

        return $coupon->fresh();
    }

    public function delete(Coupon $coupon): void
    {
        $coupon->delete();
    }
}
