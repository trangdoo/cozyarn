<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;
use App\Support\BlogStore;

class SearchBlogTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'search_blog';
    }

    public function description(): string
    {
        return 'RAG tìm bài viết blog (mẹo đan len, hướng dẫn, xu hướng) — nội dung công khai.';
    }

    protected function scopes(): array
    {
        return ['guest', 'user', 'admin'];
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'query' => ['type' => 'string'],
                'limit' => ['type' => 'integer', 'default' => 3],
            ],
            'required'   => ['query'],
        ];
    }

    public function adminOnly(): bool
    {
        return false;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        $query = mb_strtolower(trim((string) ($args['query'] ?? '')));
        $limit = max(1, min(5, (int) ($args['limit'] ?? 3)));
        if ($query === '') {
            return ['ok' => false, 'error' => 'Thiếu từ khóa tìm blog.'];
        }

        $terms = preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $scored = [];

        foreach (BlogStore::queryPublished() as $post) {
            $sectionsText = '';
            foreach ($post->sections ?? [] as $sec) {
                $sectionsText .= ' ' . ($sec['title'] ?? '') . ' ' . strip_tags((string) ($sec['body'] ?? ''));
            }
            $blob = mb_strtolower(implode(' ', array_filter([
                $post->title,
                $post->excerpt,
                implode(' ', $post->tags ?? []),
                $sectionsText,
            ])));
            $score = 0;
            foreach ($terms as $t) {
                if (str_contains($blob, $t)) {
                    $score += mb_strlen($t) > 2 ? 2 : 1;
                }
            }
            if ($score > 0) {
                $scored[] = ['score' => $score, 'post' => $post];
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($scored, 0, $limit);

        if ($top === []) {
            return [
                'ok'   => true,
                'data' => ['items' => [], 'message' => 'Không tìm thấy bài blog phù hợp. Xem /blog.'],
            ];
        }

        $items = [];
        foreach ($top as $row) {
            $p = $row['post'];
            $items[] = [
                'title'   => $p->title,
                'excerpt' => mb_substr((string) ($p->excerpt ?? ''), 0, 200),
                'url'     => '/blog/' . $p->slug,
            ];
        }

        return ['ok' => true, 'data' => ['items' => $items, 'count' => count($items)]];
    }
}
