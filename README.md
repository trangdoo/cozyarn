# CozyYarn V3 — AI-Powered Handmade E-Commerce (Plan C)

> **Kiến trúc:** Modular Monolith + Layered Architecture  
> **Tech Stack:** TypeScript, React 19 + Vite + Tailwind CSS v4 + React Router + TanStack Query, Express.js + Zod, MySQL 8 (`mysql2/promise` Raw SQL, không ORM), Redis + BullMQ, Socket.IO, SSE, SePay + VietQR, Custom ReAct AI Agent Harness (Azure OpenAI + Qdrant Hybrid RRF + HITL Approval Gate + Langfuse).  
> **Legacy PHP/Laravel Archive:** nhánh `phptech`

---

## Tài liệu dự án
- Master Plan: [docs/CozyYarn_v3_Plan_C.md](docs/CozyYarn_v3_Plan_C.md)
- Phase 0 Legacy Inventory: [docs/legacy-inventory.md](docs/legacy-inventory.md)
- Feature Parity Matrix: [docs/feature-parity.csv](docs/feature-parity.csv)
- Architecture Decision Records: [docs/adr-phase0.md](docs/adr-phase0.md)
- Deploy & Rollback Runbook: [docs/runbook-deploy-and-rollback.md](docs/runbook-deploy-and-rollback.md)

## Khởi chạy nhanh (Local Development)

```bash
# 1. Cấu hình biến môi trường
cp .env.example .env

# 2. Cài dependencies cho toàn bộ Monorepo
npm install

# 3. Khởi chạy hạ tầng MySQL 8, Redis 7, Qdrant
docker compose up -d mysql redis qdrant

# 4. Chạy Raw SQL migrations & seed dữ liệu mẫu
npm run db:migrate
npm run db:seed

# 5. Chạy 3 tiến trình dev (3 terminal)
npm run dev:backend    # Express API + Socket.IO + Swagger UI (http://localhost:4000/api/v1/docs)
npm run dev:worker     # BullMQ Worker & Outbox Dispatcher
npm run dev:frontend   # React + Vite SPA (http://localhost:5173)
```

## Tài khoản Demo & Mã giảm giá
- **Admin:** `admin@cozyarn.vn` / `admin123456` (truy cập `/admin`)
- **Khách hàng:** `khachhang@cozyarn.vn` / `user123456`
- **Coupons:** `COZY10` (giảm 10% đơn từ 100.000 ₫), `FREESHIP25` (giảm 25.000 ₫)

## Kiểm thử & Triển khai Production

```bash
# Typecheck, Jest/Supertest (10 suites) & Production Build
npm run typecheck
npm run test
npm run build

# Load smoke test (yêu cầu k6)
k6 run tests/load/k6-smoke.js

# Triển khai Docker Compose full stack (Nginx SPA + API + Worker + MySQL + Redis + Qdrant)
docker compose up -d --build
```
