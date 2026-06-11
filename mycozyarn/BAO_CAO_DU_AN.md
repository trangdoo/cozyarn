# Báo cáo phân tích dự án CozyYarn

> **Phiên bản:** v2.0.0  
> **Ngày lập:** 06/06/2026  
> **Phạm vi:** Toàn bộ codebase `mycozyarn/` — từng function → use case lớn  
> **Stack:** Laravel 13 + MySQL 8 + Vite/Tailwind + FastAPI Agent (Azure DeepSeek)

---

## Mục lục

1. [Tổng quan dự án](#1-tổng-quan-dự-án)
2. [Kiến trúc hệ thống](#2-kiến-trúc-hệ-thống)
3. [Sơ đồ use case lớn](#3-sơ-đồ-use-case-lớn)
4. [Use case 1 — Xác thực & quản lý tài khoản](#4-use-case-1--xác-thực--quản-lý-tài-khoản)
5. [Use case 2 — Duyệt cửa hàng & tìm kiếm sản phẩm](#5-use-case-2--duyệt-cửa-hàng--tìm-kiếm-sản-phẩm)
6. [Use case 3 — Giỏ hàng & thanh toán](#6-use-case-3--giỏ-hàng--thanh-toán)
7. [Use case 4 — Quản lý đơn hàng (User)](#7-use-case-4--quản-lý-đơn-hàng-user)
8. [Use case 5 — Đánh giá sản phẩm](#8-use-case-5--đánh-giá-sản-phẩm)
9. [Use case 6 — Blog & nội dung](#9-use-case-6--blog--nội-dung)
10. [Use case 7 — Chat hỗ trợ khách hàng](#10-use-case-7--chat-hỗ-trợ-khách-hàng)
11. [Use case 8 — Thông báo](#11-use-case-8--thông-báo)
12. [Use case 9 — Tích hợp thanh toán SePay](#12-use-case-9--tích-hợp-thanh-toán-sepay)
13. [Use case 10 — Admin Dashboard & báo cáo](#13-use-case-10--admin-dashboard--báo-cáo)
14. [Use case 11 — Admin CRUD (User / Product / Category / Blog)](#14-use-case-11--admin-crud)
15. [Use case 12 — Admin quản lý đơn hàng](#15-use-case-12--admin-quản-lý-đơn-hàng)
16. [Use case 13 — Admin Chat & Broadcast](#16-use-case-13--admin-chat--broadcast)
17. [Use case 14 — Hệ thống Theme (Skin)](#17-use-case-14--hệ-thống-theme-skin)
18. [Use case 15 — Hệ thống Plugin](#18-use-case-15--hệ-thống-plugin)
19. [Use case 16 — AI Agent (Trợ lý thông minh)](#19-use-case-16--ai-agent-trợ-lý-thông-minh)
20. [Use case 17 — Triển khai & DevOps](#20-use-case-17--triển-khai--devops)
21. [Mô hình dữ liệu (Database)](#21-mô-hình-dữ-liệu-database)
22. [Bảng ánh xạ Route → Controller → Service](#22-bảng-ánh-xạ-route--controller--service)
23. [Pattern & quy ước kỹ thuật](#23-pattern--quy-ước-kỹ-thuật)

---

## 1. Tổng quan dự án

**CozyYarn** là website thương mại điện tử bán nguyên liệu đan móc thủ công (len, sợi, kim, móc, kit DIY). Dự án đồ án môn học với kiến trúc mở rộng: Repository/Service pattern, plugin hook-based, theme runtime, AI agent tích hợp.

### Đối tượng sử dụng

| Vai trò | Mô tả |
|---------|-------|
| **Guest** | Xem sản phẩm, blog, chính sách; dùng AI agent (giới hạn) |
| **User** | Mua hàng, theo dõi đơn, chat, đánh giá, thông báo |
| **Admin** | Quản lý toàn bộ hệ thống, dashboard, AI agent admin |

### Công nghệ chính

| Mảng | Công nghệ |
|------|-----------|
| Backend | PHP 8.3, Laravel 13, Eloquent ORM |
| CSDL | MySQL 8.0 |
| Frontend | Blade, Tailwind CSS v4, Vite, JavaScript |
| Theme | igaster/laravel-theme (Cozy / Mint / Night) |
| Thanh toán | SePay (VietQR + webhook) |
| AI Agent | FastAPI + Azure DeepSeek + tool calling |
| Container | Docker Compose (Nginx + PHP-FPM + MySQL) |

---

## 2. Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────────┐
│                         BROWSER                                  │
│  Blade + Tailwind + Vite + Theme skin + Agent widget             │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼──────────────────────────────────────┐
│                    Nginx (web container)                         │
└──────────────────────────┬──────────────────────────────────────┘
                           │ FastCGI
┌──────────────────────────▼──────────────────────────────────────┐
│              PHP-FPM 8.3 (Laravel app)                          │
│  Routes → Middleware → Controllers → Services → Repositories    │
│  Support Stores: OrderStore, Cart, ChatThreads, Notifications...  │
│  Plugin hooks + ThemeManager                                      │
└──────────┬───────────────────────────────┬──────────────────────┘
           │                               │
           ▼                               ▼ POST /webhook/sepay
┌──────────────────────┐         ┌─────────────────────┐
│   MySQL 8 (db)       │         │      SePay          │
└──────────────────────┘         └─────────────────────┘
           ▲
           │ POST /agent/internal/tools (X-Agent-Secret)
┌──────────┴──────────────────────────────────────────────────────┐
│  FastAPI Agent (Python) — port 8011                              │
│  Azure DeepSeek → tool_caller → Laravel / sql_executor → MySQL   │
└─────────────────────────────────────────────────────────────────┘
```

### Luồng xử lý request chuẩn

```
HTTP Request
  → Middleware (ApplyTheme, EnsureUserActive, auth, admin, throttle)
  → Controller (validate FormRequest)
  → Service (business logic)
  → Repository / Support Store (DB)
  → View JSON / Blade
```

### Pattern chính

- **DB-first:** Cart, orders, reviews, blog, chat, notifications đều lưu MySQL
- **Repository pattern:** `Interface` → `Repository` (bind trong `AppServiceProvider`)
- **Support Stores:** `OrderStore`, `ReviewStore`, `BlogStore`, `ChatThreads`, `Notifications`, `AdminInbox`, `BroadcastQueue` — facade tương thích shape array cũ
- **Plugin hook:** `Hook::render()` / `Hook::filter()` — kiểu WordPress
- **Theme manager:** `ThemeManager` wrap igaster/laravel-theme, persist tại `storage/app/active_theme.txt`

---

## 3. Sơ đồ use case lớn

```mermaid
flowchart TB
    subgraph Public["Phía công khai"]
        UC1[Xác thực]
        UC2[Duyệt shop]
        UC3[Giỏ & Checkout]
        UC6[Blog]
        UC16[AI Agent Guest/User]
    end

    subgraph UserArea["Khách hàng đăng nhập"]
        UC4[Quản lý đơn]
        UC5[Đánh giá]
        UC7[Chat]
        UC8[Thông báo]
        UC1b[Tài khoản]
    end

    subgraph AdminArea["Quản trị"]
        UC10[Dashboard]
        UC11[CRUD]
        UC12[Đơn hàng]
        UC13[Chat & Broadcast]
        UC14[Theme]
        UC15[Plugin]
        UC16b[AI Agent Admin]
    end

    subgraph External["Bên ngoài"]
        UC9[SePay Webhook]
    end

    UC3 --> UC9
    UC3 --> UC4
    UC4 --> UC5
    UC16 --> UC2
    UC16 --> UC4
    UC16b --> UC11
    UC16b --> UC12
```

---

## 4. Use case 1 — Xác thực & quản lý tài khoản

**Mục tiêu:** Đăng ký, đăng nhập, quên mật khẩu, quản lý profile; bảo vệ tài khoản bị khóa.

### Luồng nghiệp vụ

1. Client hash SHA-256 mật khẩu (`auth-validate.js`) → server bcrypt lưu DB
2. Login: `Auth::attempt` → redirect admin `/admin` hoặc user `/`
3. Forgot password: rate limit session → token DB → reset form (demo hiển thị token)
4. User blocked: `EnsureUserActive` middleware logout ngay request kế tiếp

### Ánh xạ function

| Function | File | Mô tả |
|----------|------|-------|
| `showLoginForm()` | `AuthController` | Form login, set `url.intended` |
| `login()` | `AuthController` | Validate, check blocked, `Auth::attempt` |
| `register()` | `AuthController` | `UserService::create`, auto login |
| `logout()` | `AuthController` | Invalidate session |
| `verifyForgotEmail()` | `AuthController` | Rate limit, issue token, redirect reset |
| `resetPassword()` | `AuthController` | `UserService::resetPasswordByEmail` |
| `profile()` | `UserController` | View profile |
| `updateProfile()` | `UserController` | `UserService::updateProfile` |
| `updatePassword()` | `UserController` | `UserService::changePassword` |
| `create()` | `UserService` | Normalize email, default role/status |
| `changePassword()` | `UserService` | `Hash::check` với client-normalized pass |
| `computeRisk()` | `UserService` | Risk score admin (cancel/return ratio) |
| `normalize()` | `ClientPasswordNormalizer` | SHA-256 hex hoặc hash plaintext |
| `setPasswordAttribute()` | `User` model | bcrypt(SHA256(plaintext)) |
| `isAdmin()` / `isActive()` | `User` model | Role/status helpers |
| `handle()` | `EnsureUserActive` | Refresh user, logout nếu blocked |
| `handle()` | `EnsureAdmin` | 403 nếu không phải admin |

### Routes

| Method | URL | Controller@method |
|--------|-----|-------------------|
| GET | `/login` | `AuthController@showLoginForm` |
| POST | `/login` | `AuthController@login` (throttle 10/min) |
| GET | `/register` | `AuthController@showRegisterForm` |
| POST | `/register` | `AuthController@register` (throttle 5/min) |
| POST | `/logout` | `AuthController@logout` |
| GET/POST | `/quen-mat-khau` | Forgot flow |
| GET/POST | `/dat-lai-mat-khau` | Reset flow |
| GET/PATCH | `/tai-khoan` | Profile update |

---

## 5. Use case 2 — Duyệt cửa hàng & tìm kiếm sản phẩm

**Mục tiêu:** Guest/User xem catalog, chi tiết sản phẩm, tìm kiếm, trang chủ nổi bật.

### Luồng nghiệp vụ

- Sản phẩm đọc từ DB qua `ShopCatalog` (shape array cho view legacy)
- Trang chủ: 6 sản phẩm featured hardcode slug + 3 blog mới nhất
- Tìm kiếm: scan toàn bộ product active, match name/desc

### Ánh xạ function

| Function | File | Mô tả |
|----------|------|-------|
| `index()` | `HomeController` | Featured products + recent blog |
| `index()` | `ShopController` | Danh mục + products by category |
| `category()` | `ShopController` | Lọc theo slug danh mục |
| `product()` | `ShopController` | Chi tiết + related products |
| `index()` | `SearchController` | Full-text search đơn giản |
| `categoriesMap()` | `ShopCatalog` | Map slug → metadata category |
| `productsByCategory()` | `ShopCatalog` | Group products theo category |
| `productToArray()` | `ShopCatalog` | Product model → array view |
| `relatedProducts()` | `ShopCatalog` | 4 SP cùng danh mục |
| `findByCategoryAndSlug()` | `ProductService` | Lookup SP cho shop page |
| `paginate()` / `buildQuery()` | `ProductRepository` | Admin filter/sort |

### Routes

| URL | Mô tả |
|-----|-------|
| `/` | Trang chủ |
| `/shop` | Danh sách danh mục |
| `/shop/{category}` | SP theo danh mục |
| `/shop/{category}/{product}` | Chi tiết SP |
| `/tim-kiem?q=` | Tìm kiếm |
| `/about` | Giới thiệu |
| `/chinh-sach/{slug}` | Chính sách (từ `resources/policies.php`) |

---

## 6. Use case 3 — Giỏ hàng & thanh toán

**Mục tiêu:** Thêm/sửa/xóa giỏ, chọn SP checkout, áp coupon, đặt hàng COD/bank/MoMo, hiển thị VietQR.

### Luồng nghiệp vụ

```
Thêm giỏ → Chọn SP (cart_items.selected) → Checkout form
  → CouponService + Plugin filter total
  → InventoryService trừ stock
  → OrderStore::create
  → Xóa cart items đã mua
  → COD: success | Bank/MoMo: trang QR + polling payStatus
```

**Freeship:** đơn ≥ 500.000₫ hoặc ≥ 10 SP → shipping = 0, ngược lại 25.000₫.

### Ánh xạ function

| Function | File | Mô tả |
|----------|------|-------|
| `index()` | `CartController` | `Cart::items()`, subtotal |
| `add()` | `CartController` | `Cart::add` qua `AddToCartRequest` |
| `update()` / `remove()` / `clear()` | `CartController` | CRUD giỏ |
| `start()` | `CheckoutController` | `setCheckoutSelection` → redirect checkout |
| `buyNow()` | `CheckoutController` | Add + select 1 item → checkout |
| `index()` | `CheckoutController` | Form checkout với totals |
| `place()` | `CheckoutController` | `CheckoutService::placeOrder` |
| `pay()` | `CheckoutController` | VietQR SePay / MoMo QR |
| `payStatus()` | `CheckoutController` | JSON poll `payment_status` |
| `success()` | `CheckoutController` | Trang thành công |
| `items()` / `add()` / `checkoutItems()` | `CartService` | Logic giỏ + validate stock |
| `assertVariantStock()` | `CartService` | Kiểm tra tồn variant |
| `beginCheckout()` / `placeOrder()` | `CheckoutService` | Selection + transaction đặt hàng |
| `calcTotals()` | `CheckoutService` | Subtotal, shipping, total |
| `apply()` | `CouponService` | Percent/fixed discount |
| `decrementForOrderItems()` | `InventoryService` | Trừ stock (variant hoặc quantity) |
| `create()` | `OrderStore` | Tạo Order + OrderItems trong transaction |
| `getOrCreateCart()` / `setCheckoutSelection()` | `CartRepository` | DB cart per user |
| `makeKey()` | `Cart` (Support) | `category\|slug\|variant\|size` |

### Routes (auth required)

| URL | Action |
|-----|--------|
| `/gio-hang` | Xem giỏ |
| POST `/gio-hang/them` | Thêm |
| PATCH/DELETE `/gio-hang` | Sửa/xóa |
| POST `/thanh-toan/bat-dau` | Chọn SP checkout |
| POST `/mua-ngay` | Buy now |
| GET/POST `/thanh-toan` | Checkout |
| GET `/thanh-toan/quet-qr/{id}` | Trang QR |
| GET `.../trang-thai` | Poll JSON |
| GET `/dat-hang-thanh-cong/{id}` | Success |

---

## 7. Use case 4 — Quản lý đơn hàng (User)

**Mục tiêu:** Xem đơn theo tab, chi tiết timeline, hủy/tra hàng/xác nhận nhận.

### Trạng thái đơn (`OrderStatus`)

| Stage | Label | Ghi chú |
|-------|-------|---------|
| pending/placed | Chờ xác nhận | User có thể hủy |
| confirmed | Chờ lấy hàng | |
| shipping | Đang giao | |
| delivered | Đã giao | User confirm/return |
| received | Hoàn tất | Ghi doanh số, cho review |
| cancelled | Đã hủy | |
| return_requested/returned | Trả hàng | Cần 3 ảnh + 1 video |

### Ánh xạ function

| Function | File | Mô tả |
|----------|------|-------|
| `orders()` / `completedOrders()` / ... | `UserController` | Filter theo `OrderStatus` |
| `orderShow()` | `UserController` | Timeline + quyền cancel/return/confirm |
| `cancelOrder()` | `UserController` | `OrderStore::transition` → cancelled |
| `requestReturn()` | `UserController` | Upload evidence, transition return_requested |
| `confirmReceived()` | `UserController` | delivered → received + notification |
| `forUser()` / `findForUser()` | `OrderStore` | Đọc đơn user |
| `transition()` | `OrderStore` | State machine + status_history |
| `compute()` | `OrderTimeline` | 5 bước timeline UI |
| `stageOf()` / `isInProgress()` / `countsForSales()` | `OrderStatus` | Logic trạng thái |

---

## 8. Use case 5 — Đánh giá sản phẩm

**Mục tiêu:** User đánh giá sau khi `status=received`; admin phản hồi.

| Function | File | Mô tả |
|----------|------|-------|
| `store()` | `ReviewController` | Validate order received, 1 review/item |
| `destroy()` | `ReviewController` | Xóa review của mình |
| `myReviews()` | `ReviewController` | Danh sách review |
| `create()` / `findByKey()` | `ReviewStore` | Key = `orderId::itemKey` |
| `replyReview()` | `Admin\OrderController` | Admin reply vào review |

---

## 9. Use case 6 — Blog & nội dung

**Mục tiêu:** Đọc blog công khai, like (auth), admin CRUD + lên lịch đăng.

| Function | File | Mô tả |
|----------|------|-------|
| `index()` / `show()` | `BlogController` | List + detail + related |
| `toggleLike()` / `liked()` | `BlogController` | Like DB `blog_likes` |
| `queryPublished()` | `BlogStore` | Filter publish_at |
| `postToArray()` | `BlogStore` | Model → view array |
| `index/store/update/destroy` | `Admin\BlogController` | CRUD + bulk delete + featured |

**Bảng:** `blog_categories`, `blog_posts`, `blog_likes`

---

## 10. Use case 7 — Chat hỗ trợ khách hàng

**Mục tiêu:** Chat 1-1 user ↔ shop; thread `shop` hoặc `product-{cat}-{slug}`; polling realtime.

### Định danh thread

- **User side:** `thread_key` (vd: `shop`)
- **Admin side:** PK numeric (nhiều user cùng key `shop`)

| Function | File | Mô tả |
|----------|------|-------|
| `inbox()` / `thread()` / `send()` | `ChatController` | User chat |
| `getForUser()` / `appendMessageByUser()` | `ChatThreads` | CRUD message user |
| `listAllForAdmin()` / `appendMessageByShop()` | `ChatThreads` | Admin side |
| `pollForUser()` / `pollForAdmin()` | `ChatThreads` | Polling tin mới |
| `index()` / `show()` / `reply()` | `Admin\ChatController` | Admin UI |
| `togglePin()` / `toggleMute()` / `destroy()` | `Admin\ChatController` | Quản lý thread |
| `chatThread()` | `PollController` | JSON poll user |
| `chatThread()` | `Admin\PollController` | JSON poll admin |

**Side effect:** User gửi → `AdminInbox::push('CHAT-{pk}')`; Admin reply → `Notifications::push` cho user.

---

## 11. Use case 8 — Thông báo

**Mục tiêu:** Thông báo cá nhân (order stages, promo seed, broadcast); admin gửi broadcast.

### Nguồn notification user

1. **Seed promo** — 3 promo mặc định (COZY20, freeship, starter kit)
2. **Order timeline** — auto sync mỗi stage đã đạt
3. **Broadcast** — admin tạo → `BroadcastQueue` → deliver per user
4. **Push thủ công** — cancel, return, confirm, chat reply

| Function | File | Mô tả |
|----------|------|-------|
| `index()` / `open()` | `NotificationController` | List + filter + redirect |
| `syncForUser()` | `Notifications` | Seed + order + broadcast |
| `push()` | `Notifications` | Tạo notif (dedupe notif_key) |
| `save()` / `deliverableFor()` | `BroadcastQueue` | Admin broadcast CRUD |
| `index/store/update` | `Admin\NotificationController` | Quản lý broadcast |
| `notifications()` | `PollController` | Poll unread count |

---

## 12. Use case 9 — Tích hợp thanh toán SePay

**Mục tiêu:** Webhook tự động đánh dấu `payment_status=paid` khi khách chuyển khoản đúng memo `DH{orderId}`.

### Luồng

```
Khách chuyển khoản (memo DH12)
  → SePay POST /webhook/sepay
  → verifyApiKey (Authorization: Apikey)
  → Lưu Transaction (dedupe sepay_id)
  → extractOrderId từ code/content
  → So sánh amount >= total_amount
  → OrderStore::markPaid
  → AdminInbox push order_paid
```

| Function | File | Mô tả |
|----------|------|-------|
| `sepay()` | `WebHookController` | Entry webhook |
| `verifyApiKey()` | `WebHookController` | hash_equals timing-safe |
| `maybeMarkOrderPaid()` | `WebHookController` | Match order + amount |
| `extractOrderId()` | `WebHookController` | Regex DH{id} |
| `markPaid()` | `OrderStore` | pending → paid + history |
| `buildBankPayload()` | `CheckoutController` | QR URL qr.sepay.vn |

**Bảo mật:** CSRF excluded; contract luôn trả 200 sau auth (tránh SePay retry vô hạn).

---

## 13. Use case 10 — Admin Dashboard & báo cáo

**Mục tiêu:** KPI ngày, biểu đồ doanh thu, action queue, top products, customer insights.

| Function | File | Mô tả |
|----------|------|-------|
| `index()` | `Admin\DashboardController` | Tổng hợp toàn bộ metrics |
| `buildSparkline()` | Dashboard | 7 ngày revenue/orders/users |
| `buildBuckets()` / `fillBuckets()` | Dashboard | Chart 7d/30d/12w/12m/5y |
| `sidebar()` | `Admin\PollController` | Badge unread orders + chat |

**Metrics chính:** revenue (chỉ đơn `received`), AOV, action queue (pending/shipping/return/low stock), payment stats COD/bank/MoMo, VIP customers, review stats.

---

## 14. Use case 11 — Admin CRUD

### 14.1 Users (`Admin\UserController`)

| Action | Service method |
|--------|----------------|
| index (filter q/role/status) | `UserService::paginate` |
| show (risk score) | `UserService::computeRisk` |
| store/update/destroy | `create`, `adminUpdate`, `delete` |
| toggleBlock | `toggleBlock` |

### 14.2 Products (`Admin\ProductController`)

| Action | Mô tả |
|--------|-------|
| index | Filter, sort, paginate |
| CRUD | create/update/delete |
| bulkDelete / duplicateMany | Hàng loạt |
| import/export | CSV/JSON/XML |
| `uniqueSlug()` | Auto slug khi trùng |

### 14.3 Categories (`Admin\CategoryController`)

- CRUD; `delete` từ chối nếu còn SP trong danh mục

### 14.4 Blog — xem Use case 6

---

## 15. Use case 12 — Admin quản lý đơn hàng

**Mục tiêu:** Lọc, đổi trạng thái, bulk confirm, export, xử lý hủy/trả, reply review.

| Action | Transition |
|--------|------------|
| `confirm` | pending/placed → confirmed |
| `ship` | confirmed → shipping |
| `deliver` | shipping → delivered |
| `complete` | delivered → received (ghi doanh số) |
| `approveCancel` | → cancelled |
| `approveReturn` | return_requested → returned |
| `rejectReturn` | return_requested → delivered |
| `bulkConfirm` | Nhiều đơn pending |
| `export` | CSV/JSON |
| `updateStatus` | Manual override + history |

---

## 16. Use case 13 — Admin Chat & Broadcast

Đã mô tả ở Use case 7 và 8. Admin chat dùng PK thread; broadcast qua `BroadcastQueue` với recipients: `all`, `role:user`, `role:admin`, hoặc danh sách user ID.

---

## 17. Use case 14 — Hệ thống Theme (Skin)

**Mục tiêu:** Đổi giao diện runtime giữa Cozy / Mint / Night không cần build lại.

| Function | File | Mô tả |
|----------|------|-------|
| `all()` / `active()` / `setActive()` | `ThemeManager` | List + persist `active_theme.txt` |
| `skinUrl()` | `ThemeManager` | URL `public/themes/{theme}/skin.css` |
| `handle()` | `ApplyTheme` middleware | Theme::set + inject skin link + hooks + agent widget |
| `injectSkinLink()` | ApplyTheme | `<link data-theme-skin>` vào `</head>` |
| `injectHookOutputs()` | ApplyTheme | `home.top`, `site.body_start/end` |
| `index()` / `update()` | `Admin\SkinController` | UI chọn theme |

**3 theme:** cozy (mặc định), mint, night — override CSS variables qua `skin.css`.

---

## 18. Use case 15 — Hệ thống Plugin

**Mục tiêu:** Bật/tắt tính năng mở rộng runtime (hook-based).

### Lifecycle

```
PluginManager::all() — scan app/Plugins/*/Plugin.php
  → enabledKeys() từ storage/app/plugins.json
  → bootActive() trong AppServiceProvider
  → Plugin::boot() đăng ký Hook::listen
```

### Plugin mẫu

| Plugin | Key | Hook | Tác dụng |
|--------|-----|------|----------|
| WelcomeBanner | `welcome_banner` | `home.top` | Banner freeship đầu trang chủ |
| DiscountCode | `discount_code` | `checkout.payment_extra` | Hiển thị danh sách mã coupon |

| Function | File | Mô tả |
|----------|------|-------|
| `listen()` / `render()` / `filter()` | `Hook` | Dispatcher hook |
| `all()` / `enable()` / `disable()` | `PluginManager` | Discovery + persist |
| `bootActive()` | `PluginManager` | Gọi boot mỗi request |
| `index()` / `toggle()` | `Admin\PluginController` | UI bật/tắt |

**Hook checkout.total:** `CheckoutService` gọi `Hook::filter('checkout.total', ...)` cho plugin chỉnh tổng tiền.

---

## 19. Use case 16 — AI Agent (Trợ lý thông minh)

**Mục tiêu:** Widget chat góc phải — tư vấn SP, tra cứu đơn, admin quản lý qua chat.

### Kiến trúc 3 tầng

```
Browser (agent.js SSE)
  → Laravel AgentController / Admin\AgentController
  → AgentService (driver: fastapi | rules | openai)
  → FastAPI AgentOrchestrator
      → Azure DeepSeek (tool_calls)
      → tool_caller → POST Laravel /agent/internal/tools
      → sql_executor → MySQL (admin/user scoped)
```

### Drivers (`config/agent.php`)

| Driver | Mô tả |
|--------|-------|
| `fastapi` | Python + Azure (production) |
| `rules` | Keyword routing, không cần API |
| `openai` | Gọi OpenAI trực tiếp từ Laravel |

### Tools (12 + sql_query)

| Tool | Roles | Mô tả |
|------|-------|-------|
| `search_products` | guest, user, admin | Scoring tìm SP |
| `search_policies` | guest, user | RAG `policies.php` |
| `search_faq` | guest, user | RAG `faq.php` |
| `search_blog` | all | RAG blog DB |
| `lookup_order` | user, admin | Tra đơn theo ID |
| `list_my_orders` | user | Danh sách đơn |
| `lookup_my_profile` | user | Thông tin tài khoản |
| `list_my_notifications` | user | Thông báo |
| `lookup_user` | admin | Tra khách |
| `create_product` | admin | Thêm SP (confirmed=true) |
| `delete_product` | admin | Xóa SP (confirmed=true) |
| `sql_query` | user, admin | SELECT/UPDATE whitelist trực tiếp MySQL |

### Laravel Agent layer

| Class | Vai trò |
|-------|---------|
| `AgentService` | Orchestrate chat/stream, session history |
| `FastApiAgentClient` | HTTP + SSE proxy tới FastAPI |
| `RuleEngine` | Keyword detect tool khi fallback |
| `ToolRegistry` | Đăng ký 11 AgentTool |
| `AgentResponseFormatter` | Format tool result → markdown |
| `AgentInternalController` | Endpoint nội bộ cho FastAPI |
| `VerifyAgentSecret` | Middleware X-Agent-Secret |

### Python Agent layer (`agent/`)

| Module | Vai trò |
|--------|---------|
| `main.py` | FastAPI `/health`, `/chat`, `/chat/stream` |
| `agent_service.py` | `AgentOrchestrator` — multi-round tool calling |
| `azure_client.py` | Azure OpenAI chat completions |
| `tool_caller.py` | Gọi Laravel internal tools |
| `sql_executor.py` | Safe SQL với role-based ACL |
| `prompts/system-*.md` | System prompt theo role |

### RuleEngine keywords (fallback)

- `đơn #123` → lookup_order
- `đơn của tôi` → list_my_orders
- `chính sách` / `faq` / `blog` → search tương ứng
- `thêm sản phẩm` (admin) → create_product
- Mặc định → search_products

### Routes

| URL | Mô tả |
|-----|-------|
| POST `/agent/chat` | JSON chat (public) |
| POST `/agent/chat/stream` | SSE stream |
| POST `/admin/agent/chat` | Admin JSON |
| POST `/admin/agent/chat/stream` | Admin SSE |
| POST `/agent/internal/tools` | FastAPI → Laravel tools |
| `php artisan agent:health` | Health check FastAPI |

---

## 20. Use case 17 — Triển khai & DevOps

| Thành phần | File | Mô tả |
|------------|------|-------|
| Docker | `docker-compose.yml`, `Dockerfile` | app + web + db |
| Nginx | `docker/nginx.conf` | Reverse proxy PHP-FPM |
| Vite | `vite.config.js`, `npm run build` | Asset production |
| Cloudflare Tunnel | README | Demo public HTTPS |
| Versioning | `AppVersion`, `VERSION` | Semver + git commit hash |
| Hot file fix | `AppServiceProvider` | Xóa `public/hot` khi remote visitor |
| HTTPS force | `AppServiceProvider` | `URL::forceScheme` khi deploy |

---

## 21. Mô hình dữ liệu (Database)

### Bảng chính (migration `2026_05_25_000000_cozyarn_schema.php`)

| Bảng | Mô tả | Quan hệ chính |
|------|-------|---------------|
| `users` | Tài khoản | 1-N orders, cart, reviews |
| `categories` | Danh mục SP | 1-N products |
| `products` | Sản phẩm | N-1 category, variants JSON |
| `carts` / `cart_items` | Giỏ hàng | Per user, `selected` flag |
| `orders` / `order_items` | Đơn hàng | status_history JSON |
| `coupons` | Mã giảm giá | percent/fixed |
| `transactions` | Giao dịch SePay | sepay_id unique |
| `reviews` | Đánh giá | unique (order_id, item_key) |
| `chat_threads` / `messages` | Chat | unique (user_id, thread_key) |
| `notifications` | TB user | unique (user_id, notif_key) |
| `admin_notifications` | TB admin | Cross-session |
| `broadcasts` / `broadcast_deliveries` | Gửi hàng loạt | |
| `blog_*` | Blog | categories, posts, likes |

### Order status flow

```
pending → confirmed → shipping → delivered → received (COMPLETED)
   ↓           ↓
cancelled   return_requested → returned
```

### Seeders

| Seeder | Dữ liệu |
|--------|---------|
| `UserSeeder` | admin@cozyyarn.vn, user@cozyyarn.vn |
| `CategorySeeder` | len-soi, kim-moc, starter-kit... |
| `ProductSeeder` | SP mẫu từ `resources/shop.php` |
| `BlogSeeder` | Bài viết từ `resources/blog.php` |
| `CouponSeeder` | COZY10, YARN50K |

---

## 22. Bảng ánh xạ Route → Controller → Service

### Public routes

| Route | Controller | Service/Support |
|-------|------------|-----------------|
| GET `/` | HomeController | Product, BlogStore |
| GET `/shop/*` | ShopController | ShopCatalog, ProductService |
| GET `/tim-kiem` | SearchController | Product (direct) |
| GET `/blog/*` | BlogController | BlogStore |
| POST `/webhook/sepay` | WebHookController | OrderStore, Transaction |

### Auth user routes

| Route | Controller | Service |
|-------|------------|---------|
| `/gio-hang/*` | CartController | Cart → CartService |
| `/thanh-toan/*` | CheckoutController | CheckoutService, CartService |
| `/don-hang/*` | UserController | OrderStore, OrderStatus |
| `/danh-gia/*` | ReviewController | ReviewStore |
| `/tin-nhan/*` | ChatController | ChatThreads, AdminInbox |
| `/thong-bao/*` | NotificationController | Notifications |
| `/agent/*` | AgentController | AgentService |

### Admin routes (`/admin`, middleware `auth` + `admin`)

| Prefix | Controller | Service |
|--------|------------|---------|
| `/` | DashboardController | OrderStore, ReviewStore, User |
| `/tai-khoan` | UserController | UserService |
| `/san-pham` | ProductController | ProductService |
| `/danh-muc` | CategoryController | CategoryService |
| `/blog` | BlogController | BlogStore |
| `/don-hang` | OrderController | OrderStore |
| `/tin-nhan` | ChatController | ChatThreads |
| `/thong-bao` | NotificationController | BroadcastQueue |
| `/giao-dien` | SkinController | ThemeManager |
| `/plugin` | PluginController | PluginManager |
| `/agent/*` | AgentController | AgentService |

---

## 23. Pattern & quy ước kỹ thuật

### Middleware stack (web)

1. `ApplyTheme` — set theme, inject skin + hooks + agent widget
2. `EnsureUserActive` — logout nếu blocked
3. Route-specific: `auth`, `admin`, `throttle`, `agent.secret`

### FormRequest validation

- `Auth/*` — login, register, forgot, reset
- `Cart/*` — add, update, remove (CART_KEY pattern)
- `Order/*` — checkout, buy now
- `Admin/*` — product, category, user CRUD

### Support classes (facade pattern)

| Class | Thay thế | Vai trò |
|-------|----------|---------|
| `Cart` | session cart | Delegate CartService |
| `OrderStore` | session orders | Single source orders |
| `ReviewStore` | session reviews | Reviews DB |
| `BlogStore` | resources/blog.php | Blog runtime |
| `ShopCatalog` | resources/shop.php | Shop runtime |
| `ChatThreads` | — | Chat logic tập trung |
| `Notifications` | — | User notifications |
| `AdminInbox` | — | Admin notifications |
| `BroadcastQueue` | — | Mass notifications |

### Security highlights

- Password: client SHA-256 → server bcrypt
- Webhook: Apikey header, hash_equals
- Agent internal: X-Agent-Secret
- SQL agent: role-based ACL, no DELETE, UPDATE whitelist
- CSRF excluded: webhook, agent internal only

### File quan trọng tham chiếu

| File | Nội dung |
|------|----------|
| `routes/web.php` | Toàn bộ routing |
| `bootstrap/app.php` | Middleware registration |
| `app/Providers/AppServiceProvider.php` | DI bindings, plugin boot |
| `config/agent.php` | Agent configuration |
| `config/themes.php` | Theme definitions |
| `agent/tools/manifest.json` | Tool definitions cho LLM |
| `resources/faq.php` | FAQ static RAG |
| `resources/policies.php` | Chính sách static RAG |

---

## Phụ lục A — Danh sách đầy đủ Controllers

| Controller | Namespace | Use cases |
|------------|-----------|-----------|
| AuthController | Http | UC1 |
| HomeController | Http | UC2 |
| ShopController | Http | UC2 |
| SearchController | Http | UC2 |
| AboutController | Http | UC2 |
| CartController | Http | UC3 |
| CheckoutController | Http | UC3 |
| UserController | Http | UC1, UC4 |
| ReviewController | Http | UC5 |
| BlogController | Http | UC6 |
| ChatController | Http | UC7 |
| NotificationController | Http | UC8 |
| PollController | Http | UC7, UC8 |
| WebHookController | Http | UC9 |
| AgentController | Http | UC16 |
| AgentInternalController | Http | UC16 |
| Admin\DashboardController | Admin | UC10 |
| Admin\UserController | Admin | UC11 |
| Admin\ProductController | Admin | UC11 |
| Admin\CategoryController | Admin | UC11 |
| Admin\BlogController | Admin | UC6, UC11 |
| Admin\OrderController | Admin | UC12 |
| Admin\ChatController | Admin | UC7, UC13 |
| Admin\NotificationController | Admin | UC8, UC13 |
| Admin\SkinController | Admin | UC14 |
| Admin\PluginController | Admin | UC15 |
| Admin\AgentController | Admin | UC16 |
| Admin\PollController | Admin | UC10, UC7 |

## Phụ lục B — Danh sách Services

| Service | Phụ thuộc | Use cases |
|---------|-----------|-----------|
| AuthService | — | UC1 (reset token, rate limit) |
| UserService | UserRepository | UC1, UC11 |
| ProductService | ProductRepository, CategoryRepository | UC2, UC11, UC16 |
| CategoryService | CategoryRepository | UC11 |
| CartService | CartRepository | UC3 |
| CheckoutService | CartService, CouponService, InventoryService | UC3 |
| CouponService | Coupon model | UC3, UC15 |
| InventoryService | Product model | UC3 |
| OrderService | OrderRepository | (minimal) |
| ReviewService | ReviewRepository | UC5 |
| AgentService | ToolRegistry, RuleEngine, FastApiAgentClient | UC16 |
| AgentLog | — | UC16 logging |
| AgentResponseFormatter | — | UC16 |
| FastApiAgentClient | — | UC16 |
| RuleEngine | ToolRegistry | UC16 fallback |
| LlmClient | — | UC16 openai driver |

## Phụ lục C — Agent Tools (Laravel)

| Tool class | name() | adminOnly |
|------------|--------|-----------|
| SearchProductsTool | search_products | false |
| SearchPoliciesTool | search_policies | false |
| SearchFaqTool | search_faq | false |
| SearchBlogTool | search_blog | false |
| LookupOrderTool | lookup_order | false |
| ListMyOrdersTool | list_my_orders | false |
| LookupMyProfileTool | lookup_my_profile | false |
| ListMyNotificationsTool | list_my_notifications | false |
| LookupUserTool | lookup_user | true |
| CreateProductTool | create_product | true |
| DeleteProductTool | delete_product | true |

---

## Kết luận

Dự án **CozyYarn** là một hệ thống e-commerce hoàn chỉnh với **17 use case lớn**, kiến trúc **3 tầng** (Presentation → Business → Data), tích hợp **AI Agent đa driver**, **plugin/theme runtime**, và **thanh toán tự động SePay**. Refactor v2 chuyển toàn bộ state từ session sang **DB-first**, giữ tương thích view qua Support Stores và array shapes.

**Điểm mạnh kiến trúc:**
- Tách bạch Controller/Service/Repository
- Plugin & Theme mở rộng không sửa core
- Agent tool-based với phân quyền role rõ ràng
- Order state machine có audit trail (`status_history`)

**Hướng phát triển** (theo README): VNPay/ZaloPay, realtime chat (Reverb), mobile app, test coverage.

---

*Báo cáo được tạo tự động bằng phân tích codebase CozyYarn v2.0.0.*
