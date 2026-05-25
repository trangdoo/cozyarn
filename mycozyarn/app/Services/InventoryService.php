<?php

namespace App\Services;

use App\Models\Product;

class InventoryService
{
    /** Trừ tồn kho sau khi đặt hàng thành công. */
    public function decrementForOrderItems(array $items): void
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

            $variant = $item['variant'] ?? null;
            $variants = $product->variants ?? [];

            if (!empty($variants)) {
                $updated = false;
                foreach ($variants as &$v) {
                    if (($v['label'] ?? '') === $variant) {
                        $v['stock'] = max(0, (int) ($v['stock'] ?? 0) - $qty);
                        $updated = true;
                        break;
                    }
                }
                unset($v);
                if ($updated) {
                    $product->variants = $variants;
                    $product->stock_quantity = array_sum(array_column($variants, 'stock'));
                    $product->save();
                }
            } else {
                $product->stock_quantity = max(0, (int) $product->stock_quantity - $qty);
                $product->save();
            }
        }
    }
}
