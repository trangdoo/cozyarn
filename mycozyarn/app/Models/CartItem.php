<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CartItem extends Model
{
    protected $fillable = [
        'cart_id',
        'product_id',
        'variant',
        'size',
        'quantity',
        'unit_price',
        'selected',
    ];

    protected function casts(): array
    {
        return [
            'quantity'   => 'integer',
            'unit_price' => 'decimal:2',
            'selected'   => 'boolean',
        ];
    }

    // CartItem thuộc về Cart
    public function cart()
    {
        return $this->belongsTo(Cart::class);
    }

    // CartItem thuộc về Product
    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}
