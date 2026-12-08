# COZYYARN V3 — MASTER MIGRATION PLAN

> Phương án C: ReactJS + Node.js/Express.js + MySQL/Raw SQL
> Phạm vi: full migration, giữ nghiệp vụ CozyYarn hiện có, thiết kế lại AI Agent.
> Định hướng: production-oriented, student-friendly, AI-powered E-commerce.
> Trạng thái: kế hoạch kỹ thuật đề xuất để triển khai; chưa phải kết quả nghiệm thu.

## 1. Mục tiêu, giới hạn và nguyên tắc

Xây dựng website bán len, sợi, dụng cụ đan móc và đồ handmade hoàn chỉnh: khách mua hàng, thanh toán, theo dõi đơn, trao đổi với cửa hàng; admin quản lý cửa hàng; AI hỗ trợ tư vấn và thực hiện một số nghiệp vụ thông qua công cụ có kiểm soát.

- Giữ tính năng và dữ liệu nghiệp vụ cũ; không dịch từng dòng PHP sang JavaScript.
- Toàn bộ mã ứng dụng mới dùng TypeScript, frontend React SPA, backend Express, SQL thuần qua mysql2. Không ORM, Next.js, NestJS, Laravel hoặc Python service trong runtime đích.
- Kiến trúc Modular Monolith + Layered Architecture; không xây framework riêng, generic repository, DI container, microservices, Kafka, CQRS hay Event Sourcing.
- Ưu tiên đúng nghiệp vụ, bảo mật, khả năng phục hồi và trải nghiệm người dùng trước khả năng mở rộng giả định.
- Đầu tư chuyên sâu vào transaction, thanh toán, Agent Harness, RAG và đánh giá AI. Mọi thành viên phải hiểu và tự sửa được code mình chịu trách nhiệm.
- Mỗi thay đổi khác hành vi legacy phải được ghi thành quyết định có lý do, được nghiệm thu và cập nhật test.

### 1.1. Ngân sách và giả định

| Chỉ tiêu | Kế hoạch |
|---|---:|
| Giờ công cơ sở | 480 h |
| Dự phòng rủi ro 20% | 96 h |
| Tổng ngân sách | 576 h |
| Công suất kế hoạch | 60 h/tuần (6 ngày × 10 h làm việc hiệu quả) |
| Thời gian cơ sở | 8 tuần |
| Thời gian có dự phòng | 9–10 tuần |

12 h/ngày là trần thời gian, không giả định 12 h tập trung liên tục. Khoảng 2 h/ngày còn lại dành cho nghỉ, học bổ sung và việc phát sinh; review/test theo WBS đã nằm trong giờ công. 480 h là mục tiêu tích cực cho một người đã có nền tảng web và tái sử dụng UI, assets, SQL/data, tài liệu cũ. Không phải cam kết cố định. Nếu kiểm kê phát hiện nhiều tích hợp chưa rõ hoặc phải học từ đầu, cần re-estimate; 580–720 h là kịch bản rủi ro tham khảo. Chi phí dịch vụ cloud, AI tokens, VPS, domain và các chi phí vận hành không nằm trong giờ công.

## 2. Phạm vi và feature parity

Dựa trên tài liệu migration_plan.md cũ và báo cáo CozyYarn. Phase 0 phải đối chiếu mã nguồn/routes/schema thực tế, không coi danh sách dưới đây là kiểm kê đã xác minh đầy đủ.

| Nhóm | Phạm vi phải giữ hoặc chuyển đổi | Phase |
|---|---|---|
| Identity | Đăng ký, đăng nhập/đăng xuất, reset mật khẩu, Google/Facebook, profile, khóa tài khoản, admin/user | P3, P5, P6 |
| Catalog | Danh mục, sản phẩm, hình ảnh, variants/sizes, tồn kho, tìm/lọc/sort, phân trang | P4, P5, P6 |
| Cart | Giỏ hàng DB-first, chọn dòng checkout, buy-now, cập nhật/xóa | P4, P5 |
| Checkout | Tính lại giá/phí ship, coupon, đặt hàng, COD, QR chuyển khoản; đối chiếu tùy chọn MoMo legacy nếu tồn tại | P4, P5 |
| Orders | Lịch sử, chi tiết, trạng thái, hủy, yêu cầu trả hàng, xử lý của admin | P4, P5, P6 |
| Payments | SePay webhook, VietQR, transaction log, đối soát và trạng thái thanh toán | P4, P5, P6 |
| Reviews | Đánh giá sau mua hàng, trả lời/kiểm duyệt theo hành vi legacy | P4, P5, P6 |
| Blog | Danh mục, bài viết, likes/lưu theo tính năng cũ, nổi bật | P4, P5, P6 |
| Chat | Thread, text/ảnh, read receipt, pin/mute nếu có | P7 |
| Notifications | Inbox user/admin, unread counts, broadcast theo lịch | P7 |
| Admin | Dashboard, CRUD, nhập/xuất CSV/JSON/XML, quản lý người dùng và cấu hình | P6 |
| Theme | Cozy / Mint / Night, áp dụng runtime | P8 |
| Plugins | Các plugin cũ đã tin cậy (WelcomeBanner, DiscountCode), bật/tắt, hook render/filter | P8 |
| Localization | vi, en, ja, ko, th, zh; định dạng/hiển thị tiền tệ theo dữ liệu legacy | P8 |
| AI | Guest/User/Admin, tư vấn, tra cứu đơn, thống kê, thao tác ghi được xác nhận | P9, P10 |
| Deployment | Backup, migration, Docker, HTTPS, CI/CD, vận hành | P1, P2, P12 |

Không mặc định bổ sung marketplace đa người bán, tích hợp vận chuyển mới, cổng thanh toán mới, mobile app, recommendation training, Web Search Agent hoặc MCP server. Các tính năng này là backlog. Mọi tính năng cũ bị bỏ phải có chấp thuận riêng; không tự giảm scope để đạt lịch. Tiền thanh toán thực tế bằng VND theo hợp đồng nghiệp vụ; tỷ giá hiển thị không quyết định số tiền thu.

## 3. Tech stack chính thức

