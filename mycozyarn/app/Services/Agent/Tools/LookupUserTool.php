<?php

namespace App\Services\Agent\Tools;

use App\Models\User;
use App\Services\Agent\AgentContext;
use App\Support\OrderStore;

class LookupUserTool implements AgentTool
{
    use HasToolScopes;

    protected function scopes(): array
    {
        return ['admin'];
    }

    public function name(): string
    {
        return 'lookup_user';
    }

    public function description(): string
    {
        return 'Admin tra cứu thông tin khách hàng.';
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
        return true;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        if (!$ctx->isAdmin()) {
            return ['ok' => false, 'error' => 'Chỉ admin mới tra cứu được thông tin khách hàng.'];
        }

        $q = trim((string) ($args['query'] ?? ''));
        if ($q === '') {
            return ['ok' => false, 'error' => 'Nhập email, tên hoặc SĐT khách hàng.'];
        }

        $users = User::query()
            ->where(function ($b) use ($q) {
                $b->where('email', 'like', "%{$q}%")
                    ->orWhere('name', 'like', "%{$q}%")
                    ->orWhere('phone', 'like', "%{$q}%");
            })
            ->where('role', '!=', 'admin')
            ->limit(5)
            ->get();

        if ($users->isEmpty()) {
            return ['ok' => true, 'data' => ['users' => [], 'message' => 'Không tìm thấy khách hàng.']];
        }

        $out = [];
        foreach ($users as $u) {
            $orders = OrderStore::forUser($u->id);
            $out[] = [
                'id'          => $u->id,
                'name'        => $u->name,
                'email'       => $u->email,
                'phone'       => $u->phone ?? '',
                'status'      => $u->status ?? 'active',
                'orders_count'=> count($orders),
                'registered'  => $u->created_at?->format('d/m/Y'),
                'admin_url'   => "/admin/tai-khoan/{$u->id}",
            ];
        }

        return ['ok' => true, 'data' => ['users' => $out]];
    }
}
