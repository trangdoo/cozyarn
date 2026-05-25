<?php

namespace App\Support;

use App\Models\BlogCategory;
use App\Models\BlogLike;
use App\Models\BlogPost;
use Illuminate\Support\Collection;

class BlogStore
{
    /** @return array<string, array{slug:string,name:string,color?:string}> */
    public static function categoriesMap(): array
    {
        $map = [];
        foreach (BlogCategory::orderBy('name')->get() as $cat) {
            $map[$cat->slug] = [
                'slug'  => $cat->slug,
                'name'  => $cat->name,
                'color' => $cat->color,
            ];
        }
        return $map;
    }

    /** @return Collection<int, BlogPost> */
    public static function queryPublished(?string $categorySlug = null): Collection
    {
        $q = BlogPost::where('status', '!=', 'deleted')
            ->where(function ($q) {
                $q->whereNull('publish_at')->orWhere('publish_at', '<=', now());
            });

        if ($categorySlug) {
            $q->where('category_slug', $categorySlug);
        }

        return $q->orderByDesc('publish_at')->orderByDesc('date')->get();
    }

    /** @return list<BlogPost> admin — mọi trạng thái trừ deleted */
    public static function queryAdmin(): Collection
    {
        return BlogPost::where('status', '!=', 'deleted')
            ->orderByDesc('publish_at')
            ->get();
    }

    public static function findBySlug(string $slug): ?BlogPost
    {
        return BlogPost::where('slug', $slug)->where('status', '!=', 'deleted')->first();
    }

    public static function postToArray(BlogPost $p): array
    {
        return [
            'slug'       => $p->slug,
            'title'      => $p->title,
            'excerpt'    => $p->excerpt,
            'cover'      => $p->cover ?? '/images/1.jpg',
            'category'   => $p->category_slug,
            'author'     => $p->author ?? 'CozyYarn',
            'date'       => ($p->date ?? $p->publish_at)?->format('Y-m-d') ?? now()->toDateString(),
            'read_time'  => (int) $p->read_time,
            'featured'   => (bool) $p->featured,
            'tags'       => $p->tags ?? [],
            'sections'   => $p->sections ?? [],
            'publish_at' => ($p->publish_at ?? $p->date)?->toDateTimeString(),
            'status'     => $p->status,
        ];
    }

    /** @return list<string> slugs user đã tim */
    public static function likedSlugsForUser(int $userId): array
    {
        return BlogLike::where('user_id', $userId)
            ->join('blog_posts', 'blog_posts.id', '=', 'blog_likes.blog_post_id')
            ->orderByDesc('blog_likes.created_at')
            ->pluck('blog_posts.slug')
            ->all();
    }

    public static function likeCount(string $slug): int
    {
        $post = BlogPost::where('slug', $slug)->first();
        if (!$post) {
            return 0;
        }
        $real = BlogLike::where('blog_post_id', $post->id)->count();
        $base = 18 + crc32("{$slug}|like") % 120;
        return $base + $real;
    }

    public static function toggleLike(int $userId, string $slug): bool
    {
        $post = self::findBySlug($slug);
        abort_unless($post, 404);

        $existing = BlogLike::where('user_id', $userId)->where('blog_post_id', $post->id)->first();
        if ($existing) {
            $existing->delete();
            return false;
        }

        BlogLike::create(['user_id' => $userId, 'blog_post_id' => $post->id]);
        return true;
    }
}