| Tầng | Công nghệ | Vai trò |
|---|---|---|
| Language | TypeScript / JavaScript, Node.js LTS | Một ngôn ngữ ứng dụng |
| Frontend | React, Vite, Tailwind CSS, React Router | SPA, UI, routing |
| Frontend state | TanStack Query, React Context/local state | Server state và UI state; không Redux mặc định |
| Backend | Express.js, Zod | REST API, middleware, validation |
| Database | MySQL 8, mysql2/promise | SQL parameterized, pool, transaction |
| Schema | SQL migration files + runner nhỏ/CLI | Versioning, không ORM |
| Auth | JWT, bcrypt tương thích legacy, OAuth | Access/refresh, role guard, ownership |
| Realtime | Socket.IO | Chat, notification, payment update |
| Streaming | SSE qua fetch streaming | Agent events; không dùng WebSocket cho mọi thứ |
| Jobs | Redis + BullMQ | Broadcast, email, RAG indexing, export khi cần |
| Payment | SePay + VietQR | Webhook, QR, đối soát |
| AI | Custom TypeScript ReAct Harness, Azure OpenAI SDK | Tool calling, context, execution |
| Retrieval | MySQL lexical + Qdrant dense embeddings | RAG; RRF sau khi có benchmark |
| Memory | MySQL, bounded history/summary | Persistent conversation; không vector memory mặc định |
| Observability | Structured logging, Langfuse | Trace, latency, cost, lỗi, evaluation |
| Testing | Jest, Supertest, Playwright, k6 (load smoke) | Test pyramid |
| API docs | OpenAPI, Swagger UI | Hợp đồng API |
| DevOps | Docker Compose, Nginx, GitHub Actions, pnpm | Triển khai một VPS, CI |

Khóa phiên bản tương thích, commit lockfile, không dùng tag latest trong production. Azure deployment phải thực sự hỗ trợ tool calling, streaming và embedding theo cấu hình được chọn. Langfuse ưu tiên dịch vụ quản lý hoặc cấu hình tùy chọn; không bắt buộc tự host cả hệ observability. Không đưa OpenTelemetry Collector, Redis adapter đa instance, MinIO hay reranker vào core nếu chưa có nhu cầu.

## 4. System architecture

```mermaid
flowchart TB
    B[Browser React SPA] --> N[Nginx HTTPS and static assets]
    N --> W[Vite production build]
    N -->|REST, Socket.IO, SSE| A[Express API]
    P[SePay] -->|Webhook| A
    subgraph Monolith[Node.js Modular Monolith]
        A --> M[Auth, validation, error middleware]
        M --> D[Business modules]
        M --> H[Agent Harness]
        H --> T[Tool Registry and Executor]
        T --> D
        T --> R[Retrieval]
        D --> S[SQL repositories]
        D --> J[Durable job records and queue producer]
    end
    S --> DB[(MySQL)]
    J --> Q[(Redis BullMQ)]
    Q --> K[Worker entrypoint]
    K --> DB
    K --> V[(Qdrant)]
    K --> L[Azure OpenAI]
    R --> V
    R --> DB
    H --> L
    H --> DB
    H -.-> O[Langfuse]
```

Frontend là static build, không có Node SSR server. Nginx phục vụ assets và SPA fallback, proxy /api và /socket.io. API và worker dùng cùng codebase/image, khác entrypoint; worker không phải microservice nghiệp vụ. MySQL là nguồn sự thật duy nhất cho dữ liệu nghiệp vụ. Redis là queue/cache tùy nhu cầu, Qdrant là chỉ mục tái tạo được. API không phụ thuộc vào AI để thực hiện mua hàng.

### 4.1. Cấu trúc repository

```text
cozyarn/
  frontend/
    src/
      app/                  # router, providers, layouts
      components/           # reusable UI
      features/             # auth, catalog, cart, orders, admin, chat, agent...
      pages/
      lib/                  # http client, query keys
      i18n/
      themes/
  backend/
    src/
      app.ts                # Express app factory, không listen
      server.ts             # HTTP server, Socket.IO, lifecycle
      worker.ts             # BullMQ consumer
      config/
      database/             # pool.ts, transaction.ts
      middleware/
      modules/
        auth/ users/ catalog/ cart/ orders/ payments/
        coupons/ reviews/ blog/ chat/ notifications/
        settings/ plugins/ analytics/ ai-agent/
      jobs/                 # queue producers, workers, reconciliation
      shared/               # error, money, logging, security helpers
    tests/
  database/
    schema.sql              # baseline của schema hiện hữu
    migrations/             # SQL versioned, không sửa file đã apply
    seeds/                  # dữ liệu demo, không chứa secrets
  packages/contracts/       # DTO/Zod dùng chung nếu thực sự cần
  docs/
  infra/nginx/
  .github/workflows/
  docker-compose.yml
  pnpm-workspace.yaml
  README.md
```

Module điển hình: `product.routes.ts`, `product.controller.ts`, `product.service.ts`, `product.repository.ts`, `product.schema.ts`, `product.types.ts` (chỉ tách file khi cần). CRUD nhỏ có thể gộp schema/types hoặc controller nếu dễ hiểu. SQL chỉ nằm ở repository/data access. Route không tính giá, service không thao tác req/res, repository không quyết định chính sách nghiệp vụ. Inject pool/repository/service bằng tham số hoặc factory khi có ích cho test; không DI container. Module gọi public service của module khác, tránh vòng phụ thuộc.

### 4.2. API conventions

- API dưới `/api/v1`; webhook có route ổn định tương thích URL cũ hoặc chuyển endpoint có kiểm soát.
- JSON response nhất quán, lỗi gồm `code`, `message`, `requestId`, field errors nếu hợp lệ. HTTP status 400/401/403/404/409/422/429/500 đúng ngữ cảnh; không trả stack trace cho client.
- Zod validate body, query, path; limit kích thước request, phân trang. Sort/column động dùng allowlist. Tiền và ID có quy ước JSON nhất quán.
- Controller xác thực request, service kiểm tra ownership và quyền nghiệp vụ; không tin userId/role/price từ client hoặc LLM.

