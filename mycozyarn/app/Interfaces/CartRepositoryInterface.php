<?php

namespace App\Interfaces;

use App\Models\Cart;
use App\Models\CartItem;

interface CartRepositoryInterface
{
    public function getOrCreateCart(int $userId): Cart;

    /** @return list<CartItem> */
    public function getItems(int $userId): array;

    public function findItem(int $userId, string $key): ?CartItem;

    public function addOrIncrement(int $userId, int $productId, ?string $variant, ?string $size, int $qty, ?int $unitPrice = null): CartItem;

    public function itemKeyFromProduct(\App\Models\Product $product, ?string $variant, ?string $size): string;

    public function updateQuantity(int $userId, string $key, int $qty): bool;

    public function remove(int $userId, string $key): bool;

    public function removeMany(int $userId, array $keys): void;

    public function clear(int $userId): void;

    public function setCheckoutSelection(int $userId, array $keys): void;

    /** @return list<CartItem> */
    public function getSelectedItems(int $userId): array;

    public function clearCheckoutSelection(int $userId): void;
}
