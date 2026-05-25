<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Support\BlogStore;
use Illuminate\Routing\Controller;

class HomeController extends Controller
{
    public function index()
    {
        $selections = [
            ['category' => 'len-soi',     'slug' => 'len-cotton-pastel',  'badge' => 'Hot',  'data_cat' => 'yarn'],
            ['category' => 'len-soi',     'slug' => 'len-gradient-ombre', 'badge' => 'Mới',  'data_cat' => 'yarn'],
            ['category' => 'kim-moc',     'slug' => 'kim-dan-inox-9',     'badge' => null,   'data_cat' => 'tools'],
            ['category' => 'starter-kit', 'slug' => 'kit-gau-bong',       'badge' => 'Sale', 'data_cat' => 'kits'],
            ['category' => 'len-soi',     'slug' => 'len-mohair-anh-kim', 'badge' => null,   'data_cat' => 'yarn'],
            ['category' => 'kim-moc',     'slug' => 'moc-ergonomic-go',   'badge' => 'Hot',  'data_cat' => 'tools'],
        ];

        $featured = [];
        foreach ($selections as $sel) {
            $product = Product::with('category')
                ->whereHas('category', fn ($q) => $q->where('slug', $sel['category']))
                ->where('slug', $sel['slug'])
                ->where('status', 'active')
                ->first();

            if ($product) {
                $featured[] = [
                    'slug'          => $product->slug,
                    'name'          => $product->name,
                    'price'         => (int) $product->price,
                    'oldPrice'      => $product->old_price ? (int) $product->old_price : null,
                    'image'         => $product->thumbnail ?? '/images/1.jpg',
                    'shortDesc'     => $product->short_desc ?? '',
                    'category_slug' => $sel['category'],
                    'badge'         => $sel['badge'],
                    'data_cat'      => $sel['data_cat'],
                ];
            }
        }

        $recentPosts = BlogStore::queryPublished()
            ->take(3)
            ->map(fn ($p) => BlogStore::postToArray($p))
            ->values()
            ->all();

        return view('user.home.index', [
            'featured'    => $featured,
            'recentPosts' => $recentPosts,
            'isHome'      => true,
        ]);
    }
}
