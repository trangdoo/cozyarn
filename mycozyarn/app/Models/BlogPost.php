<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BlogPost extends Model
{
    protected $fillable = [
        'slug', 'title', 'excerpt', 'cover', 'category_slug',
        'author', 'date', 'read_time', 'featured', 'tags', 'sections',
        'publish_at', 'status',
    ];

    protected function casts(): array
    {
        return [
            'date'       => 'date',
            'featured'   => 'boolean',
            'tags'       => 'array',
            'sections'   => 'array',
            'publish_at' => 'datetime',
            'read_time'  => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(BlogCategory::class, 'category_slug', 'slug');
    }

    public function likes(): HasMany
    {
        return $this->hasMany(BlogLike::class);
    }

    public function isPublished(): bool
    {
        if ($this->status === 'deleted') {
            return false;
        }
        $at = $this->publish_at ?? $this->date;
        return $at && now()->gte($at);
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
