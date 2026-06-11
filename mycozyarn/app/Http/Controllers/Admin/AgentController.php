<?php

namespace App\Http\Controllers\Admin;

use App\Services\Agent\AgentLog;
use App\Services\Agent\AgentService;
use App\Services\Agent\AgentStreamResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AgentController extends Controller
{
    public function chat(Request $request, AgentService $agent)
    {
        $data = $request->validate([
            'message' => 'required|string|max:4000',
        ]);

        try {
            $ctx = AgentService::contextFromUser(Auth::user(), adminPanel: true);
            AgentLog::info('chat.request', array_merge(AgentLog::contextMeta($ctx), [
                'message' => AgentLog::preview($data['message']),
                'panel'   => 'admin',
            ]));

            $result = $agent->chat($data['message'], $ctx);

            AgentLog::info('chat.response', array_merge(AgentLog::contextMeta($ctx), [
                'panel' => 'admin',
                'tools' => $result['tools_used'] ?? [],
                'reply' => AgentLog::preview($result['reply'] ?? ''),
            ]));

            return response()->json([
                'ok'         => true,
                'reply'      => $result['reply'],
                'tools_used' => $result['tools_used'] ?? [],
            ]);
        } catch (\Throwable $e) {
            report($e);

            return response()->json([
                'ok'    => false,
                'error' => 'Không xử lý được yêu cầu. Thử lại sau.',
            ], 500);
        }
    }

    public function chatStream(Request $request, AgentService $agent): StreamedResponse
    {
        $ctx = AgentService::contextFromUser(Auth::user(), adminPanel: true);

        return AgentStreamResponse::stream($request, $agent, $ctx, maxLen: 4000);
    }
}
