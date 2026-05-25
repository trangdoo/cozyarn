<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;

class SearchController
{
    public function index(Request $request)
    {
        $q       = trim((string) $request->query('q', ''));
        $results = [];

        if ($q !== '') {
            $needle = mb_strtolower($q);

            $products = Product::with('category')
                ->where('status', 'active')
                ->get();

            foreach ($products as $p) {
                $hay = mb_strtolower(
                    $p->name . ' ' .
                    ($p->short_desc ?? '') . ' ' .
                    ($p->description ?? '')
                );
                if (str_contains($hay, $needle)) {
                    $catSlug = $p->category?->slug ?? '';
                    $results[] = [
                        'slug'          => $p->slug,
                        'name'          => $p->name,
                        'price'         => (int) $p->price,
                        'oldPrice'      => $p->old_price ? (int) $p->old_price : null,
                        'shortDesc'     => $p->short_desc ?? '',
                        'image'         => $p->thumbnail ?? '/images/1.jpg',
                        'category_slug' => $catSlug,
                        'category_name' => $p->category?->name ?? $catSlug,
                    ];
                }
            }
        }

        return view('user.search', [
            'q'       => $q,
            'results' => $results,
        ]);
    }
}
