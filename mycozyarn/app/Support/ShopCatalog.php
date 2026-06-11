<?php

namespace App\Support;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Support\Collection;

/**
 * Chuyển Product/Category DB sang shape array mà views shop legacy đang dùng.
 */
class ShopCatalog
{
    /** @return array<string, array{slug:string,name:string,image?:string,desc?:string}> */
    public static function categoriesMap(): array
    {
        $map = [];
        foreach (Category::orderBy('name')->get() as $cat) {
            $map[$cat->slug] = [
                'slug'  => $cat->slug,
                'name'  => $cat->name,
                'image' => $cat->image,
                'desc'  => $cat->description,
                'tag'   => $cat->tag ?? '',
            ];
        }
        return $map;
    }

    /** @return array<string, list<array<string, mixed>>> */
    public static function productsByCategory(): array
    {
        $grouped = [];
        $products = Product::with('category')
            ->where('status', 'active')
            ->orderBy('name')
            ->get();

        foreach ($products as $p) {
            $slug = $p->category?->slug;
            if (!$slug) {
                continue;
            }
            $grouped[$slug][] = self::productToArray($p);
        }
        return $grouped;
    }

    public static function productToArray(Product $p): array
    {
        $variants = $p->variants ?? [];
        if (empty($variants)) {
            $variants = [['label' => 'Mặc định', 'color' => '#ccc', 'stock' => (int) $p->stock_quantity]];
        }

        return [
            'id'        => $p->id,
            'slug'      => $p->slug,
            'name'      => $p->name,
            'price'     => (int) $p->price,
            'oldPrice'  => $p->old_price ? (int) $p->old_price : null,
            'shortDesc' => $p->short_desc ?? '',
            'desc'      => $p->description ?? '',
            'image'     => $p->thumbnail ?? '/images/1.jpg',
            'unit'      => $p->unit ?? 'cuộn',
            'tag'       => $p->tag,
            'variants'  => $variants,
            'sizes'     => $p->sizes ?? [],
            'features'  => $p->features ?? [],
            'quantity'  => (int) $p->stock_quantity,
            'status'    => $p->status,
        ];
    }

    public static function relatedProducts(string $categorySlug, string $excludeSlug, int $limit = 4): array
    {
        return Product::with('category')
            ->whereHas('category', fn ($q) => $q->where('slug', $categorySlug))
            ->where('slug', '!=', $excludeSlug)
            ->where('status', 'active')
            ->limit($limit)
            ->get()
            ->map(fn (Product $p) => self::productToArray($p))
            ->values()
            ->all();
    }
}