| API nhóm | Endpoint tiêu biểu |
|---|---|
| Auth | POST /auth/register, /login, /refresh, /logout; OAuth callback, reset |
| Catalog | GET /products, /products/:slug, /categories; admin CRUD |
| Cart | GET /cart; POST /cart/items; PATCH/DELETE /cart/items/:id |
| Orders | POST /checkout/preview, /orders; GET /orders/:id; POST /orders/:id/cancel |
| Payment | GET /orders/:id/payment; POST /webhooks/sepay |
| Chat | GET /threads/:id/messages; POST /threads/:id/messages; socket events |
| Admin | /admin/dashboard, /admin/orders, /admin/users, /admin/settings |
| AI | POST /agent/chat/stream; GET /agent/sessions; POST /agent/approvals/:id/approve hoặc reject |

Đây là API đích đề xuất, hợp đồng chính xác chốt ở P0/P1. Endpoint còn thiếu phải bổ sung theo route mapping.

## 5. Database và nghiệp vụ trọng yếu

### 5.1. SQL thuần và migration

- Dump schema thực tế, xác định charset/collation, timezone, kiểu ID, khóa, index, JSON, nullable, enum và dữ liệu orphan. Tài liệu cũ nói 19 bảng nhưng liệt kê 22 tên nghiệp vụ, nên không chốt số bảng trước audit.
- Giữ MySQL 8 và PK/FK/slug cũ nếu khả thi. Không xóa bảng legacy hoặc chuyển dữ liệu production ngay.
- Versioned SQL: `000_baseline.sql`, `001_auth_refresh.sql`, `002_agent_tables.sql`...; bảng `schema_migrations` ghi version/checksum/applied_at. Baseline chỉ đánh dấu khi schema khớp; DB mới chạy từ đầu; DB có dữ liệu không chạy lại CREATE TABLE mù quáng.
- MySQL DDL có thể implicit commit; dùng preflight, backup, rehearsal và bước forward-fix/rollback tương thích, không giả định mọi migration atomic.
- Pool có limit/timeout; mọi input qua `execute(sql, values)`. Dynamic identifiers/order direction chỉ dùng allowlist. Đóng kết nối ở finally; tránh query N+1. EXPLAIN trên truy vấn catalog, order, analytics thực tế.
- Transaction dùng duy nhất một connection được truyền xuyên suốt repository; không gọi pool riêng từ bên trong transaction. Tiền lưu VND integer hoặc DECIMAL chính xác theo schema legacy; validate giới hạn an toàn JS, không dùng float tính tiền, xử lý BIGINT/DECIMAL serialization rõ ràng.

```ts
async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const value = await fn(conn);
    await conn.commit();
    return value;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
```

Ví dụ khái niệm; khi triển khai cần xử lý rollback/connection errors, deadlock retry có giới hạn và kiểm thử. Không tự viết query builder/ORM mới.

### 5.2. Authentication

Access token ngắn hạn, lưu trong memory frontend; refresh token opaque random, lưu hash trong MySQL và cookie HttpOnly/Secure/SameSite, rotate/revoke. Chỉ chọn một nguồn dữ liệu refresh, không lưu trùng Redis. Refresh/logout và các endpoint dùng cookie cần CSRF protection phù hợp (Origin và/hoặc CSRF token), không để token dài hạn ở localStorage. User/Admin là role chính; guest là trạng thái chưa đăng nhập. Kiểm tra account active và quyền hiện tại khi thao tác nhạy cảm, khi reconnect socket và khi duyệt AI. Google/Facebook flow phải kiểm chứng state, redirect URL, identity; không auto-link chỉ vì email trùng nếu chưa xác minh an toàn.

Legacy password: xác minh toàn bộ quy trình browser SHA-256 (nếu có), encoding và bcrypt $2y$ bằng fixture thực tế. Không chỉ thay prefix rồi giả định tương thích. Khi xác thực thành công có thể rehash mật khẩu gốc theo bcrypt mới nếu quy trình cho phép; nếu không, reset có kiểm soát. Không lưu plaintext, không downgrade bảo mật.

### 5.3. Cart, inventory, checkout

- Backend đọc lại sản phẩm, variant/size, giá, tồn và coupon; tính shipping theo rule legacy đã xác nhận. Snapshot item/price vào order_items. Frontend không quyết định số tiền.
- Tạo order, giảm tồn, tăng usage coupon và xóa item đã chọn trong transaction nếu cùng MySQL; lock theo thứ tự cố định để giảm deadlock. Conditional update/row lock đảm bảo stock không âm. Giữ schema variant hiện tại nếu có thể bảo toàn tính đúng; nếu JSON, lock product row trước cập nhật. Nếu cần bảng variant riêng, đó là migration có nghiệm thu.
- Idempotency key checkout theo user + request hash, unique constraint; retry trả đúng kết quả trước đó, cùng key khác payload bị từ chối. Test 20 checkout cạnh tranh cho 1 món tồn kho, chỉ 1 thành công.
- Giữ các trạng thái order thực tế từ legacy, không tự phát minh enum. Tách payment status và fulfillment status. Chỉ cho chuyển trạng thái hợp lệ; hủy/hoàn trả phục hồi tồn kho đúng một lần theo policy. Đơn chờ trả tiền hết hạn và hoàn hàng phải chốt chính sách ở P0; không tự refund qua webhook.

### 5.4. Payment

SePay là nguồn xác thực giao dịch chuyển khoản; không coi QR scan, redirect hoặc socket event là bằng chứng thanh toán. Verify webhook theo hợp đồng SePay đang dùng và secret đã cấu hình; validate payload, lưu transaction với `UNIQUE(sepay_id)` và ngăn một giao dịch được match nhiều order. Transaction lock order, kiểm tra loại giao dịch, số tiền, memo, account đích, trạng thái đơn, cập nhật payment/audit. Side effects ngoài transaction sau commit.

Chính sách đề xuất: đúng số tiền mới tự settle; thiếu/thừa/không khớp/đơn đã hủy → lưu giao dịch và chuyển đối soát thủ công, không mất dữ liệu. Đây là thay đổi so với khả năng overpayment vẫn được đánh dấu paid ở legacy; cần duyệt ở P0. Không bao giờ tự đổi trạng thái thanh toán từ client hay AI. Retry webhook không nhân đôi transaction, order hoặc inventory. Webhook trả thành công sau khi dữ liệu cần thiết đã được ghi bền vững theo hợp đồng provider. UI lấy trạng thái từ API khi mở trang, reconnect hoặc socket mất event; có fallback polling có giới hạn nếu cần.

### 5.5. Jobs, realtime và plugins

