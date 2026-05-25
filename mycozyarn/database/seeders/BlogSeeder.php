<?php

namespace Database\Seeders;

use App\Models\BlogCategory;
use App\Models\BlogPost;
use Illuminate\Database\Seeder;

class BlogSeeder extends Seeder
{
    public function run(): void
    {
        $blog = require resource_path('blog.php');

        foreach ($blog['categories'] ?? [] as $slug => $cat) {
            BlogCategory::updateOrCreate(
                ['slug' => $slug],
                ['name' => $cat['name'], 'color' => $cat['color'] ?? null],
            );
        }

        $count = 0;
        foreach ($blog['posts'] ?? [] as $p) {
            $publishAt = ($p['publish_at'] ?? ($p['date'] ?? now()->toDateString()) . ' 00:00:00');

            BlogPost::updateOrCreate(
                ['slug' => $p['slug']],
                [
                    'title'         => $p['title'],
                    'excerpt'       => $p['excerpt'],
                    'cover'         => $p['cover'] ?? '/images/1.jpg',
                    'category_slug' => $p['category'],
                    'author'        => $p['author'] ?? 'CozyYarn',
                    'date'          => $p['date'] ?? now()->toDateString(),
                    'read_time'     => (int) ($p['read_time'] ?? 5),
                    'featured'      => (bool) ($p['featured'] ?? false),
                    'tags'          => $p['tags'] ?? [],
                    'sections'      => $p['sections'] ?? [],
                    'publish_at'    => $publishAt,
                    'status'        => $publishAt > now()->toDateTimeString() ? 'scheduled' : 'published',
                ],
            );
            $count++;
        }

        $this->command?->info("Seeded {$count} blog posts.");
    }
}
