<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = [
        'code',
        'type',
        'value',
        'min_order',
        'max_uses',
        'used_count',
        'active',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'value'      => 'integer',
            'min_order'  => 'integer',
            'max_uses'   => 'integer',
            'used_count' => 'integer',
            'active'     => 'boolean',
            'expires_at' => 'datetime',
        ];
    }
}
