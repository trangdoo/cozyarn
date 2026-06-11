<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;
use App\Support\OrderStore;

class LookupMyProfileTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'lookup_my_profile';
    }

    public function description(): string
    {
        return 'Xem thông tin tài khoản đang đăng nhập (tên, email, SĐT, địa chỉ, số đơn) — chỉ data của user hiện tại.';
    }

    protected function scopes(): array
    {
        return ['user'];
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [],
        ];
    }

    public function adminOnly(): bool
    {
        return false;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        $user = $ctx->user;
        if (!$user) {
            return ['ok' => false, 'error' => 'Cần đăng nhập.'];
        }

        $orders = OrderStore::forUser($user->id);

        return [
            'ok'   => true,
            'data' => [
                'name'         => $user->name,
                'email'        => $user->email,
                'phone'        => $user->phone ?: '—',
                'address'      => $user->address ?: '—',
                'registered'   => $user->created_at?->format('d/m/Y') ?? '—',
                'orders_count' => count($orders),
                'profile_url'  => '/tai-khoan',
            ],
        ];
    }
}
