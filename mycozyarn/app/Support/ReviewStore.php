<?php

namespace App\Support;

use App\Models\Review;
use Illuminate\Support\Facades\Auth;

/**
 * Single source of truth cho đánh giá — thay session('reviews').
 */
class ReviewStore
{
    public static function findByKey(string $key): ?array
    {
        [$orderId, $itemKey] = self::parseKey($key);
        if (!$orderId || !$itemKey) {
            return null;
        }

        $model = Review::where('order_id', $orderId)->where('item_key', $itemKey)->first();
        return $model ? self::toArray($model, $key) : null;
    }

    /** @return array<string, array<string, mixed>> keyed by order_id::item_key */
    public static function allKeyed(): array
    {
        $result = [];
        foreach (Review::orderByDesc('created_at')->get() as $r) {
            $key = self::makeKey((string) $r->order_id, $r->item_key);
            $result[$key] = self::toArray($r, $key);
        }
        return $result;
    }

    /** @return list<array<string, mixed>> */
    public static function forUser(int $userId): array
    {
        return Review::where('user_id', $userId)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Review $r) => self::toArray($r, self::makeKey((string) $r->order_id, $r->item_key)))
            ->values()
            ->all();
    }

    public static function forOrder(int $orderId, int $userId): array
    {
        $result = [];
        foreach (Review::where('order_id', $orderId)->where('user_id', $userId)->get() as $r) {
            $key = self::makeKey((string) $r->order_id, $r->item_key);
            $result[$r->item_key] = self::toArray($r, $key);
        }
        return $result;
    }

    public static function create(int $userId, array $order, array $item, int $rating, string $comment): Review
    {
        $itemKey = $item['key'] ?? '';
        $orderId = (int) ($order['id'] ?? 0);

        return Review::create([
            'user_id'          => $userId,
            'order_id'         => $orderId,
            'product_id'       => $item['product_id'] ?? null,
            'item_key'         => $itemKey,
            'product_category' => $item['category'] ?? null,
            'product_slug'     => $item['slug'] ?? null,
            'product_name'     => $item['name'] ?? '',
            'product_image'    => $item['image'] ?? null,
            'variant'          => $item['variant'] ?? null,
            'size'             => $item['size'] ?? null,
            'rating'           => $rating,
            'comment'          => $comment,
        ]);
    }

    public static function deleteForUser(string $key, int $userId): bool
    {
        [$orderId, $itemKey] = self::parseKey($key);
        if (!$orderId || !$itemKey) {
            return false;
        }

        return (bool) Review::where('order_id', $orderId)
            ->where('item_key', $itemKey)
            ->where('user_id', $userId)
            ->delete();
    }

    public static function makeKey(string $orderId, string $itemKey): string
    {
        return $orderId . '::' . $itemKey;
    }

    private static function parseKey(string $key): array
    {
        $parts = explode('::', $key, 2);
        if (count($parts) !== 2) {
            return [null, null];
        }
        return [(int) $parts[0], $parts[1]];
    }

    private static function toArray(Review $r, string $key): array
    {
        return [
            'id'               => $key,
            'user_id'          => $r->user_id,
            'order_id'         => (string) $r->order_id,
            'item_key'         => $r->item_key,
            'product_category' => $r->product_category,
            'product_slug'     => $r->product_slug,
            'product_name'     => $r->product_name,
            'product_image'    => $r->product_image,
            'variant'          => $r->variant,
            'size'             => $r->size,
            'rating'           => (int) $r->rating,
            'comment'          => $r->comment ?? '',
            'admin_reply'      => $r->admin_reply,
            'created_at'       => $r->created_at?->toDateTimeString(),
        ];
    }
}
