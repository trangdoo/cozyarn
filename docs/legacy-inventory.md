# CozyYarn V3 — Legacy Inventory & Scope Freeze (Phase 0 / G0)

> **Ngày kiểm kê:** 2026-12-08  
> **Nguồn đối chiếu:** Nhánh `phptech` (commit `bd2b9fc`, thư mục `mycozyarn/`)  
> **Kế hoạch chuẩn:** [CozyYarn_v3_Plan_C.md](./CozyYarn_v3_Plan_C.md)  
> **Trạng thái:** Đã xác minh trực tiếp trên mã nguồn legacy (routes, migrations, services, plugins, agent manifest).

---

## 1. Kiểm kê Database thực tế (25 bảng MySQL)

Qua đối chiếu toàn bộ file trong `mycozyarn/database/migrations/`:
- `2026_05_25_000000_cozyarn_schema.php`
- `2026_05_25_010000_blog_tables.php`
- `2026_06_06_100000_schema_v3_optimization.php`
- `2026_06_06_110000_add_oauth_to_users.php`

**Tổng số bảng thực tế: 25 bảng** (22 bảng nghiệp vụ + 3 bảng hạ tầng Laravel).

| # | Tên bảng | Nhóm | Hành động ở V3 | Ghi chú kỹ thuật |
|---:|---|---|---|---|
| 1 | `users` | Identity | **Giữ nguyên** | Có `oauth_provider`, `oauth_id` (`UNIQUE`), `role` (`user`/`admin`), `status` (`active`/`inactive`). Password lưu `bcrypt(sha256_hex(plain))`. |
| 2 | `password_reset_tokens` | Identity | **Giữ nguyên** | PK `email`, lưu `token` hash + `created_at`. |
| 3 | `categories` | Catalog | **Giữ nguyên** | `slug` UNIQUE, có `tag`, `image`. |
| 4 | `products` | Catalog | **Giữ nguyên** | `price`/`old_price` `DECIMAL(12,2)`, `stock_quantity`, JSON `variants`/`sizes`/`features`, `status` (`active`/`inactive`). |
| 5 | `product_images` | Catalog | **Giữ nguyên** | FK `product_id` CASCADE, `is_primary`. |
| 6 | `coupons` | Commerce | **Giữ nguyên** | `code` UNIQUE, `type` (`percent`/`fixed`), `value`, `min_order`, `max_uses`, `used_count`, `active`, `expires_at`. |
| 7 | `carts` | Commerce | **Giữ nguyên** | `user_id` UNIQUE FK CASCADE. |
| 8 | `cart_items` | Commerce | **Giữ nguyên** | `UNIQUE(cart_id, product_id, variant, size)`, `unit_price`, `selected`. |
| 9 | `orders` | Commerce | **Giữ nguyên** | `subtotal`/`shipping_fee`/`discount`/`total_amount` `DECIMAL(12,2)`, `payment_method` (`cod`/`bank`/`momo`), `payment_status` (`pending`/`paid`), `status`, `status_history` JSON, `matched_transaction_id` FK `transactions`. |
| 10 | `order_items` | Commerce | **Giữ nguyên** | Snapshot `name`/`image`/`variant`/`size`/`price`/`quantity`, index `(order_id, item_key)`. |
| 11 | `transactions` | Payment | **Giữ nguyên** | `sepay_id` UNIQUE, `amount_in`/`amount_out`/`accumulated` BIGINT, `content`, `reference_code`, `body`. |
| 12 | `reviews` | Commerce | **Giữ nguyên** | `UNIQUE(order_id, item_key)`, `rating` (1–5), `comment`, `admin_reply`. |
| 13 | `blog_categories` | Content | **Giữ nguyên** | `slug` UNIQUE, `name`, `color`. |
| 14 | `blog_posts` | Content | **Giữ nguyên** | `slug` UNIQUE, `tags` JSON, `sections` JSON, `featured`, `publish_at`, `status`. |
| 15 | `blog_likes` | Content | **Giữ nguyên** | `UNIQUE(user_id, blog_post_id)`. |
| 16 | `chat_threads` | Realtime | **Giữ nguyên** | `UNIQUE(user_id, thread_key)`, `product_meta` JSON, `pinned`, `muted`, `last_read_by_user`, `last_read_by_shop`. |
| 17 | `messages` | Realtime | **Giữ nguyên** | `sender_id`, `receiver_id`, `thread_id` FK CASCADE, `sender_type` (`user`/`shop`), `image_url`. |
| 18 | `notifications` | Realtime | **Giữ nguyên** | `UNIQUE(user_id, notif_key)`, `is_read`, `read_at`, `meta` JSON. |
| 19 | `admin_notifications` | Admin | **Giữ nguyên** | `notif_key` UNIQUE, `type`, `is_read`, `meta` JSON. |
| 20 | `broadcasts` | Admin | **Giữ nguyên** | `recipients`, `send_at`, `meta` JSON. |
| 21 | `broadcast_deliveries` | Admin | **Giữ nguyên** | `UNIQUE(broadcast_id, user_id)`. |
| 22 | `app_settings` | Config | **Giữ nguyên** | `UNIQUE(group, key)`, `value` JSON (Site, OAuth, Payment, Theme, Plugins). |
| 23 | `sessions` | Laravel | **Không dùng ở V3** | Thay bằng JWT + `refresh_tokens` (MySQL). Không xóa bảng cũ trước cutover. |
| 24 | `cache` | Laravel | **Không dùng ở V3** | Chuyển sang Redis tùy nhu cầu. |
| 25 | `cache_locks` | Laravel | **Không dùng ở V3** | Chuyển sang MySQL row lock / Redis lock. |

