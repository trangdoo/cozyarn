<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Agent\AgentContext;
use App\Services\Agent\AgentLog;
use App\Services\Agent\AgentResponseFormatter;
use App\Services\Agent\Tools\ToolRegistry;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

/**
 * Endpoint nội bộ — FastAPI agent gọi để thực thi tool trên Laravel/DB.
 */
class AgentInternalController extends Controller
{
    public function executeTool(Request $request, ToolRegistry $registry)
    {
        $data = $request->validate([
            'tool'      => 'required|string|max:64',
            'arguments' => 'nullable|array',
            'role'      => 'required|in:guest,user,admin',
            'user_id'   => 'nullable|integer',
            'user_name' => 'nullable|string|max:120',
        ]);

        $user = !empty($data['user_id']) ? User::find($data['user_id']) : null;
        $ctx = new AgentContext($data['role'], $user);

        $tool = $registry->get($data['tool']);
        if (!$tool) {
            AgentLog::info('tool.request', [
                'tool'    => $data['tool'],
                'role'    => $data['role'],
                'user_id' => $data['user_id'] ?? null,
                'ok'      => false,
                'error'   => 'tool_not_found',
            ]);
            return response()->json(['ok' => false, 'error' => "Tool không tồn tại: {$data['tool']}"]);
        }
        if (!$tool->allowedFor($ctx)) {
            AgentLog::info('tool.request', [
                'tool'    => $data['tool'],
                'role'    => $data['role'],
                'user_id' => $data['user_id'] ?? null,
                'ok'      => false,
                'error'   => 'forbidden',
            ]);
            return response()->json(['ok' => false, 'error' => 'Không có quyền dùng tool này với vai trò hiện tại.']);
        }

        AgentLog::info('tool.request', [
            'tool'    => $data['tool'],
            'role'    => $data['role'],
            'user_id' => $data['user_id'] ?? null,
            'args'    => AgentLog::safeArgs($data['arguments'] ?? []),
        ]);

        $result = $tool->execute($data['arguments'] ?? [], $ctx);
        $text = AgentResponseFormatter::fromTool($data['tool'], $result);

        AgentLog::info('tool.response', [
            'tool'    => $data['tool'],
            'role'    => $data['role'],
            'user_id' => $data['user_id'] ?? null,
            'ok'      => (bool) ($result['ok'] ?? false),
            'result'  => AgentLog::preview($text, 200),
            'error'   => $result['error'] ?? null,
        ]);

        return response()->json([
            'ok'     => (bool) ($result['ok'] ?? false),
            'result' => $text,
            'error'  => $result['error'] ?? null,
        ]);
    }
}
