<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;

class SearchPoliciesTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'search_policies';
    }

    public function description(): string
    {
        return 'Tra cứu chính sách shop (mua hàng, đổi trả, vận chuyển…) — RAG tĩnh, không truy cập database đơn hàng.';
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
                'query' => ['type' => 'string', 'description' => 'Chủ đề: mua hàng, đổi trả, ship, thanh toán…'],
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
            return ['ok' => false, 'error' => 'Thiếu từ khóa tra cứu chính sách.'];
        }

        $policies = require resource_path('policies.php');
        $terms = preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $hits = [];

        foreach ($policies as $key => $policy) {
            $textParts = [$policy['title'] ?? '', $policy['intro'] ?? '', $key];
            foreach ($policy['sections'] ?? [] as $section) {
                $textParts[] = $section['title'] ?? '';
                $textParts[] = strip_tags((string) ($section['body'] ?? ''));
            }
            $blob = mb_strtolower(implode(' ', $textParts));
            $score = 0;
            foreach ($terms as $t) {
                if (str_contains($blob, $t)) {
                    $score += mb_strlen($t) > 2 ? 2 : 1;
                }
            }
            if ($score > 0) {
                $hits[] = ['score' => $score, 'policy' => $policy, 'slug' => $key];
            }
        }

        usort($hits, fn ($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($hits, 0, 2);

        if ($top === []) {
            return [
                'ok'   => true,
                'data' => [
                    'message' => 'Không tìm thấy chính sách khớp. Xem /chinh-sach/mua-hang hoặc /chinh-sach/doi-tra.',
                    'items'   => [],
                ],
            ];
        }

        $items = [];
        foreach ($top as $row) {
            $p = $row['policy'];
            $items[] = [
                'title'   => $p['title'] ?? '',
                'slug'    => $row['slug'],
                'excerpt' => mb_substr(strip_tags((string) ($p['intro'] ?? '')), 0, 280),
                'url'     => '/chinh-sach/' . $row['slug'],
            ];
        }

        return ['ok' => true, 'data' => ['items' => $items, 'count' => count($items)]];
    }
}
