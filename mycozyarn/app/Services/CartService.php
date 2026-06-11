<?php

namespace App\Services;

use App\Interfaces\CartRepositoryInterface;
use App\Models\Product;
use Illuminate\Support\Facades\Auth;
use RuntimeException;

class CartService
{
    public function __construct(private readonly CartRepositoryInterface $cart) {}

    /** @return array<string, array<string, mixed>> */
    public function items(?int $userId = null): array
    {
        $userId = $userId ?? (int) Auth::id();
        if (!$userId) {
            return [];
        }

        $result = [];
        foreach ($this->cart->getItems($userId) as $item) {
            $product = $item->product;
            if (!$product || $product->status !== 'active') {
                continue;
            }
            $key = $this->cart->itemKey($item);
            $result[$key] = [
                'key'      => $key,
                'category' => $product->category?->slug ?? '',
                'slug'     => $product->slug,
                'name'     => $product->name,
                'image'    => $product->thumbnail ?? '/images/1.jpg',
                'price'    => (int) $product->price,
                'variant'  => $item->variant,
                'size'     => $item->size,
                'qty'      => (int) $item->quantity,
                'product_id' => $product->id,
            ];
        }
        return $result;
    }

    public function count(?int $userId = null): int
    {
        return array_sum(array_column($this->items($userId), 'qty'));
    }

    public function subtotal(?int $userId = null): int
    {
        $total = 0;
        foreach ($this->items($userId) as $item) {
            $total += ((int) $item['price']) * ((int) $item['qty']);
        }
        return $total;
    }

    public function add(int $productId, ?string $variant, ?string $size, int $qty = 1, ?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        if (!$userId) {
            throw new RuntimeException('Cần đăng nhập để thêm vào giỏ.');
        }

        $product = Product::with('category')->findOrFail($productId);
        if ($product->status !== 'active') {
            throw new RuntimeException('Sản phẩm không còn bán.');
        }

        $key = $this->cart->itemKeyFromProduct($product, $variant, $size);
        $existing = $this->cart->findItem($userId, $key);
        $existingQty = $existing ? (int) $existing->quantity : 0;
        $this->assertVariantStock($product, $variant, $existingQty + $qty);

        $this->cart->addOrIncrement($userId, $product->id, $variant, $size, $qty, (int) $product->price);
    }

    public function update(string $key, int $qty, ?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $item   = $this->cart->findItem($userId, $key);
        if ($item && $item->product) {
            $this->assertVariantStock($item->product, $item->variant, $qty);
        }
        $this->cart->updateQuantity($userId, $key, $qty);
    }

    public function remove(string $key, ?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $this->cart->remove($userId, $key);
    }

    public function removeMany(array $keys, ?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $this->cart->removeMany($userId, $keys);
    }

    public function clear(?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $this->cart->clear($userId);
    }

    /** @return array<string, array<string, mixed>> */
    public function checkoutItems(?int $userId = null): array
    {
        $userId = $userId ?? (int) Auth::id();
        if (!$userId) {
            return [];
        }

        $selected = $this->cart->getSelectedItems($userId);
        if (empty($selected)) {
            return [];
        }

        $result = [];
        foreach ($selected as $item) {
            $product = $item->product;
            if (!$product || $product->status !== 'active') {
                throw new RuntimeException('Một số sản phẩm đã chọn không còn bán. Vui lòng cập nhật giỏ hàng.');
            }
            $key = $this->cart->itemKey($item);
            $price = $item->unit_price !== null ? (int) $item->unit_price : (int) $product->price;
            $result[$key] = [
                'key'        => $key,
                'category'   => $product->category?->slug ?? '',
                'slug'       => $product->slug,
                'name'       => $product->name,
                'image'      => $product->thumbnail ?? '/images/1.jpg',
                'price'      => $price,
                'variant'    => $item->variant,
                'size'       => $item->size,
                'qty'        => (int) $item->quantity,
                'product_id' => $product->id,
            ];
        }

        if (count($result) < count($selected)) {
            throw new RuntimeException('Không thể thanh toán — vui lòng kiểm tra lại giỏ hàng.');
        }

        return $result;
    }

    public function setCheckoutSelection(array $keys, ?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $this->cart->setCheckoutSelection($userId, $keys);
    }

    public function clearCheckoutSelection(?int $userId = null): void
    {
        $userId = $userId ?? (int) Auth::id();
        $this->cart->clearCheckoutSelection($userId);
    }

    /** @return array<string, array<string, mixed>> */
    public function selectedItems(array $keys, ?int $userId = null): array
    {
        $all = $this->items($userId);
        $selected = [];
        foreach ($keys as $k) {
            if (isset($all[$k])) {
                $selected[$k] = $all[$k];
            }
        }
        return $selected;
    }

    private function assertVariantStock(Product $product, ?string $variant, int $qty): void
    {
        $variants = $product->variants ?? [];
        if (empty($variants)) {
            if ($qty > (int) $product->stock_quantity) {
                throw new RuntimeException('Số lượng vượt quá tồn kho.');
            }
            return;
        }

        $label = $variant ?: ($variants[0]['label'] ?? null);
        foreach ($variants as $v) {
            if (($v['label'] ?? '') === $label) {
                $stock = (int) ($v['stock'] ?? 0);
                if ($qty > $stock) {
                    throw new RuntimeException("Chỉ còn {$stock} sản phẩm cho phân loại này.");
                }
                return;
            }
        }
        throw new RuntimeException('Phân loại sản phẩm không hợp lệ.');
    }
}
