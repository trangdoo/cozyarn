<?php

namespace App\Http\Controllers;

use App\Services\ProductService;
use App\Support\ShopCatalog;
use Illuminate\Routing\Controller;

class ShopController extends Controller
{
    public function __construct(private readonly ProductService $products) {}

    public function index()
    {
        return view('user.shop.index', [
            'categories' => ShopCatalog::categoriesMap(),
            'products'   => ShopCatalog::productsByCategory(),
        ]);
    }

    public function category(string $category)
    {
        $categories = ShopCatalog::categoriesMap();
        abort_unless(isset($categories[$category]), 404);

        $products = ShopCatalog::productsByCategory();

        return view('user.shop.category', [
            'category'   => $categories[$category],
            'products'   => $products[$category] ?? [],
            'categories' => $categories,
        ]);
    }

    public function product(string $category, string $product)
    {
        $categories = ShopCatalog::categoriesMap();
        abort_unless(isset($categories[$category]), 404);

        $model = $this->products->findByCategoryAndSlug($category, $product);
        abort_unless($model && $model->status === 'active', 404);

        return view('user.shop.product', [
            'category' => $categories[$category],
            'product'  => ShopCatalog::productToArray($model),
            'related'  => ShopCatalog::relatedProducts($category, $product),
        ]);
    }
}
