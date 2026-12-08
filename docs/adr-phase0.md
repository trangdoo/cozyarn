# Architecture Decision Records — Phase 0 (G0 Scope Freeze)

## ADR-001: Chốt Tech Stack Phương án C (React/Vite + Express + MySQL Raw SQL)
- **Trạng thái:** Accepted (theo `docs/CozyYarn_v3_Plan_C.md`)
- **Bối cảnh:** Cần một hệ thống full TypeScript, dễ hiểu, dễ kiểm soát SQL transaction/locking cho đồ án & vận hành thực tế trên 1 VPS.
- **Quyết định:** Dùng React + Vite + Tailwind CSS + React Router + TanStack Query (SPA static build), Express.js + Zod, MySQL 8 với `mysql2/promise` (SQL thuần + versioned SQL migrations), Redis + BullMQ, Socket.IO, SSE, Azure OpenAI + Qdrant + Langfuse. Không dùng ORM (Prisma), Next.js, NestJS hay Python runtime.

## ADR-002: Tương thích mật khẩu Legacy (`SHA-256` + PHP `bcrypt $2y$`)
- **Trạng thái:** Accepted
- **Bối cảnh:** Kiểm kê `ClientPasswordNormalizer.php` cho thấy legacy lưu `bcrypt_$2y(sha256_hex(plaintext))`.
- **Quyết định:** V3 nhận `plaintext` qua HTTPS. Khi login:
  1. Nếu hash bắt đầu bằng `$2b$`/`$2a$`: verify trực tiếp `bcrypt.compare(plaintext, hash)`.
  2. Nếu thất bại hoặc hash bắt đầu bằng `$2y$`: chuẩn hóa `$2y$` → `$2b$` và verify `bcrypt.compare(sha256_hex(plaintext), normalizedHash)`.
  3. Khi verify legacy thành công, tự động rehash `plaintext` bằng `$2b$` (cost 12) và cập nhật `users.password`.

## ADR-003: Chính sách đối soát thanh toán SePay (Exact Match Auto-Settle)
- **Trạng thái:** Proposed for G0 Approval (khác hành vi legacy ở overpayment)
- **Bối cảnh:** Legacy đánh dấu `paid` cả khi `transferAmount > total_amount`.
- **Quyết định:** Chỉ tự động chuyển `payment_status = 'paid'` khi `transferType === 'in'` và `transferAmount === total_amount` cho đơn hợp lệ chưa bị hủy/trả. Mọi trường hợp thiếu tiền, thừa tiền, không khớp mã đơn hoặc đơn đã hủy đều được lưu đầy đủ vào `transactions` kèm trạng thái đối soát thủ công để Admin xử lý.

## ADR-004: Chính sách Trạng thái Đơn hàng & Hoàn tồn kho
- **Trạng thái:** Accepted
- **Quyết định:** Giữ đúng tập trạng thái thực tế (`pending`, `confirmed`, `shipping`, `delivered`, `received`, `cancelled`, `return_requested`, `returned`; alias `placed` → `pending`). Doanh số chính thức chỉ tính khi `status = 'received'`. Tồn kho chỉ hoàn lại đúng 1 lần trong cùng transaction chuyển sang `cancelled` hoặc `returned`.

## ADR-005: Loại bỏ Raw SQL Tool của AI Agent — Chuyển sang Typed Tools + Stateful HITL
- **Trạng thái:** Accepted
- **Bối cảnh:** Tool `sql_query` ở bản Python FastAPI cho phép LLM sinh SQL trực tiếp và phụ thuộc cờ `confirmed: true` trong prompt.
- **Quyết định:** Loại bỏ hoàn toàn `sql_query`. Mọi truy vấn thống kê dùng Typed Analytics Tools (SQL tham số hóa); mọi thao tác ghi tạo bản ghi `agent_pending_actions` (`PENDING → EXECUTING → EXECUTED/FAILED | REJECTED | EXPIRED`), chỉ thực thi khi actor có quyền gọi endpoint `/api/v1/agent/approvals/:id/approve` với atomic claim và kiểm tra lại trạng thái tài nguyên.
