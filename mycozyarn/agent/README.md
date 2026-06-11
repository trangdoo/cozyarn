# CozyYarn Agent (FastAPI + Azure DeepSeek)

Trợ lý AI hỗ trợ **khách hàng** và **admin** qua widget chat trên website Laravel.

## Kiến trúc

```
Browser → Laravel (POST /agent/chat)
              ↓
         FastAPI agent/ (POST /chat) → Azure DeepSeek
              ↓ tool calls
         Laravel (POST /agent/internal/tools) → DB
```

- **Python (`agent/`)**: LLM, function calling, prompt
- **Laravel (`app/Services/Agent/`)**: thực thi tool, quyền user/admin, session lịch sử chat

## Khả năng

| Vai trò | Task |
|---------|------|
| **User / Guest** | Tư vấn sản phẩm, tìm len theo nhu cầu |
| **User (đăng nhập)** | Tra cứu đơn hàng, trạng thái đơn |
| **Admin** | Tất cả task user + thêm/xóa sản phẩm DB + tra cứu khách hàng |

## Cấu trúc

```
agent/
├── README.md
├── requirements.txt
├── .env.example
├── app/
│   ├── main.py           # FastAPI /chat, /health
│   ├── agent_service.py  # LLM + tool loop
│   ├── azure_client.py   # Azure chat completions
│   └── tool_caller.py    # Gọi Laravel internal tools
├── prompts/
│   ├── system-user.md
│   └── system-admin.md
└── tools/
    └── manifest.json
```

## Cài đặt & chạy

### 1. Python agent

```powershell
cd agent
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Sửa .env: AZURE_API_KEY, AGENT_INTERNAL_SECRET (trùng Laravel)
.\run.ps1
# hoặc thủ công:
# uvicorn app.main:app --host 127.0.0.1 --port 8012 --reload
```

Kiểm tra: `GET http://127.0.0.1:8012/health` · `php artisan agent:health`

> **Không dùng port 8080** — thường bị Docker/Windows chiếm hoặc bị chặn (WinError 10013). Project dùng **8012**.

### 2. Laravel

Trong `.env` gốc:

```env
AGENT_DRIVER=fastapi
AGENT_FASTAPI_URL=http://127.0.0.1:8012
AGENT_INTERNAL_SECRET=cozyarn-agent-secret-change-me
```

```powershell
php artisan serve
```

Nếu FastAPI không chạy, Laravel tự fallback sang driver `rules` (keyword).

## Biến môi trường (agent/.env)

| Biến | Mô tả |
|------|--------|
| `AZURE_ENDPOINT` | Azure AI endpoint |
| `AZURE_API_KEY` | API key Azure |
| `AZURE_DEPLOYMENT` | Tên deployment (DeepSeek-V3-0324) |
| `AZURE_API_VERSION` | API version |
| `LARAVEL_BASE_URL` | URL Laravel (tool callback) |
| `AGENT_INTERNAL_SECRET` | Secret chung với Laravel |

## API

- Laravel `POST /agent/chat` — user/guest
- Laravel `POST /admin/agent/chat` — admin
- FastAPI `POST /chat` — nội bộ (Laravel gọi)
- Laravel `POST /agent/internal/tools` — nội bộ (FastAPI gọi, header `X-Agent-Secret`)

## Ví dụ câu hỏi

**Khách:** "Tư vấn len cotton mềm cho áo len" · "Đơn #12 của tôi đang ở đâu?"

**Admin:** "Tra cứu user email user@cozyarn.vn" · "Xóa sản phẩm slug abc-xyz" · "Thêm sản phẩm: tên Len Merino, danh mục len-soi, giá 89000, tồn 50"

## Logging (INFO — file + console)

Mỗi request/response ghi **file và console** (terminal):

| Phía | File | Console |
|------|------|---------|
| **Python** | `agent/logs/agent.log` | stderr khi chạy `.\run.ps1` / uvicorn |
| **Laravel** | `storage/logs/agent-*.log` | stderr khi chạy `php artisan serve` |

```env
# agent/.env
AGENT_LOG_LEVEL=INFO
AGENT_LOG_CONSOLE=true

# Laravel .env
AGENT_LOG_CONSOLE=true
```

Tắt console: `AGENT_LOG_CONSOLE=false`

Xem file log:

```powershell
Get-Content agent\logs\agent.log -Wait -Tail 30
Get-Content storage\logs\agent-*.log -Wait -Tail 30
```
