<?php

namespace App\Services;

use App\Models\Order;
use App\Support\OrderStatus;
use App\Support\OrderStore;
use RuntimeException;

class OrderDeletionService
{
    private const BLOCKED_STATUSES = [
        'shipping', 'delivered', 'received', 'return_requested', 'returned',
    ];

    public function __construct(
        private readonly InventoryService $inventory,
        private readonly CouponService $coupons,
    ) {}

    public function canDelete(array $order): bool
    {
        if (($order['payment_status'] ?? 'pending') === 'paid') {
            return false;
        }

        $stage = OrderStatus::stageOf($order);
        if (in_array($stage, self::BLOCKED_STATUSES, true)) {
            return false;
        }

        return in_array($stage, ['pending', 'placed', 'confirmed', 'cancelled'], true);
    }

    public function deleteReason(array $order): string
    {
        if (($order['payment_status'] ?? 'pending') === 'paid') {
            return 'Không thể xoá đơn đã thanh toán.';
        }

        $stage = OrderStatus::stageOf($order);
        if (in_array($stage, self::BLOCKED_STATUSES, true)) {
            return 'Không thể xoá đơn đang giao hàng, đã giao hoặc đã hoàn tất.';
        }

        if (!in_array($stage, ['pending', 'placed', 'confirmed', 'cancelled'], true)) {
            return 'Trạng thái đơn không cho phép xoá.';
        }

        return '';
    }

    /** @return array{deleted: int, skipped: int, errors: list<string>} */
    public function deleteMany(array $ids): array
    {
        $deleted = 0;
        $skipped = 0;
        $errors  = [];

        foreach ($ids as $id) {
            try {
                if ($this->deleteOne((int) $id)) {
                    $deleted++;
                } else {
                    $skipped++;
                }
            } catch (RuntimeException $e) {
                $skipped++;
                $errors[] = "Đơn #{$id}: {$e->getMessage()}";
            }
        }

        return compact('deleted', 'skipped', 'errors');
    }

    public function deleteOne(int $id): bool
    {
        $order = OrderStore::find($id);
        if (!$order) {
            throw new RuntimeException('Không tìm thấy đơn hàng.');
        }

        $reason = $this->deleteReason($order);
        if ($reason !== '') {
            throw new RuntimeException($reason);
        }

        $stage = OrderStatus::stageOf($order);
        if ($stage !== 'cancelled') {
            $this->inventory->restoreForOrderItems($order['items'] ?? []);
        }

        if (!empty($order['discount_code']) && (int) ($order['discount'] ?? 0) > 0) {
            $this->coupons->decrementUsage($order['discount_code']);
        }

        Order::where('id', $id)->delete();

        return true;
    }
}
