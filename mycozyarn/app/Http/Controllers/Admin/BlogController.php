<?php

namespace App\Http\Controllers\Admin;

use App\Models\BlogPost;
use App\Support\BlogStore;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Routing\Controller;
use Illuminate\Support\Str;

class BlogController extends Controller
{
    private const PAGE_SIZE = 12;

    public function index(Request $request)
    {
        $posts = BlogStore::queryAdmin()
            ->map(fn ($p) => BlogStore::postToArray($p))
            ->all();

        $q        = trim((string) $request->query('q', ''));
        $category = $request->query('category', 'all');
        $tag      = trim((string) $request->query('tag', ''));
        $status   = $request->query('status', 'all');
        $now      = now()->toDateTimeString();

        $filtered = array_filter($posts, function ($p) use ($q, $category, $tag, $status, $now) {
            if ($q !== '') {
                $hay = mb_strtolower(($p['title'] ?? '') . ' ' . ($p['excerpt'] ?? ''));
                foreach ($p['sections'] ?? [] as $s) {
                    $hay .= ' ' . mb_strtolower(strip_tags(($s['heading'] ?? '') . ' ' . ($s['body'] ?? '')));
                }
                if (!str_contains($hay, mb_strtolower($q))) {
                    return false;
                }
            }
            if ($category !== 'all' && ($p['category'] ?? '') !== $category) {
                return false;
            }
            if ($tag !== '' && !in_array($tag, $p['tags'] ?? [], true)) {
                return false;
            }
            if ($status === 'scheduled' && ($p['publish_at'] ?? '') <= $now) {
                return false;
            }
            if ($status === 'published' && ($p['publish_at'] ?? '') > $now) {
                return false;
            }
            return true;
        });

        $page  = max(1, (int) $request->query('page', 1));
        $items = array_slice($filtered, ($page - 1) * self::PAGE_SIZE, self::PAGE_SIZE);

        $paginator = new LengthAwarePaginator(
            $items,
            count($filtered),
            self::PAGE_SIZE,
            $page,
            ['path' => $request->url(), 'query' => $request->query()],
        );

        $allTags = [];
        foreach ($posts as $p) {
            foreach ($p['tags'] ?? [] as $t) {
                $allTags[$t] = ($allTags[$t] ?? 0) + 1;
            }
        }
        arsort($allTags);

        return view('admin.blog.index', [
            'posts'      => $paginator,
            'categories' => BlogStore::categoriesMap(),
            'tags'       => array_slice($allTags, 0, 20, true),
            'filter'     => compact('q', 'category', 'tag', 'status'),
            'stats'      => [
                'total'     => count($posts),
                'published' => count(array_filter($posts, fn ($p) => ($p['publish_at'] ?? '') <= $now)),
                'scheduled' => count(array_filter($posts, fn ($p) => ($p['publish_at'] ?? '') > $now)),
            ],
        ]);
    }

    public function show(string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        abort_unless($post, 404);

        $arr = BlogStore::postToArray($post);

        return view('admin.blog.show', [
            'post'        => $arr,
            'category'    => BlogStore::categoriesMap()[$post->category_slug] ?? null,
            'isScheduled' => ($arr['publish_at'] ?? '') > now()->toDateTimeString(),
        ]);
    }

    public function create()
    {
        return view('admin.blog.form', [
            'post'       => null,
            'categories' => BlogStore::categoriesMap(),
        ]);
    }

    public function edit(string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        abort_unless($post, 404);

        return view('admin.blog.form', [
            'post'       => BlogStore::postToArray($post),
            'categories' => BlogStore::categoriesMap(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validateData($request);
        $slug = Str::slug($data['title']) . '-' . substr((string) Str::uuid(), 0, 6);
        $publishAt = $data['publish_at'] ?? now()->toDateTimeString();

        BlogPost::create([
            'slug'          => $slug,
            'title'         => $data['title'],
            'excerpt'       => $data['excerpt'],
            'cover'         => $data['cover'] ?? '/images/1.jpg',
            'category_slug' => $data['category'],
            'author'        => $data['author'] ?? auth()->user()->name ?? 'Admin',
            'date'          => $data['date'] ?? now()->toDateString(),
            'read_time'     => (int) $data['read_time'],
            'featured'      => (bool) ($data['featured'] ?? false),
            'tags'          => $this->parseTags($data['tags_raw'] ?? ''),
            'sections'      => [['heading' => '', 'body' => $data['body'] ?? "<p>{$data['excerpt']}</p>"]],
            'publish_at'    => $publishAt,
            'status'        => $publishAt > now()->toDateTimeString() ? 'scheduled' : 'published',
        ]);

        $msg = $publishAt > now()->toDateTimeString() ? 'Đã lên lịch đăng bài.' : 'Đã đăng bài viết.';
        return redirect()->route('admin.blog.index')->with('cart_flash', $msg);
    }

    public function update(Request $request, string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        abort_unless($post, 404);

        $data = $this->validateData($request);
        $publishAt = $data['publish_at'] ?? $post->publish_at;

        $post->update([
            'title'         => $data['title'],
            'excerpt'       => $data['excerpt'],
            'cover'         => $data['cover'] ?? $post->cover,
            'category_slug' => $data['category'],
            'author'        => $data['author'] ?? $post->author,
            'date'          => $data['date'] ?? $post->date,
            'read_time'     => (int) $data['read_time'],
            'featured'      => (bool) ($data['featured'] ?? false),
            'tags'          => $this->parseTags($data['tags_raw'] ?? ''),
            'sections'      => isset($data['body'])
                ? [['heading' => '', 'body' => $data['body']]]
                : $post->sections,
            'publish_at'    => $publishAt,
            'status'        => $publishAt > now()->toDateTimeString() ? 'scheduled' : 'published',
        ]);

        return redirect()->route('admin.blog.index')->with('cart_flash', 'Đã cập nhật bài viết.');
    }

    public function destroy(string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        if ($post) {
            $post->update(['status' => 'deleted']);
        }
        return back()->with('cart_flash', 'Đã xoá bài viết.');
    }

    public function bulkDelete(Request $request)
    {
        $data = $request->validate([
            'slugs'   => 'required|array|min:1',
            'slugs.*' => 'string',
        ]);
        $n = BlogPost::whereIn('slug', $data['slugs'])->update(['status' => 'deleted']);
        return back()->with('cart_flash', "Đã xoá {$n} bài viết.");
    }

    public function toggleFeatured(string $slug)
    {
        $post = BlogStore::findBySlug($slug);
        abort_unless($post, 404);

        $post->featured = !$post->featured;
        $post->save();

        $msg = $post->featured ? 'Đã đặt nổi bật.' : 'Đã bỏ nổi bật.';
        return back()->with('cart_flash', $msg);
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'title'      => 'required|string|max:200',
            'excerpt'    => 'required|string|max:500',
            'body'       => 'nullable|string',
            'category'   => 'required|string|max:80',
            'cover'      => 'nullable|string|max:300',
            'author'     => 'nullable|string|max:100',
            'read_time'  => 'required|integer|min:1|max:60',
            'date'       => 'nullable|date',
            'publish_at' => 'nullable|date',
            'featured'   => 'nullable|boolean',
            'tags_raw'   => 'nullable|string|max:300',
        ]);
    }

    private function parseTags(string $raw): array
    {
        return array_values(array_filter(array_map('trim', explode(',', $raw))));
    }
}
