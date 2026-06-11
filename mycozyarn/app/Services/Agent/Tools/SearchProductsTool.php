<?php

namespace App\Services\Agent\Tools;

use App\Models\Product;
use App\Services\Agent\AgentContext;
use App\Support\ShopCatalog;

class SearchProductsTool implements AgentTool
{
    use HasToolScopes;

    protected function scopes(): array
    {
        return ['guest', 'user', 'admin'];
    }

    public function name(): string
    {
        return 'search_products';
    }

    public function description(): string
    {
        return 'Tìm sản phẩm len theo từ khóa hoặc nhu cầu khách hàng.';
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'query' => ['type' => 'string'],
                'limit' => ['type' => 'integer'],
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
        $limit = max(1, min(10, (int) ($args['limit'] ?? 5)));

        if ($query === '') {
            return ['ok' => false, 'error' => 'Thiếu từ khóa tìm kiếm.'];
        }

        $terms = preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        $products = Product::with('category')
            ->where('status', 'active')
            ->orderByDesc('updated_at')
            ->get();

        $scored = [];
        foreach ($products as $p) {
            $hay = mb_strtolower(implode(' ', array_filter([
                $p->name,
                $p->short_desc,
                $p->description,
                $p->tag,
                $p->category?->name,
                $p->category?->slug,
            ])));
            $score = 0;
            foreach ($terms as $t) {
                if (str_contains($hay, $t)) {
                    $score += mb_strlen($t) > 3 ? 3 : 1;
                }
            }
            if ($score > 0) {
                $scored[] = ['score' => $score, 'product' => $p];
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($scored, 0, $limit);

        if ($top === []) {
            return ['ok' => true, 'data' => ['items' => [], 'message' => 'Không tìm thấy sản phẩm phù hợp.']];
        }

        $items = [];
        foreach ($top as $row) {
            $arr = ShopCatalog::productToArray($row['product']);
            $cat = $row['product']->category?->slug ?? '';
            $items[] = [
                'name'     => $arr['name'],
                'slug'     => $arr['slug'],
                'category' => $cat,
                'price'    => $arr['price'],
                'stock'    => $arr['quantity'],
                'unit'     => $arr['unit'] ?? 'cuộn',
                'short'    => $arr['shortDesc'],
                'url'      => $cat ? "/shop/{$cat}/{$arr['slug']}" : '/shop',
            ];
        }

        return ['ok' => true, 'data' => ['items' => $items, 'count' => count($items)]];
    }
}
