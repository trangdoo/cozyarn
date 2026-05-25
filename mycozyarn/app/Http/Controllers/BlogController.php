<?php

namespace App\Http\Controllers;

use App\Support\BlogStore;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;

class BlogController extends Controller
{
    public function index(Request $request)
    {
        $categorySlug = $request->query('category');
        $posts = BlogStore::queryPublished($categorySlug)
            ->map(fn ($p) => BlogStore::postToArray($p))
            ->values()
            ->all();

        $featured = collect($posts)->firstWhere('featured', true) ?? ($posts[0] ?? null);

        return view('user.blog.index', [
            'posts'          => $posts,
            'featured'       => $featured,
            'categories'     => BlogStore::categoriesMap(),
            'activeCategory' => $categorySlug,
            'myLikes'        => Auth::check() ? BlogStore::likedSlugsForUser((int) Auth::id()) : [],
        ]);
    }

    public function show(string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        abort_unless($post && $post->isPublished(), 404);

        $arr = BlogStore::postToArray($post);

        $related = BlogStore::queryPublished($post->category_slug)
            ->where('slug', '!=', $slug)
            ->take(3)
            ->map(fn ($p) => BlogStore::postToArray($p))
            ->values()
            ->all();

        if (count($related) < 3) {
            $extra = BlogStore::queryPublished()
                ->where('slug', '!=', $slug)
                ->whereNotIn('slug', array_column($related, 'slug'))
                ->take(3 - count($related))
                ->map(fn ($p) => BlogStore::postToArray($p))
                ->values()
                ->all();
            $related = [...$related, ...$extra];
        }

        $myLikes = Auth::check() ? BlogStore::likedSlugsForUser((int) Auth::id()) : [];

        return view('user.blog.show', [
            'post'       => $arr,
            'category'   => BlogStore::categoriesMap()[$post->category_slug] ?? null,
            'related'    => $related,
            'categories' => BlogStore::categoriesMap(),
            'myLikes'    => $myLikes,
            'likeCount'  => BlogStore::likeCount($slug),
            'isLiked'    => in_array($slug, $myLikes, true),
        ]);
    }

    public function toggleLike(string $slug)
    {
        $liked = BlogStore::toggleLike((int) Auth::id(), $slug);
        return back()->with('cart_flash', $liked ? 'Đã thả tim! ♡' : 'Đã bỏ tim bài viết.');
    }

    public function liked()
    {
        $myLikes = BlogStore::likedSlugsForUser((int) Auth::id());
        $posts   = [];
        foreach ($myLikes as $slug) {
            $post = BlogStore::findBySlug($slug);
            if ($post) {
                $posts[] = BlogStore::postToArray($post);
            }
        }

        return view('user.blog.liked', [
            'posts'      => $posts,
            'categories' => BlogStore::categoriesMap(),
            'myLikes'    => $myLikes,
        ]);
    }
}
