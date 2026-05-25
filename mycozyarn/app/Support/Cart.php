<?php

namespace App\Support;

use App\Services\CartService;
use Illuminate\Support\Facades\Auth;

/**
 * Facade giỏ hàng — delegate sang CartService (DB per user).
 * Giữ API static cũ để views/controllers không phải đổi hàng loạt.
 */
class Cart
{
    private static function svc(): CartService
    {
        return app(CartService::class);
    }

    private static function userId(): int
    {
        return (int) Auth::id();
    }

    public static function items(): array
    {
        return self::svc()->items(self::userId());
    }

    public static function count(): int
    {
        return self::svc()->count(self::userId());
    }

    public static function subtotal(): int
    {
        return self::svc()->subtotal(self::userId());
    }

    public static function makeKey(string $category, string $slug, ?string $variant = null, ?string $size = null): string
    {
        return sprintf('%s|%s|%s|%s', $category, $slug, $variant ?? '', $size ?? '');
    }

    /** @param array{product_id?:int,category?:string,slug?:string,name?:string,image?:string,price?:int,variant?:string,size?:string} $data */
    public static function add(string $key, array $data, int $qty = 1): void
    {
        $productId = (int) ($data['product_id'] ?? 0);
        if ($productId <= 0) {
            throw new \RuntimeException('Thiếu product_id.');
        }
        self::svc()->add(
            $productId,
            $data['variant'] ?? null,
            $data['size'] ?? null,
            $qty,
            self::userId(),
        );
    }

    public static function update(string $key, int $qty): void
    {
        self::svc()->update($key, $qty, self::userId());
    }

    public static function remove(string $key): void
    {
        self::svc()->remove($key, self::userId());
    }

    public static function clear(): void
    {
        self::svc()->clear(self::userId());
    }
}
