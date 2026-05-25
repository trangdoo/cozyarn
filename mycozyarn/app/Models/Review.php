<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    protected $fillable = [
        'user_id',
        'order_id',
        'product_id',
        'item_key',
        'product_category',
        'product_slug',
        'product_name',
        'product_image',
        'variant',
        'size',
        'rating',
        'comment',
        'admin_reply',
    ];

    protected function casts(): array
    {
        return [
            'admin_reply' => 'array',
        ];
    }

    // Review thuộc về User
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Review thuộc về Product
    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}