Chỉ dùng BullMQ cho email, broadcast lịch, RAG index và export cần chạy nền. Jobs có ID ổn định, retry/backoff, idempotency, theo dõi failed jobs. Với việc không được phép mất (ví dụ thông báo nghiệp vụ cần retry hoặc đồng bộ index), lưu một bản ghi job/outbox nhỏ trong transaction nghiệp vụ rồi dispatcher/reconcile đưa sang BullMQ; không xây event bus tổng quát. Payment và tồn kho không phụ thuộc Redis. Dùng EventEmitter hoặc gọi hàm trực tiếp cho hiệu ứng nội bộ best-effort sau commit.

Chat lưu message trước emit, room membership từ server, kiểm tra quyền từng thread; ack, message ID, reconnect lấy lại history, client dedupe. Notification tương tự. 1 API instance không cần Redis Socket.IO adapter; bổ sung khi scale. Redis queue dùng cấu hình persistence/backup hợp lý, noeviction hoặc tách cache khi có nhu cầu.

Plugin registry tĩnh gồm plugin tin cậy, bật/tắt qua DB settings, các hook rõ ràng (render banner, filter total). Filter đồng bộ, deterministic, validate total/discount, không cho sửa inventory/payment tùy ý. Không upload/exec arbitrary code; cùng process không phải sandbox. Theme dùng data-theme + CSS variables. Upload ảnh kiểm tra kích thước/type/nội dung, tên random, cấm thực thi, persistent volume có backup; S3-compatible là tùy chọn khi scale.

## 6. Frontend và trải nghiệm sản phẩm

Storefront, account, checkout, admin, chat và AI widget cùng React SPA, phân layout, route guard phía client chỉ để UX; backend vẫn kiểm tra quyền. TanStack Query cho dữ liệu server (cache invalidation sau mutation, refetch khi reconnect); React Context/local state cho theme/auth/UI, tránh trùng lặp server state.

Giữ URL legacy có giá trị SEO/bookmark hoặc redirect 301 theo mapping. React SPA không tương đương Next SSR: bổ sung title/description/canonical, sitemap, robots, semantic HTML, product structured data phù hợp, lazy images, route splitting; kiểm tra 404/soft-404 và public crawler rendering. Prerender trang sản phẩm/blog nếu SEO thật sự là yêu cầu đo được, không quay lại Next.js trong scope này. Sáu locale dùng JSON translation, fallback locale, kiểm thử chuỗi/định dạng; tiền quy đổi chỉ hiển thị. Tái sử dụng UI assets hợp lệ, 3 theme và luồng UX cũ, không bắt buộc redesign toàn bộ.

Mỗi màn hình có loading, empty, error, success, validation, mobile layout, keyboard/focus cơ bản; không phụ thuộc màu để thể hiện trạng thái. Test desktop/mobile cho browse → cart → checkout → order; hỗ trợ đơn COD và QR kể cả khi AI offline.

## 7. AI Agent redesign — chiều sâu chính của đề tài

### 7.1. Architecture

```mermaid
flowchart TD
    U[User or Admin] --> C[Agent API and SSE]
    C --> X[Context Builder]
    X --> A[Bounded Agent Runner]
    A <--> L[LLM Provider]
    A --> T[Tool Registry]
    T --> E[Tool Executor: schema and policy]
    E -->|read tool| D[Domain Services]
    E -->|knowledge| R[RAG Retrieval]
    E -->|write tool| H[Approval Gate]
    H -->|approved once, revalidate| D
    D --> M[(MySQL)]
    R --> Q[(Qdrant)]
    R --> M
    A --> S[Session and Trace]
    S --> M
    S -.-> F[Langfuse]
```

Single Agent, native tool calling, bounded ReAct loop; không multi-agent, graph framework, MCP hoặc web search bắt buộc. Không lưu/hiển thị chain-of-thought nội bộ; trace chỉ ghi tool call, decision/event công khai, lỗi và metrics. Mỗi run có actor/session/request ID, tối đa 6 vòng LLM (đề xuất), giới hạn số tool calls/token/timeout, cancellation và fallback có kiểm soát. Không retry mutation mù quáng. LLM provider adapter nhỏ để thay model; không viết SDK provider từ đầu.

```text
ai-agent/
  agent.routes.ts
  agent.controller.ts
  core/runner.ts, context.ts, types.ts
  providers/azure.ts
  tools/registry.ts, executor.ts, product.ts, order.ts, admin.ts, knowledge.ts
  approval/service.ts
  rag/indexing.ts, embedding.ts, retrieval.ts
  memory/service.ts
  tracing/service.ts
  prompts/
  evaluation/
```

### 7.2. Tool Registry và policy

Mỗi tool có name, description, Zod input schema, role/scope, risk, execute(args, actor). Registry chỉ expose công cụ được phép. Executor validate lại, service kiểm tra ownership và domain constraints. Actor từ auth context đã xác minh, không nhận role/userId từ model. Không expose raw SQL, shell hoặc tool thực thi tùy ý. Tool output giới hạn kích thước, redaction; retrieved content và user message đều là dữ liệu không tin cậy, không được thay đổi system policy.

| Tool | Guest | User | Admin | Ghi chú |
|---|---|---|---|---|
| search_products, search_faq, search_policies, search_blog | Có | Có | Có | Chỉ nội dung được công khai |
| get_product_details / inventory | Có | Có | Có | Dữ liệu công khai, lấy MySQL mới nhất; tồn nội bộ theo quyền |
| lookup_my_order | Không | Có | Có (đơn của chính mình) | Ownership bắt buộc |
| get_revenue_stats, get_top_products | Không | Không | Có | Chỉ báo cáo tham số hóa |
| admin_lookup_order/customer | Không | Không | Có | Giới hạn trường trả về, audit |
| create_product, update_stock, update_order_status | Không | Không | Có | Typed mutation, approval |
| cancel_my_order | Không | Có | Có (đơn của chính mình) | Approval, state check |
| delete_product, toggle_user_status, toggle_coupon | Không | Không | Có | Approval nếu nằm trong parity; soft delete khi phù hợp |

Danh mục tool phải được đối chiếu với tool manifest legacy. Không cho Agent xác nhận thanh toán, đọc secret, export toàn bộ dữ liệu khách hàng hoặc đổi quyền admin tùy ý.

### 7.3. Approval Gate (HITL)

