<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;
use App\Support\OrderStatus;
use App\Support\OrderStore;

class ListMyOrdersTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'list_my_orders';
    }

    public function description(): string
    {
        return 'Liệt kê đơn hàng của khách đang đăng nhập (chỉ dữ liệu thuộc tài khoản họ).';
    }

    protected function scopes(): array
    {
        return ['user'];
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'limit' => ['type' => 'integer', 'description' => 'Số đơn tối đa', 'default' => 5],
            ],
        ];
    }

    public function adminOnly(): bool
    {
        return false;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        if (!$ctx->userId()) {
            return ['ok' => false, 'error' => 'Cần đăng nhập để xem đơn hàng của bạn.'];
        }

        $limit = max(1, min(10, (int) ($args['limit'] ?? 5)));
        $orders = array_slice(OrderStore::forUser($ctx->userId()), 0, $limit);

        if ($orders === []) {
            return ['ok' => true, 'data' => ['items' => [], 'message' => 'Bạn chưa có đơn hàng nào.']];
        }

        $items = [];
        foreach ($orders as $o) {
            $stage = OrderStatus::stageOf($o);
            $items[] = [
                'id'           => $o['id'],
                'status_label' => OrderStatus::label($stage),
                'total'        => (int) ($o['total'] ?? 0),
                'created_at'   => $o['created_at'] ?? '',
                'url'          => "/don-hang/{$o['id']}",
            ];
        }

        return ['ok' => true, 'data' => ['items' => $items, 'count' => count($items)]];
    }
}