### Bảng bổ sung mới ở V3 (qua versioned SQL migrations)
- `schema_migrations`: quản lý version, checksum, `applied_at`.
- `refresh_tokens`: lưu SHA-256 hash refresh token, rotation/revocation (P3).
- `checkout_idempotency_keys`: chống duplicate checkout theo `(user_id, idempotency_key)` + request hash (P4).
- `knowledge_documents`: chuyển `resources/policies.php` và `resources/faq.php` vào MySQL để quản trị & đồng bộ RAG (P2/P10).
- `outbox_jobs`: đảm bảo durable side-effects cho thông báo & RAG indexing trước khi đẩy sang BullMQ (P7/P10).
- `agent_sessions`, `agent_messages`, `agent_pending_actions`, `agent_audit_logs`: lưu hội thoại, stateful HITL approval và audit (P9/P10).

---

## 2. Xác minh các luồng nghiệp vụ trọng yếu (Verified Legacy Behavior)

### 2.1. Quy trình mật khẩu Legacy (CRITICAL)
Đã xác minh trực tiếp từ `mycozyarn/resources/js/auth-validate.js` và `mycozyarn/app/Support/ClientPasswordNormalizer.php`:
1. Trình duyệt băm `SHA-256(plaintext)` thành chuỗi 64 ký tự hex (`[a-f0-9]{64}`) trước khi submit form.
2. Server PHP kiểm tra: nếu input chưa phải 64 ký tự hex thì tự băm `hash('sha256', $value)`.
3. Laravel lưu vào cột `users.password` bằng PHP `bcrypt` (prefix `$2y$`) trên giá trị SHA-256 hex đó: **`bcrypt_$2y(sha256_hex(plaintext))`**.
4. **Quyết định V3 (ADR-002):** Backend Express nhận `plaintext` qua HTTPS, khi verify sẽ thử `bcrypt.compare(plaintext, normalizedHash)` (cho user mới V3) VÀ fallback `bcrypt.compare(sha256Hex(plaintext), normalizedHash)` (cho user legacy với `$2y$` → `$2b$`). Khi xác thực legacy thành công, tự động rehash `plaintext` bằng Node `bcrypt` chuẩn `$2b$` (cost 12) để kết thúc hoàn toàn phụ thuộc legacy.

### 2.2. Quy tắc Shipping & Coupon (`CheckoutService.php`)
- `FREE_SHIP_THRESHOLD = 500_000` VND
- `FREE_SHIP_QTY = 10` sản phẩm
- `SHIPPING_FEE = 25_000` VND (0 nếu đạt ngưỡng tiền hoặc số lượng)
- Coupon: `percent` (tính trên `subtotal`, làm tròn VND) hoặc `fixed`, kiểm tra `active`, `expires_at`, `max_uses > used_count`, `subtotal >= min_order`.

### 2.3. Trạng thái Đơn hàng (`OrderStatus.php`)
- Tập trạng thái thực tế trong DB:
  - **Đang xử lý (`IN_PROGRESS`):** `pending`, `placed` (legacy alias của `pending`), `confirmed`, `shipping`, `delivered`, `return_requested`.
  - **Kết thúc (`TERMINAL`):** `received` (**Hoàn tất — trạng thái duy nhất tính doanh số chính thức**), `cancelled`, `returned`.
- Ngày ghi nhận doanh số: `received_at ?? created_at`.
- Hủy/trả hàng: hoàn tồn kho đúng 1 lần khi chuyển từ trạng thái không phải `cancelled`/`returned` sang `cancelled`/`returned`.