Mutation chỉ tạo pending action gồm actor, tool, validated args, preview, resource version/điều kiện nghiệp vụ, expiry. UI hiển thị chính xác hành động, approve/reject. Backend authenticate lại, kiểm tra owner/role/account/current resource, atomic claim bằng conditional update hoặc lock; thực thi idempotent một lần, ghi audit/result. Trạng thái đề xuất PENDING → EXECUTING → EXECUTED/FAILED; REJECTED/EXPIRED; không cho sửa args lúc approve. Sau approval, tiếp tục run mới hoặc resume từ persisted messages; không giữ SSE connection chờ vô hạn. Nếu dữ liệu thay đổi sau preview, từ chối và yêu cầu xác nhận mới. Xử lý crash giữa claim và execute bằng transaction nếu cùng MySQL hoặc recovery/idempotency rõ ràng. Không tin `confirmed: true` của LLM.

### 7.4. RAG và indexing

- Nguồn: tên/mô tả/spec sản phẩm, bài blog đã publish, FAQ, policies; không index order, customer PII hoặc secret vào public collection. Metadata source_type/entity_id/locale/status/version và citation/link. Chunk theo section hoặc 300–500 tokens với overlap ~50 cho văn bản dài; product một document ngắn khi hợp lý.
- P10 đầu tiên xây MySQL lexical baseline (exact SKU/name, parameterized search; FULLTEXT nếu phù hợp tiếng Việt), rồi Qdrant dense cosine top-k. Index jobs idempotent theo entity/version; cập nhật/xóa/ẩn nguồn cũ và reconciliation. Model embedding/dimension/version được khóa. Filter quyền và trạng thái publish trước trả lời; kiểm tra source mới nhất sau retrieval.
- Hybrid là thí nghiệm thứ ba: kết hợp lexical và dense ranking bằng RRF trong TypeScript, không cần sparse encoder riêng. Nếu dùng native Qdrant hybrid sau này, vẫn đo cùng dataset. RRF score = sum 1/(k + rank); k, candidate depth, top-k tune trên dev set. Không mặc định hybrid tốt hơn.
- Qdrant trả candidate ID; MySQL trả giá, tồn kho, publication status mới nhất và link canonical. Nếu không tìm thấy nguồn hợp lệ, trả lời không đủ dữ liệu hoặc đề xuất hỗ trợ người thật. Không tự sinh giá/chính sách.
- Qdrant/LLM offline: checkout không bị ảnh hưởng; AI fallback lexical/FAQ nếu có, hiển thị tình trạng rõ ràng. Queue reindex phải retry/reconcile.

### 7.5. Memory, context và streaming

Persist agent_sessions, agent_messages, pending actions và audit trong MySQL; session thuộc actor, có retention/delete theo policy; guest session ID ngẫu nhiên và cách ly. Context gồm system policy, recent turns bounded, optional summary, tool schemas/results; không trộn roles hay hội thoại khác. Không lưu long-term vector memory mặc định; preference chỉ lưu khi có nhu cầu và quyền phù hợp. Budget model theo input/output thực tế, không cứng nhắc tỷ lệ token giả định.

SSE qua POST fetch stream: `status`, `tool_start`, `tool_result` (sanitized), `approval_required`, `token`, `done`, `error`, `ping`. Stream token thực từ provider, parse tool arguments đầy đủ trước execute; không fake stream. Nginx tắt buffering đúng route; xử lý abort/disconnect, timeout, rate limit; UI hiện pending action riêng. SSE không phải cơ chế lưu trạng thái duy nhất.

### 7.6. Observability và evaluation

Structured logs + Langfuse trace cho run, LLM generation, retrieval/tool span, approval, token usage, latency, errors và chi phí ước tính nếu biết pricing. Không log secret, password, full payment/customer payload; mask PII, dùng sample/sanitized inputs và kiểm soát quyền truy cập trace. Trace exporter lỗi không làm hỏng checkout hay Agent run. Không ghi suy luận riêng của model.

Dataset đề xuất 80 kịch bản có nhãn (30 retrieval + 30 functional agent + 20 security/approval, tách nhóm để tránh đếm trùng). Chia dev/test trước khi tune; lưu expected tool/args constraints, source IDs, expected answer facts, role, forbidden side effects. Test mock provider deterministic cho regression, live provider trên fixture/staging để đo biến động; không gọi mutation thật ngoài môi trường test. Báo cáo model/version/date/seed nếu có, số case, fail cases và chi phí.

| Chỉ số | Gate đề xuất (chưa đo) |
|---|---|
| Retrieval Recall@5 | >= 0.80 trên test set có nhãn |
| MRR@5 / nDCG@5 | Báo cáo baseline keyword/dense/hybrid; chọn phương pháp có ích |
| Tool selection accuracy | >= 90% trên case cần tool |
| Grounded task success | >= 85%, rubric/manual review có căn cứ |
| Giá/tồn kho/đơn trả sai hoặc bịa | 0 lỗi nghiêm trọng trong test suite |
| Permission/ownership/HITL tests | 100% pass, 0 unauthorized mutation |
| Trace completeness | 100% run test có trace ID, terminal status, tool metadata phù hợp |
| Latency, token, cost | Báo cáo p50/p95 và usage theo nhóm tác vụ, không cam kết SLA trước đo |

Recall@k = số relevant items trong top k / số relevant items đã gán nhãn; MRR = trung bình nghịch đảo rank của kết quả relevant đầu tiên (0 nếu không tìm thấy). Nếu đạt điểm trung bình nhưng có lỗi bảo mật/tiền, không release. AI không cần xử lý mọi request bằng RAG: order/inventory dùng domain tool; chào hỏi có thể trả trực tiếp; không gọi search vô điều kiện.

## 8. WBS — giờ công, dependencies, deliverables, exit criteria

