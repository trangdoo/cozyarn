<?php

namespace App\Services\Agent;

class AgentResponseFormatter
{
    public static function fromTool(string $toolName, array $result): string
    {
        if (!($result['ok'] ?? false)) {
            return '⚠ ' . ($result['error'] ?? 'Không thực hiện được.');
        }

        $data = $result['data'] ?? [];

        return match ($toolName) {
            'search_products'      => self::formatProducts($data),
            'search_policies'      => self::formatPolicies($data),
            'search_faq'           => self::formatFaq($data),
            'search_blog'          => self::formatBlog($data),
            'lookup_order'         => self::formatOrder($data),
            'list_my_orders'       => self::formatMyOrders($data),
            'lookup_my_profile'    => self::formatMyProfile($data),
            'list_my_notifications'=> self::formatMyNotifications($data),
            'lookup_user'          => self::formatUsers($data),
            'create_product'  => self::formatCreatedProduct($data),
            'delete_product'  => self::formatDeletedProduct($data),
            default           => json_encode($data, JSON_UNESCAPED_UNICODE),
        };
    }

    private static function formatPolicies(array $data): string
    {
        $items = $data['items'] ?? [];
        if ($items === []) {
            return $data['message'] ?? 'Không tìm thấy chính sách phù hợp.';
        }
        $lines = ["**Chính sách liên quan:**\n"];
        foreach ($items as $p) {
            $lines[] = "• **{$p['title']}** — {$p['excerpt']}…";
            $lines[] = "  → {$p['url']}";
        }
        return implode("\n", $lines);
    }

    private static function formatMyOrders(array $data): string
    {
        $items = $data['items'] ?? [];
        if ($items === []) {
            return $data['message'] ?? 'Chưa có đơn hàng.';
        }
        $lines = ['**Đơn hàng của bạn:**'];
        foreach ($items as $o) {
            $total = number_format((int) ($o['total'] ?? 0), 0, ',', '.');
            $lines[] = "• **#{$o['id']}** — {$o['status_label']} · {$total} ₫ · {$o['created_at']}";
            $lines[] = "  → {$o['url']}";
        }
        return implode("\n", $lines);
    }

    private static function formatFaq(array $data): string
    {
        $items = $data['items'] ?? [];
        if ($items === []) {
            return $data['message'] ?? 'Không có FAQ khớp.';
        }
        $lines = ["**Câu hỏi thường gặp:**\n"];
        foreach ($items as $f) {
            $lines[] = "• **{$f['question']}**";
            $lines[] = "  {$f['answer']}";
        }
        return implode("\n", $lines);
    }

    private static function formatBlog(array $data): string
    {
        $items = $data['items'] ?? [];
        if ($items === []) {
            return ($data['message'] ?? 'Không tìm thấy bài blog.') . ' Xem /blog.';
        }
        $lines = ["**Bài viết gợi ý:**\n"];
        foreach ($items as $b) {
            $lines[] = "• **{$b['title']}** — {$b['excerpt']}…";
            $lines[] = "  → {$b['url']}";
        }
        return implode("\n", $lines);
    }

    private static function formatMyProfile(array $data): string
    {
        return implode("\n", [
            '**Thông tin tài khoản của bạn:**',
            "• Tên: **{$data['name']}**",
            "• Email: {$data['email']}",
            "• SĐT: {$data['phone']}",
            "• Địa chỉ: {$data['address']}",
            "• Tham gia: {$data['registered']}",
            "• Số đơn hàng: **{$data['orders_count']}**",
            "→ Cập nhật: {$data['profile_url']}",
        ]);
    }

    private static function formatMyNotifications(array $data): string
    {
        $items = $data['items'] ?? [];
        $unread = (int) ($data['unread_count'] ?? 0);
        if ($items === []) {
            return ($data['message'] ?? 'Không có thông báo.') . " ({$unread} chưa đọc) → {$data['url']}";
        }
        $lines = ["**Thông báo** ({$unread} chưa đọc):\n"];
        foreach ($items as $n) {
            $badge = $n['is_read'] ? '' : ' 🔵';
            $lines[] = "•{$badge} **{$n['title']}** — {$n['content']}… ({$n['created']})";
            if (!empty($n['link'])) {
                $lines[] = "  → {$n['link']}";
            }
        }
        $lines[] = "\nXem tất cả: {$data['url']}";
        return implode("\n", $lines);
    }

    private static function formatProducts(array $data): string
    {
        $items = $data['items'] ?? [];
        if ($items === []) {
            return ($data['message'] ?? 'Không tìm thấy sản phẩm phù hợp.') . ' Bạn có thể xem thêm tại /shop.';
        }

        $lines = ["Mình tìm thấy **" . count($items) . " sản phẩm** gợi ý cho bạn:\n"];
        foreach ($items as $i => $p) {
            $n = $i + 1;
            $price = number_format((int) ($p['price'] ?? 0), 0, ',', '.');
            $lines[] = "{$n}. **{$p['name']}** — {$price} ₫ · còn {$p['stock']} " . ($p['unit'] ?? 'sp');
            if (!empty($p['short'])) {
                $lines[] = "   _{$p['short']}_";
            }
            $lines[] = "   → {$p['url']}";
        }
        $lines[] = "\nBạn muốn mình tư vấn thêm về chất liệu, màu hay dự án cụ thể không?";
        return implode("\n", $lines);
    }

    private static function formatOrder(array $data): string
    {
        $total = number_format((int) ($data['total'] ?? 0), 0, ',', '.');
        $lines = [
            "**Đơn #{$data['id']}**",
            "Trạng thái: **{$data['status_label']}**",
            "Tổng: {$total} ₫ · Thanh toán: {$data['payment']}",
            "Đặt lúc: {$data['created_at']} · {$data['items_count']} sản phẩm",
        ];
        if (!empty($data['customer'])) {
            $lines[] = "Khách: {$data['customer']}";
        }
        $lines[] = "Chi tiết: {$data['url']}";
        return implode("\n", $lines);
    }

    private static function formatUsers(array $data): string
    {
        $users = $data['users'] ?? [];
        if ($users === []) {
            return $data['message'] ?? 'Không tìm thấy khách hàng.';
        }
        $lines = ['**Kết quả tra cứu khách:**'];
        foreach ($users as $u) {
            $lines[] = "• **{$u['name']}** ({$u['email']})";
            $lines[] = "  SĐT: " . ($u['phone'] ?: '—') . " · {$u['orders_count']} đơn · đăng ký {$u['registered']}";
            $lines[] = "  → {$u['admin_url']}";
        }
        return implode("\n", $lines);
    }

    private static function formatCreatedProduct(array $data): string
    {
        $price = number_format((int) ($data['price'] ?? 0), 0, ',', '.');
        return "✓ Đã thêm sản phẩm **{$data['name']}** (slug: `{$data['slug']}`, {$price} ₫).\nXem: {$data['url']}";
    }

    private static function formatDeletedProduct(array $data): string
    {
        return "✓ Đã xóa sản phẩm **{$data['name']}** (slug: `{$data['slug']}`).";
    }
}
