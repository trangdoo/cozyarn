<?php

namespace App\Repositories;

use App\Interfaces\CartRepositoryInterface;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Support\Cart as CartSupport;

class CartRepository implements CartRepositoryInterface
{
    public function getOrCreateCart(int $userId): Cart
    {
        return Cart::firstOrCreate(['user_id' => $userId]);
    }

    public function getItems(int $userId): array
    {
        $cart = $this->getOrCreateCart($userId);

        return CartItem::with(['product.category'])
            ->where('cart_id', $cart->id)
            ->get()
            ->all();
    }

    public function findItem(int $userId, string $key): ?CartItem
    {
        foreach ($this->getItems($userId) as $item) {
            if ($this->itemKey($item) === $key) {
                return $item;
            }
        }
        return null;
    }

    public function addOrIncrement(int $userId, int $productId, ?string $variant, ?string $size, int $qty, ?int $unitPrice = null): CartItem
    {
        $cart = $this->getOrCreateCart($userId);
        $variant = $variant ?: null;
        $size    = $size ?: null;
        $qty     = max(1, $qty);

        $existing = CartItem::where('cart_id', $cart->id)
            ->where('product_id', $productId)
            ->where('variant', $variant)
            ->where('size', $size)
            ->first();

        if ($existing) {
            $existing->quantity += $qty;
            if ($unitPrice !== null && $existing->unit_price === null) {
                $existing->unit_price = $unitPrice;
            }
            $existing->save();
            return $existing->load(['product.category']);
        }

        return CartItem::create([
            'cart_id'    => $cart->id,
            'product_id' => $productId,
            'variant'    => $variant,
            'size'       => $size,
            'quantity'   => $qty,
            'unit_price' => $unitPrice,
            'selected'   => true,
        ])->load(['product.category']);
    }

    public function updateQuantity(int $userId, string $key, int $qty): bool
    {
        $item = $this->findItem($userId, $key);
        if (!$item) {
            return false;
        }

        if ($qty <= 0) {
            return $item->delete();
        }

        $item->quantity = $qty;
        return $item->save();
    }

    public function remove(int $userId, string $key): bool
    {
        $item = $this->findItem($userId, $key);
        return $item ? (bool) $item->delete() : false;
    }

    public function removeMany(int $userId, array $keys): void
    {
        foreach ($keys as $key) {
            $this->remove($userId, (string) $key);
        }
    }

    public function clear(int $userId): void
    {
        $cart = Cart::where('user_id', $userId)->first();
        if ($cart) {
            CartItem::where('cart_id', $cart->id)->delete();
        }
    }

    public function setCheckoutSelection(int $userId, array $keys): void
    {
        $cart = $this->getOrCreateCart($userId);
        CartItem::where('cart_id', $cart->id)->update(['selected' => false]);

        foreach ($keys as $key) {
            $item = $this->findItem($userId, (string) $key);
            if ($item) {
                $item->selected = true;
                $item->save();
            }
        }
    }

    public function getSelectedItems(int $userId): array
    {
        $cart = Cart::where('user_id', $userId)->first();
        if (!$cart) {
            return [];
        }

        return CartItem::with(['product.category'])
            ->where('cart_id', $cart->id)
            ->where('selected', true)
            ->get()
            ->all();
    }

    public function clearCheckoutSelection(int $userId): void
    {
        $cart = Cart::where('user_id', $userId)->first();
        if ($cart) {
            CartItem::where('cart_id', $cart->id)->update(['selected' => false]);
        }
    }

    public function itemKeyFromProduct(Product $product, ?string $variant, ?string $size): string
    {
        return CartSupport::makeKey(
            $product->category?->slug ?? '',
            $product->slug ?? '',
            $variant,
            $size,
        );
    }

    public function itemKey(CartItem $item): string
    {
        $product = $item->product ?? Product::with('category')->find($item->product_id);
        $cat     = $product?->category?->slug ?? '';

        return CartSupport::makeKey($cat, $product?->slug ?? '', $item->variant, $item->size);
    }
}
