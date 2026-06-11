<?php

namespace App\Services\Agent;

use App\Services\Agent\Tools\ToolRegistry;

/**
 * Router keyword khi AGENT_DRIVER=rules (không cần LLM).
 */
class RuleEngine
{
    public function __construct(private readonly ToolRegistry $registry) {}

    /** @return array{tool: string, args: array}|null */
    public function detectTool(string $message, AgentContext $ctx): ?array
    {
        $m = mb_strtolower(trim($message));

        if (preg_match('/(?:đơn|don|order|#)\s*#?\s*(\d{1,10})/ui', $message, $om)) {
            if ($ctx->isGuest()) {
                return null;
            }
            return ['tool' => 'lookup_order', 'args' => ['order_id' => $om[1]]];
        }

        if ($ctx->isAuthenticated() && preg_match('/(?:đơn của tôi|don cua toi|my orders|các đơn)/ui', $m)) {
            return ['tool' => 'list_my_orders', 'args' => ['limit' => 5]];
        }

        if (!$ctx->isAdmin() && preg_match('/(?:chính sách|chinh sach|đổi trả|doi tra|ship|vận chuyển|thanh toán|policy)/ui', $m)) {
            return ['tool' => 'search_policies', 'args' => ['query' => trim($message)]];
        }

        if (!$ctx->isAdmin() && preg_match('/(?:faq|câu hỏi|hoi thuong gap|thường gặp|giao hàng bao lâu|ship bao lâu)/ui', $m)) {
            return ['tool' => 'search_faq', 'args' => ['query' => trim($message)]];
        }

        if (preg_match('/(?:blog|bài viết|bai viet|mẹo đan|meo dan|hướng dẫn đan)/ui', $m)) {
            return ['tool' => 'search_blog', 'args' => ['query' => trim($message), 'limit' => 3]];
        }

        if ($ctx->isAuthenticated() && preg_match('/(?:thông tin tài khoản|tai khoan cua toi|profile|email của tôi|sđt của tôi)/ui', $m)) {
            return ['tool' => 'lookup_my_profile', 'args' => []];
        }

        if ($ctx->isAuthenticated() && preg_match('/(?:thông báo|thong bao|notification|chưa đọc)/ui', $m)) {
            $unread = (bool) preg_match('/(?:chưa đọc|chua doc|unread|mới)/ui', $m);
            return ['tool' => 'list_my_notifications', 'args' => ['limit' => 5, 'unread_only' => $unread]];
        }

        if ($ctx->isAdmin() && preg_match('/(?:x[oó]a|xoá|delete)\s+(?:sản phẩm|san pham|sp)[:\s]+([a-z0-9\-]+)/ui', $m, $dm)) {
            return ['tool' => 'delete_product', 'args' => ['slug' => $dm[1]]];
        }

        if ($ctx->isAdmin() && preg_match('/(?:thêm|them|tao|tạo)\s+(?:sản phẩm|san pham|sp)/ui', $m)) {
            $args = $this->parseProductCreate($message);
            if ($args !== null) {
                return ['tool' => 'create_product', 'args' => $args];
            }
            return null; // AgentService sẽ hỏi thiếu field
        }

        if ($ctx->isAdmin() && preg_match('/(?:user|khách|khach|email|tài khoản|tai khoan|tra cứu|tra cuu)/ui', $m)) {
            $q = $this->extractQueryAfterKeywords($message, ['email', 'user', 'khách', 'khach', 'sđt', 'sdt', 'tài khoản', 'tai khoan']);
            if ($q !== '') {
                return ['tool' => 'lookup_user', 'args' => ['query' => $q]];
            }
            if (preg_match('/[\w.\-+]+@[\w.\-]+\.\w+/', $message, $em)) {
                return ['tool' => 'lookup_user', 'args' => ['query' => $em[0]]];
            }
        }

        if (preg_match('/(?:tư vấn|tu van|tìm|tim|sản phẩm|san pham|len|yarn|shop|mua|giá)/ui', $m) || mb_strlen($m) >= 3) {
            $q = preg_replace('/^(?:tư vấn|tu van|tìm|tim|cho mình|giúp mình|hỏi)\s+/ui', '', trim($message)) ?: $message;
            return ['tool' => 'search_products', 'args' => ['query' => $q, 'limit' => 5]];
        }

        return null;
    }

    /** @return array<string, mixed>|null */
    private function parseProductCreate(string $message): ?array
    {
        $args = [];
        if (preg_match('/tên[:\s]+([^,|]+)/ui', $message, $m)) {
            $args['name'] = trim($m[1]);
        }
        if (preg_match('/(?:danh mục|danh muc|category)[:\s]+([a-z0-9\-]+)/ui', $message, $m)) {
            $args['category_slug'] = trim($m[1]);
        }
        if (preg_match('/giá[:\s]+(\d[\d.,]*)/ui', $message, $m)) {
            $args['price'] = (int) preg_replace('/\D/', '', $m[1]);
        }
        if (preg_match('/(?:tồn|ton|số lượng|so luong|quantity)[:\s]+(\d+)/ui', $message, $m)) {
            $args['quantity'] = (int) $m[1];
        }
        if (preg_match('/(?:mô tả|mo ta|short)[:\s]+([^|]+)/ui', $message, $m)) {
            $args['shortDesc'] = trim($m[1]);
        }

        if (empty($args['name']) || empty($args['category_slug']) || !isset($args['price'], $args['quantity'])) {
            return null;
        }
        $args['shortDesc'] ??= mb_substr($args['name'], 0, 120);
        return $args;
    }

    private function extractQueryAfterKeywords(string $message, array $keywords): string
    {
        foreach ($keywords as $kw) {
            if (preg_match('/' . preg_quote($kw, '/') . '[:\s]+(.+)/ui', $message, $m)) {
                return trim($m[1]);
            }
        }
        return '';
    }

    public function helpMessage(AgentContext $ctx): string
    {
        if ($ctx->isAdmin()) {
            return implode("\n", [
                'Xin chào admin! Mình có thể:',
                '• **Tư vấn / tìm sản phẩm** · **Blog**',
                '• **Tra đơn hàng** — vd: "đơn #12"',
                '• **Tra khách hàng** — vd: "user email user@cozyarn.vn"',
                '• **Thêm/xóa SP** (cần xác nhận confirmed)',
            ]);
        }

        $lines = [
            'Xin chào! Mình là trợ lý CozyYarn.',
            '• Sản phẩm: "tư vấn len cotton"',
            '• FAQ / chính sách: "giao hàng bao lâu", "đổi trả"',
            '• Blog: "mẹo đan len cho người mới"',
        ];
        if ($ctx->userId()) {
            $lines[] = '• Tài khoản: "thông tin tài khoản", "thông báo chưa đọc"';
            $lines[] = '• Đơn hàng: "đơn của tôi", "đơn #123"';
        } else {
            $lines[] = '• **Đăng nhập** (/login) để xem đơn & thông báo.';
        }
        return implode("\n", $lines);
    }

    public function missingProductFieldsHint(): string
    {
        return "Để thêm sản phẩm, admin vui lòng cung cấp:\n"
            . "• **Tên** (tên: ...)\n"
            . "• **Danh mục slug** (danh mục: len-soi)\n"
            . "• **Giá** VNĐ (giá: 89000)\n"
            . "• **Tồn kho** (tồn: 50)\n"
            . "Tuỳ chọn: mô tả ngắn, đơn vị (cuộn), tag.";
    }
}