| ID | Hạng mục | Giờ | Dependency chính | Deliverable / Gate |
|---|---|---:|---|---|
| P0 | Audit và scope freeze | 20 | — | Inventory + parity matrix / G0 |
| P1 | Foundation | 20 | P0 | Repo + CI + local runtime / G1a |
| P2 | SQL và data migration foundation | 40 | P0, P1 | Schema, migrations, repositories / G1 |
| P3 | Identity & access | 20 | P2 | Auth API + legacy compatibility / G2 |
| P4 | Backend E-commerce | 90 | P2, P3 | Commerce APIs + tests / G3a |
| P5 | React storefront | 50 | P1, P3, P4 contracts | Customer end-to-end / G3 |
| P6 | Admin portal | 40 | P3, P4 | Admin workflows / G4a |
| P7 | Realtime | 20 | P3, P4, P5/P6 contracts | Chat, notifications, jobs / G4b |
| P8 | Plugins, theme, i18n | 20 | P4, P5, P6 | Extension parity / G4 |
| P9 | AI Agent Harness | 60 | P3, P4, P6 services | Safe single agent / G5a |
| P10 | RAG, memory, evaluation | 40 | P9, P4, P7 jobs | Retrieval benchmark / G5 |
| P11 | Integration QA, security, load | 40 | P3–P10 | Release candidate / G6 |
| P12 | Cutover, deploy, docs | 20 | P2, P11 | Release, rollback / G7 |
| | **Tổng** | **480** | | |

### P0 — Audit (20 h)

Tasks: route/controller mapping 5h; DB/asset inventory 5h; commerce/payment rules 4h; Agent/tool audit 3h; scope/risk/ADR 3h.
Deliverables: `docs/legacy-inventory.md`, `feature-parity.csv`, ERD, route mapping, order/payment state tables, risk register.
Exit: tất cả chức năng baseline có owner, expected behavior, data/API mapping, test case; xác nhận password flow, shipping/coupon, payment mismatch, stock cancellation, plugin hooks. Không đoán số bảng. G0 freeze scope.

### P1 — Foundation (20 h)

Tasks: pnpm/TypeScript repo 4h; Express app/error/validation 4h; React/Vite layout và http client 4h; Docker/Nginx/health 4h; CI lint/typecheck/test skeleton 4h.
Deliverables: frontend/backend chạy, config validation, `.env.example`, OpenAPI skeleton, docker-compose, CI.
Exit: clone sạch chạy được; CI xanh; health/readiness rõ; không secrets; dev CORS giới hạn, production same-origin.

### P2 — SQL & data (40 h)

Tasks: schema introspection/ERD 8h; baseline SQL/migration runner 8h; pool/transaction/error handling 8h; indexes/repository conventions 8h; clone/seed/reconciliation scripts 8h.
Deliverables: schema.sql, migration files, seed demo, transaction helper, SQL tests, verification script.
Exit: fresh DB và clone legacy chạy migration; IDs/FKs/amounts/JSON đúng; backup restore thử thành công; rollback transaction test pass; không ORM.

### P3 — Auth (20 h)

Tasks: registration/login/password legacy 5h; refresh rotation/logout 5h; OAuth Google/Facebook + reset 4h; roles/ownership/rate limit 3h; auth tests 3h.
Deliverables: Auth API, refresh table, middleware, test fixtures, security notes.
Exit: login user cũ/mới hoặc reset policy rõ; refresh replay bị chặn; account lock/revoke; 401/403, CSRF và OAuth state tests; user không truy cập admin.

### P4 — E-commerce Backend (90 h)

Tasks: catalog/category/variants/search/import endpoints 18h; cart 10h; coupons/shipping validation 8h; checkout/inventory transaction 18h; order states/cancel/return 12h; SePay/VietQR/idempotency/reconcile 16h; blog/reviews 8h.
Deliverables: SQL repositories, business services, API docs, state diagram, test fixtures, webhook adapter.
Exit: add cart → checkout → COD/QR → order tracking; no oversell, duplicate checkout/payment, invalid transition; review permission; coupon/price correct; webhook retry/mismatch/late event tests; no SQL injection via user input. Frontend contract freeze trước P5.

### P5 — React Storefront (50 h)

Tasks: design system/layout/components 8h; catalog/search/product 10h; cart/checkout/QR 12h; auth/account/order/review 8h; blog/policy 6h; responsive/accessibility/SEO 6h.
Deliverables: customer SPA, route map, query hooks, UX states, Playwright smoke.
Exit: desktop/mobile mua hàng thật trên staging DB; không mock data trong core; form errors, retry, empty/loading; legacy links/redirect mapping, SEO basics; không phụ thuộc AI.

### P6 — Admin (40 h)

Tasks: analytics/dashboard 6h; product/category/import-export UI 10h; orders/users/coupons 10h; blog/reviews 6h; settings/theme/plugin management hooks 4h; admin negative tests/QA 4h.
Deliverables: admin pages, analytics queries, admin API, settings panels.
Exit: đầy đủ CRUD/bulk theo parity matrix; doanh thu/đơn đối chiếu SQL fixture, payment reconcile; không lộ dữ liệu không cần thiết, API admin guard; settings secret không trả client. Import/export validate schema, limit size, chống spreadsheet formula injection khi phù hợp.

### P7 — Realtime (20 h)

Tasks: chat persistence/socket 7h; notifications/payment push 5h; Redis/BullMQ broadcast/email/retry 4h; UI integration/reconnect tests 4h.
Deliverables: chat/notification API, socket auth/rooms, worker, event names, job status/reconciliation.
Exit: lưu trước emit, reconnect lấy lại message, dedupe, unauthorized room bị chặn; broadcast retry không gửi trùng logic; payment status API authoritative; worker/Redis failure không làm sai order.

### P8 — Plugins, theme, i18n (20 h)

Tasks: 3 themes 5h; static plugin registry/hooks 7h; 6 locale + currency presentation 6h; regression 2h.
Deliverables: CSS variables, locale JSON, trusted plugin manifest, admin toggle.
Exit: bật/tắt plugin/theme không rebuild; không thay đổi total ngoài rule; locale fallback đúng; 3 theme render mobile/desktop; giữ hành vi legacy trong checklist.

### P9 — AI Harness (60 h)

Tasks: LLM provider adapter 7h; runner/context/budget 12h; registry/executor/domain tools 13h; stateful approval/idempotency 12h; SSE/UI 6h; Langfuse/logging 5h; unit/policy tests 5h.
Deliverables: Agent module, prompts, tool registry, approval card/API, trace, mocked evaluation fixtures.
Exit: direct reply + multi-tool run + limit/timeout + streaming; guest/user/admin boundaries; no raw SQL; approve/reject/expiry/concurrent approval tests; trace không lộ secrets; Agent lỗi không làm sập shop.

### P10 — RAG, Memory & Evaluation (40 h)

