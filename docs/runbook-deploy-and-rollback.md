# CozyYarn V3 — Deployment, Migration & Rollback Runbook (P12 / G7)

## 1. Preflight & Backup trước khi Cutover
1. Xác nhận nhánh `phptech` đã tag commit legacy (`bd2b9fc`) làm bản đối chiếu.
2. Tạo bản backup MySQL đầy đủ:
   ```bash
   mysqldump --single-transaction --routines --triggers -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" | gzip > cozyarn-pre-cutover-$(date +%Y%m%d-%H%M).sql.gz
   ```
3. Kiểm thử restore bản backup trên database staging trước khi thao tác production.
4. Xác nhận tất cả secrets (`JWT_ACCESS_SECRET`, `SEPAY_API_KEY`, `AZURE_OPENAI_API_KEY`, `DB_PASSWORD`) nằm trong `.env` trên server, **không** đóng gói vào Docker image.

## 2. Quy trình Cutover (Single Active Writer)
1. Bật trang bảo trì tạm thời trên Nginx (tạm dừng ghi vào Laravel cũ).
2. Chạy migration V3 (chỉ thêm bảng mới, không xóa bảng legacy):
   ```bash
   npm run db:migrate
   ```
3. Build & khởi chạy stack Docker Compose V3:
   ```bash
   docker compose up -d --build
   ```
4. Kiểm tra sức khỏe hệ thống:
   - `GET /api/v1/health` → `200 ok`
   - `GET /api/v1/ready` → `200 ready` (`mysql: ok`)
   - Thử đăng nhập tài khoản legacy (xác nhận ADR-002 tự nâng cấp mật khẩu).
   - Thử gửi ping test SePay tới `/webhook/sepay` (Nginx alias → `/api/v1/webhooks/sepay`).
   - Xác nhận AI Agent hoạt động ở chế độ đọc và yêu cầu HITL approval ở thao tác ghi.

## 3. Quy trình Rollback (2 kịch bản theo Plan C mục 10)
- **Kịch bản A — Chưa phát sinh đơn hàng / thanh toán mới sau cutover:**
  1. Dừng container `api` và `worker` V3.
  2. Trỏ lại Nginx upstream về PHP-FPM legacy (`phptech`).
  3. Xác nhận `/login`, `/shop`, `/webhook/sepay` hoạt động bình thường.
- **Kịch bản B — Đã phát sinh đơn hàng / giao dịch SePay mới sau cutover:**
  1. **TUYỆT ĐỐI KHÔNG** restore snapshot cũ đè lên dữ liệu mới (tránh mất giao dịch của khách).
  2. Tạm bật maintenance mode, xuất bảng `orders`, `order_items`, `transactions` mới phát sinh để đối soát.
  3. Thực hiện forward-fix trên V3 hoặc merge giao dịch theo runbook kế toán trước khi mở lại.
