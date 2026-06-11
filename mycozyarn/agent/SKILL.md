---
name: cozyyarn-agent
description: >-
  CozyYarn in-app AI agent — tư vấn sản phẩm, tra đơn hàng (user), quản lý SP & tra cứu user (admin).
  Dùng khi làm việc với app/Services/Agent, agent/, widget chat, hoặc mở rộng tool agent.
---
# CozyYarn Agent

## Kiến trúc

- **Prompts:** `agent/prompts/system-{user|admin}.md`
- **Tool manifest:** `agent/tools/manifest.json`
- **Runtime:** `app/Services/Agent/AgentService.php`
- **Tools:** `app/Services/Agent/Tools/*` đăng ký trong `ToolRegistry`

## Thêm tool mới

1. Tạo class implements `AgentTool` trong `app/Services/Agent/Tools/`
2. Đăng ký trong `ToolRegistry::boot()`
3. Cập nhật `agent/tools/manifest.json`
4. Nếu admin-only: set `adminOnly(): true`

## Driver

- `AGENT_DRIVER=rules` — keyword routing, không cần API key (demo/production nhẹ)
- `AGENT_DRIVER=openai` — function calling qua OpenAI-compatible API

## Test nhanh

```bash
curl -X POST http://127.0.0.1:8000/agent/chat -H "Content-Type: application/json" -d "{\"message\":\"tư vấn len cotton\"}"
```