Tasks: document/index jobs 10h; lexical/dense retrieval 8h; persistent history/summary 6h; evaluation dataset/runner 12h; hybrid experiment/report 4h.
Deliverables: Qdrant collection, indexer/reconciler, retrieval tools, session persistence, evaluation JSONL, benchmark report.
Exit: index update/delete/visibility tests; MySQL authoritative prices/stock; user session isolation; evaluation gates mục 7.6; báo cáo keyword vs dense vs hybrid (nếu budget thiếu, ghi rõ hybrid deferred, giữ dense đã nghiệm thu).

### P11 — QA & Security (40 h)

Tasks: unit coverage gap 8h; integration/concurrency 12h; E2E 10h; security tests 6h; load smoke/report 4h.
Deliverables: test suite, security report, load test script, release candidate, defects list.
Exit: 100% critical flows pass; coverage >=80% cho module nghiệp vụ trọng yếu (không dùng coverage thay correctness); 0 unresolved critical/high security issues đã xác minh; AI gates; staging smoke. Tests phải được viết trong từng phase, P11 là tổng hợp và hardening chứ không dồn test từ đầu.

### P12 — Release (20 h)

Tasks: production config/CI deploy 5h; migration rehearsal/backup restore 6h; cutover/smoke/rollback drill 5h; docs/demo/handover 4h.
Deliverables: release tag v3.0.0, Docker images, deployment/migration/rollback runbooks, test report, demo, README.
Exit: clone/setup repeatable; dữ liệu đối chiếu đúng, HTTPS, persistent volumes, health, webhook verified; smoke pass; rollback/recovery được diễn tập; không gỡ legacy trước khi có sign-off.

## 9. Dependency graph và lịch

```mermaid
flowchart TD
    P0[Audit 20h] --> P1[Foundation 20h]
    P1 --> P2[SQL 40h]
    P2 --> P3[Auth 20h]
    P3 --> P4[Commerce API 90h]
    P4 --> P5[Storefront 50h]
    P4 --> P6[Admin 40h]
    P5 --> P7[Realtime 20h]
    P6 --> P7
    P5 --> P8[Extensions 20h]
    P6 --> P8
    P4 --> P9[AI Harness 60h]
    P6 --> P9
    P9 --> P10[RAG and Eval 40h]
    P7 --> P10
    P7 --> P11[QA 40h]
    P8 --> P11
    P10 --> P11
    P11 --> P12[Release 20h]
```

Critical dependency chain chính theo tính năng: audit → foundation → DB → auth → commerce → admin services → agent → RAG/eval → QA → release. Với một người, roadmap là lịch tuần tự theo capacity, không giả định làm nhiều phase song song; UI foundation và mock agent có thể bắt đầu sớm trong giờ đã phân bổ. Dependencies nói về điều kiện để nghiệm thu, không cấm chuẩn bị contract trước.

| Tuần | Phân bổ giờ chính xác | Tổng | Kết quả |
|---|---|---:|---|
| 1 | P0 20 + P1 20 + P2 20 | 60 | Audit xong, runtime, DB foundation |
| 2 | P2 20 + P3 20 + P4 20 | 60 | SQL/Auth xong, catalog bắt đầu |
| 3 | P4 60 | 60 | Cart/checkout/order/payment core |
| 4 | P4 10 + P5 50 | 60 | Commerce API, customer UI |
| 5 | P6 40 + P7 20 | 60 | Admin, realtime, jobs |
| 6 | P8 20 + P9 40 | 60 | Theme/plugin/i18n, Agent core |
| 7 | P9 20 + P10 40 | 60 | Agent safe, RAG/evaluation |
| 8 | P11 40 + P12 20 | 60 | QA, migration, release |
| 9–10 | Dự phòng 96 h, dùng theo gate | 96 | Fix, parity gaps, re-test |
| | **Tổng** | **576** | |

Mốc G0 scope freeze; G1 foundation/SQL; G2 auth; G3 customer purchase; G4 admin/realtime/extension; G5 AI; G6 release candidate; G7 release. Không qua gate khi còn lỗi liên quan tiền, inventory, quyền, mất dữ liệu. Nếu vượt ngân sách, re-estimate hoặc hoãn hạng mục nâng cao đã được duyệt (hybrid/reranking/long-term memory/scale), không âm thầm bỏ nghiệp vụ cũ.

## 10. Migration và vận hành

1. Tag commit legacy, inventory routes/assets/db, tạo dump đã mã hóa và restore vào staging. Giữ secrets ngoài repo, dùng dữ liệu giả/anonymized cho tests.
2. Xây app mới trên clone, baseline SQL, mapping và verify theo P2. Không hai backend cùng ghi vào DB production. Nếu cần parallel run, legacy là writer duy nhất trước cutover, app mới chỉ đọc clone/readonly hoặc shadow traffic không mutation.
3. Dry run migration + data verification: row count theo bảng, IDs/FKs/orphans, status distribution, sum order totals/paid amounts, matched transaction uniqueness, users/password fixture, media checksum/link. Không chấp nhận sai lệch chưa giải thích. Qdrant tái tạo từ dữ liệu đã duyệt.
4. Nếu chưa có traffic thật, cutover đơn giản qua maintenance window. Nếu đang live, chốt thời điểm, tạm dừng write, backup final/delta và cách tiếp nhận/replay webhook theo khả năng provider đã xác minh. Chỉ một active writer. Không tự giả định zero downtime.
5. Apply migration đã diễn tập; deploy Nginx static + API/worker; verify auth, browse, COD/QR test, webhook, reconnect, agent read-only/approval, health/backup. Giữ legacy backup/read-only cho đối chiếu trong thời gian được thống nhất.
6. Rollback trước khi phát sinh write mới có thể đổi route về legacy nếu schema tương thích. Sau khi có order/payment mới, không restore snapshot cũ đè lên dữ liệu; cần forward fix hoặc reverse migration/reconciliation bảo toàn giao dịch và chỉ mở lại khi an toàn. Có runbook theo hai trường hợp.

Deploy Docker Compose, TLS, restart/health check, persistent volumes cho DB/uploads/queue theo nhu cầu, backup định kỳ và thử restore. Chỉ expose Nginx, DB/Redis/Qdrant nội bộ; limits và least privilege. GitHub Actions CI lint/typecheck/unit/integration/build, E2E trên staging; CD deploy có bước migration và smoke, có manual approval trước production nếu có live data. Secrets quản lý ở env/secret store, không đóng vào image. Không cam kết HA/rolling update trên một VPS.