### 2.4. Thanh toán SePay & VietQR (`WebHookController.php`)
- Header xác thực: `Authorization: Apikey <key>` (so sánh `timingSafeEqual`).
- Parse `order_id`: regex `/DH(\d+)/i` trong `code` hoặc `content`, fallback `code` thuần số.
- Idempotency: `UNIQUE(sepay_id)` trên bảng `transactions`.
- **Khác biệt có duyệt ở V3 (ADR-003):** Legacy vẫn đánh dấu `paid` khi `transferAmount > total_amount` (overpayment). V3 đề xuất chỉ auto-settle khi `transferAmount === total_amount`; các trường hợp thiếu/thừa/đơn đã hủy đều lưu bảng `transactions` và đánh dấu cần đối soát thủ công (`reconciliation_status`), không mất dữ liệu.

### 2.5. Plugins, Themes & Localization
- **Plugins tin cậy (2):** `welcome_banner` (hook `home.top`), `discount_code` (hook `checkout.payment_extra`). Trạng thái bật/tắt chuyển từ `storage/app/plugins.json` sang `app_settings`.
- **Themes (3):** `cozy` (mặc định), `mint`, `night`. Trạng thái lưu ở `app_settings` thay cho `storage/app/active_theme.txt`.
- **Localization:** 6 ngôn ngữ (`vi`, `en`, `ja`, `ko`, `th`, `zh`), 10 loại tiền tệ hiển thị (`VND` base + `USD`, `EUR`, `GBP`, `JPY`, `KRW`, `THB`, `SGD`, `AUD`, `CNY`). Tiền thanh toán thực tế luôn là **VND**.

### 2.6. Kiểm kê AI Agent & Tools (`mycozyarn/agent/tools/manifest.json`)
Legacy có 12 tools:
- **Public/Read (4):** `search_products`, `search_policies`, `search_faq`, `search_blog`.
- **User-scoped (4):** `list_my_orders`, `lookup_order`, `lookup_my_profile`, `list_my_notifications`.
- **Admin-only (3):** `lookup_user`, `create_product`, `delete_product`.
- **Rủi ro cao cần loại bỏ (1):** `sql_query` (cho phép LLM sinh raw SELECT/UPDATE chỉ lọc bằng regex).
- **Thiết kế V3 (ADR-005):** Bỏ hoàn toàn `sql_query`; thay bằng Typed Analytics Tools (`get_revenue_stats`, `get_top_products`) và Typed Mutation Tools (`create_product`, `update_stock`, `update_order_status`, `delete_product`, `toggle_user_status`, `toggle_coupon`, `cancel_my_order`) bắt buộc đi qua **Stateful Approval Gate (HITL)**.

---

## 3. Ánh xạ Route Legacy → SPA Route & REST API `/api/v1`

| Nhóm | Route Legacy (Laravel) | React SPA Route | Express API `/api/v1` |
|---|---|---|---|
| Public | `/`, `/about`, `/shop`, `/shop/{cat}`, `/shop/{cat}/{prod}`, `/tim-kiem` | Giữ nguyên path SPA | `GET /catalog/categories`, `GET /catalog/products`, `GET /catalog/products/:slug` |
| Content | `/blog`, `/blog/{slug}`, `/chinh-sach/{slug}` | Giữ nguyên path SPA | `GET /blog/posts`, `GET /blog/posts/:slug`, `GET /settings/policies/:slug` |
| Auth | `/login`, `/register`, `/logout`, `/quen-mat-khau`, `/dat-lai-mat-khau`, `/auth/{provider}/*` | Giữ nguyên path SPA | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`, `GET /auth/:provider/*` |
| Cart/Checkout | `/gio-hang`, `/thanh-toan`, `/thanh-toan/quet-qr/{id}`, `/dat-hang-thanh-cong/{id}` | Giữ nguyên path SPA | `GET/POST/PATCH/DELETE /cart/*`, `POST /checkout/preview`, `POST /orders`, `GET /orders/:id/payment` |
| Webhook | `POST /webhook/sepay` | — | `POST /api/v1/webhooks/sepay` (alias `/webhook/sepay` trên Nginx) |
| Account | `/tai-khoan`, `/don-hang`, `/don-hang/{id}`, `/danh-gia-cua-toi`, `/tin-nhan`, `/thong-bao` | Giữ nguyên path SPA | `/users/me`, `/orders/*`, `/reviews/*`, `/threads/*`, `/notifications/*` |
| Admin | `/admin/*` (Dashboard, Users, Products, Categories, Coupons, Blog, Orders, Chat, Notifications, Settings, Skin, Plugin) | `/admin/*` | `/admin/*` (bảo vệ bởi `requireAuth` + `requireRole('admin')`) |
| AI Agent | `POST /agent/chat`, `POST /agent/chat/stream`, `POST /admin/agent/chat/stream` | Widget tích hợp | `POST /agent/chat/stream`, `GET /agent/sessions`, `POST /agent/approvals/:id/approve|reject` |
