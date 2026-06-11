<?php

namespace App\Services;

use App\Models\Product;
use RuntimeException;

class InventoryService
{
    /** Validate + trừ tồn kho atomically (lock row). */
    public function validateAndDecrementForOrderItems(array $items): void
    {
        foreach ($items as $item) {
            $productId = (int) ($item['product_id'] ?? 0);
            $qty       = (int) ($item['qty'] ?? 1);
            if ($productId <= 0 || $qty <= 0) {
                throw new RuntimeException('Sản phẩm trong giỏ không hợp lệ.');
            }

            $product = Product::where('id', $productId)->lockForUpdate()->first();
            if (!$product || $product->status !== 'active') {
                throw new RuntimeException('Một số sản phẩm không còn bán hoặc đã bị gỡ.');
            }

            $variant = $item['variant'] ?? null;
            $variants = $product->variants ?? [];

            if (!empty($variants)) {
                $found = false;
                foreach ($variants as &$v) {
                    if (($v['label'] ?? '') === $variant) {
                        $stock = (int) ($v['stock'] ?? 0);
                        if ($qty > $stock) {
                            throw new RuntimeException("Sản phẩm «{$product->name}» chỉ còn {$stock} cho phân loại này.");
                        }
                        $v['stock'] = $stock - $qty;
                        $found = true;
                        break;
                    }
                }
                unset($v);
                if (!$found) {
                    throw new RuntimeException("Phân loại sản phẩm «{$product->name}» không còn hợp lệ.");
                }
                $product->variants = $variants;
                $product->stock_quantity = array_sum(array_column($variants, 'stock'));
            } else {
                if ($qty > (int) $product->stock_quantity) {
                    throw new RuntimeException("Sản phẩm «{$product->name}» chỉ còn {$product->stock_quantity} trong kho.");
                }
                $product->stock_quantity = (int) $product->stock_quantity - $qty;
            }

            $product->save();
        }
    }

    /** Hoàn tồn kho khi huỷ đơn. */
    public function restoreForOrderItems(array $items): void
    {
        foreach ($items as $item) {
            $productId = (int) ($item['product_id'] ?? 0);
            $qty       = (int) ($item['qty'] ?? 1);
            if ($productId <= 0 || $qty <= 0) {
                continue;
            }

            $product = Product::find($productId);
            if (!$product) {
                continue;
            }

            $variant  = $item['variant'] ?? null;
            $variants = $product->variants ?? [];

            if (!empty($variants)) {
                foreach ($variants as &$v) {
                    if (($v['label'] ?? '') === $variant) {
                        $v['stock'] = (int) ($v['stock'] ?? 0) + $qty;
                        break;
                    }
                }
                unset($v);
                $product->variants = $variants;
                $product->stock_quantity = array_sum(array_column($variants, 'stock'));
            } else {
                $product->stock_quantity = (int) $product->stock_quantity + $qty;
            }

            $product->save();
        }
    }

    /** @deprecated Use validateAndDecrementForOrderItems */
    public function decrementForOrderItems(array $items): void
    {
        $this->validateAndDecrementForOrderItems($items);
    }
}
