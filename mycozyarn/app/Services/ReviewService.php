<?php

namespace App\Services;

use App\Models\Review;
use App\Support\ReviewStore;

class ReviewService
{
    public function forUser(int $userId): array
    {
        return ReviewStore::forUser($userId);
    }

    public function forOrder(int $orderId, int $userId): array
    {
        return ReviewStore::forOrder($orderId, $userId);
    }

    public function create(int $userId, array $order, array $item, int $rating, string $comment): Review
    {
        return ReviewStore::create($userId, $order, $item, $rating, $comment);
    }

    public function deleteForUser(string $key, int $userId): bool
    {
        return ReviewStore::deleteForUser($key, $userId);
    }
}
