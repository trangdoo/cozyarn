<?php

namespace App\Services;

use App\Support\OrderStore;

class OrderService
{
    public function findForUser(int|string $id, int $userId): ?array
    {
        return OrderStore::findForUser($id, $userId);
    }

    public function forUser(int $userId): array
    {
        return OrderStore::forUser($userId);
    }

    public function transition(
        int|string $orderId,
        string $to,
        array $allowedFrom,
        string $by,
        string $note = '',
    ): bool {
        return OrderStore::transition($orderId, $to, $allowedFrom, $by, $note);
    }

    public function markPaid(int|string $orderId, string $by = 'SePay webhook'): bool
    {
        return OrderStore::markPaid($orderId, $by);
    }
}
