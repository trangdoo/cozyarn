<?php

namespace App\Services\Agent\Tools;

use App\Models\Notification;
use App\Services\Agent\AgentContext;

class ListMyNotificationsTool implements AgentTool
{
    use HasToolScopes;

    public function name(): string
    {
        return 'list_my_notifications';
    }

    public function description(): string
    {
        return 'Liệt kê thông báo của khách đang đăng nhập (chỉ user_id hiện tại).';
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
                'limit'        => ['type' => 'integer', 'default' => 5],
                'unread_only'  => ['type' => 'boolean', 'default' => false],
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
            return ['ok' => false, 'error' => 'Cần đăng nhập.'];
        }

        $limit = max(1, min(10, (int) ($args['limit'] ?? 5)));
        $unreadOnly = !empty($args['unread_only']);

        $q = Notification::where('user_id', $ctx->userId())->orderByDesc('created_at');
        if ($unreadOnly) {
            $q->where('is_read', false);
        }

        $rows = $q->limit($limit)->get();
        $unreadTotal = Notification::where('user_id', $ctx->userId())->where('is_read', false)->count();

        if ($rows->isEmpty()) {
            return [
                'ok'   => true,
                'data' => [
                    'items'        => [],
                    'unread_count' => $unreadTotal,
                    'message'      => $unreadOnly ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo.',
                    'url'          => '/thong-bao',
                ],
            ];
        }

        $items = [];
        foreach ($rows as $n) {
            $items[] = [
                'title'    => $n->title,
                'content'  => mb_substr(strip_tags((string) ($n->content ?? '')), 0, 120),
                'is_read'  => (bool) $n->is_read,
                'created'  => $n->created_at?->format('d/m/Y H:i') ?? '',
                'link'     => $n->link ?: '/thong-bao',
            ];
        }

        return [
            'ok'   => true,
            'data' => [
                'items'        => $items,
                'unread_count' => $unreadTotal,
                'url'          => '/thong-bao',
            ],
        ];
    }
}
