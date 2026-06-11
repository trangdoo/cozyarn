<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;

class SearchFaqTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'search_faq';
    }

    public function description(): string
    {
        return 'RAG câu hỏi thường gặp (FAQ): len, ship, thanh toán, đổi trả — không truy cập DB đơn hàng.';
    }

    protected function scopes(): array
    {
        return ['guest', 'user'];
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'query' => ['type' => 'string'],
            ],
            'required'   => ['query'],
        ];
    }

    public function adminOnly(): bool
    {
        return false;
    }

    public function allowedFor(AgentContext $ctx): bool
    {
        return !$ctx->isAdmin() && in_array($ctx->role, ['guest', 'user'], true);
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        $query = mb_strtolower(trim((string) ($args['query'] ?? '')));
        if ($query === '') {
            return ['ok' => false, 'error' => 'Thiếu từ khóa FAQ.'];
        }

        $faqs = require resource_path('faq.php');
        $terms = preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $hits = [];

        foreach ($faqs as $item) {
            $blob = mb_strtolower(implode(' ', [
                $item['question'] ?? '',
                $item['answer'] ?? '',
                implode(' ', $item['tags'] ?? []),
            ]));
            $score = 0;
            foreach ($terms as $t) {
                if (str_contains($blob, $t)) {
                    $score += mb_strlen($t) > 2 ? 2 : 1;
                }
            }
            if ($score > 0) {
                $hits[] = ['score' => $score, 'item' => $item];
            }
        }

        usort($hits, fn ($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($hits, 0, 3);

        if ($top === []) {
            return [
                'ok'   => true,
                'data' => ['items' => [], 'message' => 'Chưa có FAQ khớp — thử hỏi cụ thể hơn hoặc xem chính sách.'],
            ];
        }

        $items = [];
        foreach ($top as $row) {
            $f = $row['item'];
            $items[] = [
                'question' => $f['question'],
                'answer'   => $f['answer'],
            ];
        }

        return ['ok' => true, 'data' => ['items' => $items, 'count' => count($items)]];
    }
}
