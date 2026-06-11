<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;
use App\Support\OrderStatus;
use App\Support\OrderStore;

class LookupOrderTool implements AgentTool
{
    use HasToolScopes;

    protected function scopes(): array
    {
        return ['user', 'admin'];
    }

    public function name(): string
    {
        return 'lookup_order';
    }

    public function description(): string
    {
        return 'Tra cứu trạng thái đơn hàng theo mã đơn.';
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'order_id' => ['type' => 'string'],
            ],
            'required'   => ['order_id'],
        ];
    }

    public function adminOnly(): bool
    {
        return false;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        $id = preg_replace('/\D/', '', (string) ($args['order_id'] ?? ''));
        if ($id === '') {
            return ['ok' => false, 'error' => 'Vui lòng cung cấp mã đơn hàng (vd: 12 hoặc #12).'];
        }

        if ($ctx->isAdmin()) {
            $order = OrderStore::find($id);
        } else {
            if (!$ctx->userId()) {
                return ['ok' => false, 'error' => 'Bạn cần đăng nhập để tra cứu đơn hàng của mình.'];
            }
            $order = OrderStore::findForUser($id, $ctx->userId());
        }

        if (!$order) {
            return ['ok' => false, 'error' => "Không tìm thấy đơn #{$id}." . ($ctx->isAdmin() ? '' : ' Kiểm tra lại mã đơn hoặc tài khoản.')];
        }

        $stage = OrderStatus::stageOf($order);

        return [
            'ok'   => true,
            'data' => [
                'id'           => $order['id'],
                'status'       => $stage,
                'status_label' => OrderStatus::label($stage),
                'total'        => (int) ($order['total'] ?? 0),
                'payment'      => strtoupper($order['payment'] ?? ''),
                'created_at'   => $order['created_at'] ?? '',
                'customer'     => $order['name'] ?? '',
                'items_count'  => count($order['items'] ?? []),
                'url'          => $ctx->isAdmin()
                    ? "/admin/don-hang/{$order['id']}"
                    : "/don-hang/{$order['id']}",
            ],
        ];
    }
}