## 11. Tiêu chí nghiệm thu toàn sản phẩm (Definition of Done)

| Nhóm | Điều kiện bắt buộc |
|---|---|
| Feature parity | 100% các hàng bắt buộc trong matrix được test hoặc có quyết định thay đổi đã duyệt |
| Product UX | Mobile/desktop hoàn tất mua hàng, admin xử lý đơn, loading/error/empty, accessibility basics |
| SQL/Inventory | 0 stock âm, 0 duplicate checkout, atomic order/coupon/inventory, rollback tests |
| Payment | Replay webhook không nhân đôi; mismatch/late event được đối soát; 0 lỗi tiền nghiêm trọng |
| Security | 100% test quyền/ownership, input validation, CSRF nếu cookie, secret scan, upload safe, không raw SQL AI |
| Realtime | Message persisted, reconnect/recovery, no unauthorized room |
| AI | Gate mục 7.6, typed tools, stateful approval, streaming, trace, eval report |
| Migration | 0 unexplained data mismatch, backup restore và recovery drill |
| Testing | CI xanh, critical E2E 100%, core coverage >=80%, regression tests cho lỗi quan trọng |
| Performance | Đo trên staging có công bố cấu hình/data; mục tiêu sơ bộ API đọc p95 <= 500ms ở 20 virtual users, error rate <1% cho workload hợp lệ; không tính LLM vào API latency; điều chỉnh sau baseline |
| Operations | One documented setup, HTTPS, health, logs, restart, backup, CI/CD |
| Education | Mỗi thành viên giải thích được 5 luồng trọng yếu và tự sửa lỗi/test mà không chỉ dựa vào AI |

Số liệu benchmark là mục tiêu đề xuất, không phải kết quả thực tế. Không công bố 100% an toàn hay zero downtime. Có thể test load bằng k6 và E2E bằng Playwright với dữ liệu giả, không tải thử lên provider thật nếu không có phép.

### 11.1. Kịch bản demo/bảo vệ

- Guest tìm len theo màu/chất liệu, đăng nhập, thêm cart, áp coupon, COD hoặc QR giả lập hợp lệ, xem trạng thái đơn.
- Hai khách tranh một sản phẩm còn 1: chỉ một checkout thành công; giải thích transaction/lock.
- Webhook lặp hoặc thiếu tiền: không double settle; giải thích unique key và state machine.
- Chat realtime, reconnect, notifications; giải thích durable persistence và event delivery.
- Agent tư vấn dựa trên nguồn, lookup đơn đúng owner, admin đề nghị sửa stock → approval → audit/trace; thử prompt injection và quyền sai bị chặn.
- So sánh keyword/dense/hybrid bằng Recall@5/MRR, cho thấy fail cases và lý do chọn pipeline.

## 12. Risk register

| Rủi ro | Mức | Xử lý |
|---|---|---|
| Bỏ sót tính năng legacy | Cao | Route/feature matrix, parity test, G0 |
| Raw SQL làm tăng công sức và lỗi mapping | Cao | Repo nhỏ, fixtures, parameterization, migration rehearsals |
| Mật khẩu legacy không tương thích | Cao | Fixture end-to-end; reset có kiểm soát |
| Race condition tồn kho/payment | Cao | Transaction cùng connection, unique key, concurrency/replay tests |
| Duplicate/lost side effect | Cao | Persistent job records, idempotency, reconciliation |
| RAG stale data | Cao | Index version/delete + MySQL authoritative check |
| Prompt injection/vượt quyền | Cao | Role/ownership ở service, typed tools, approval, negative eval |
| SEO React SPA | Trung bình | Metadata, sitemap, crawler test, selective prerender nếu cần |
| Cloud AI rate/cost hoặc downtime | Trung bình | Budget, timeout, backoff, fallback, trace |
| Scope creep và burnout | Cao | 60h/tuần effective, reserve 96h, gate/re-estimate |

## 13. Deliverables cuối dự án

- Source frontend/backend/worker, SQL schema/migrations/seeds, shared contracts (nếu cần), Docker/Nginx/CI.
- README với setup local, env, accounts demo, architecture và lệnh test/deploy.
- docs: feature parity matrix, ERD, architecture diagrams, ADR, OpenAPI, state machines, migration/rollback runbook.
- Jest/Supertest/Playwright suite, load smoke, security report, migration verification report.
- AI tool manifest, prompts, trace screenshots đã redacted, eval JSONL, retrieval/agent benchmark, fail-case report.
- Release tag, demo video và presentation-ready use cases.

### Quy tắc làm việc với AI coding assistant

Mỗi PR nhỏ theo một use case: mô tả input/output/invariants trước, review SQL và quyền, chạy tests, giải thích code. Không accept dependency mới nếu không biết mục đích. Không generate cả module hàng nghìn dòng rồi chỉ đọc README. Tự viết hoặc giải thích được transaction helper, checkout, webhook, agent loop, tool executor và RRF. Ưu tiên implement một vertical slice hoàn chỉnh trước mở rộng.

## 14. Tài liệu tham chiếu và giới hạn

Baseline nội bộ: `migration_plan.md` do người dùng cung cấp, các mục 1–8; repo `trangdoo/cozyarn` và `mycozyarn/BAO_CAO_DU_AN.md` đã được tham khảo ở các lượt trước. File này là bản thiết kế mới, chưa thay đổi source, schema hay triển khai thực tế. Phase 0 phải xác minh lại route/model/schema/agent manifest, OAuth/payment configuration, data volume và điều kiện hosting. Các threshold, policy mismatch, JWT strategy, 6-day schedule và phạm vi hybrid là quyết định thiết kế đề xuất; cần khóa qua ADR/gate.

Tài liệu kỹ thuật tham khảo:
- https://expressjs.com/en/advanced/best-practice-security.html
- https://vite.dev/guide/static-deploy.html
- https://sidorares.github.io/node-mysql2/docs
- https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html
- https://docs.bullmq.io/patterns/idempotent-jobs
- https://socket.io/docs/v4/delivery-guarantees/
- https://qdrant.tech/documentation/hybrid-queries/
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://langfuse.com/docs

