<?php

namespace App\Http\Controllers;

use App\Http\Requests\Cart\AddToCartRequest;
use App\Http\Requests\Cart\RemoveFromCartRequest;
use App\Http\Requests\Cart\UpdateCartRequest;
use App\Models\Product;
use App\Support\Cart;
use Illuminate\Routing\Controller;

class CartController extends Controller
{
    public function index()
    {
        return view('user.cart.index', [
            'items'    => Cart::items(),
            'subtotal' => Cart::subtotal(),
        ]);
    }

    public function add(AddToCartRequest $request)
    {
        $data = $request->validated();
        $qty  = (int) ($data['qty'] ?? 1);

        try {
            Cart::add('', [
                'product_id' => (int) $data['product_id'],
                'variant'    => $data['variant'] ?? null,
                'size'       => $data['size'] ?? null,
            ], $qty);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['cart' => $e->getMessage()]);
        }

        $product = Product::find($data['product_id']);
        return back()->with('cart_flash', 'Đã thêm "' . ($product?->name ?? 'sản phẩm') . '" vào giỏ.');
    }

    public function update(UpdateCartRequest $request)
    {
        $data = $request->validated();
        try {
            Cart::update($data['key'], (int) $data['qty']);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['cart' => $e->getMessage()]);
        }
        return back();
    }

    public function remove(RemoveFromCartRequest $request)
    {
        Cart::remove($request->validated()['key']);
        return back()->with('cart_flash', 'Đã xoá sản phẩm khỏi giỏ.');
    }

    public function clear()
    {
        Cart::clear();
        return back()->with('cart_flash', 'Đã xoá toàn bộ giỏ hàng.');
    }
}
