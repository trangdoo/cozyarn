<?php

namespace App\Services\Agent;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class AgentStreamResponse
{
    /** @return StreamedResponse */
    public static function stream(Request $request, AgentService $agent, AgentContext $ctx, int $maxLen = 2000)
    {
        $data = $request->validate([
            'message' => 'required|string|max:' . $maxLen,
        ]);

        $message = trim($data['message']);

        AgentLog::info('chat.stream.request', array_merge(AgentLog::contextMeta($ctx), [
            'message' => AgentLog::preview($message),
        ]));

        // Giải phóng session lock — nếu không, SSE bị buffer đến khi stream kết thúc.
        if ($request->hasSession()) {
            $request->session()->save();
        }

        return response()->stream(
            function () use ($agent, $message, $ctx) {
                self::prepareOutput();
                try {
                    foreach ($agent->chatStream($message, $ctx) as $chunk) {
                        echo $chunk;
                        self::flushOutput();
                    }
                } catch (Throwable $e) {
                    report($e);
                    AgentLog::info('chat.stream.error', array_merge(AgentLog::contextMeta($ctx), [
                        'error' => AgentLog::preview($e->getMessage(), 200),
                    ]));
                    echo AgentSse::event('error', [
                        'message' => 'Không xử lý được yêu cầu. Thử lại sau.',
                    ]);
                    self::flushOutput();
                }
            },
            200,
            self::headers(),
        );
    }

    /** @return array<string, string> */
    public static function headers(): array
    {
        return [
            'Content-Type'      => 'text/event-stream; charset=UTF-8',
            'Cache-Control'     => 'no-cache, no-store, no-transform',
            'Connection'        => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ];
    }

    public static function prepareOutput(): void
    {
        set_time_limit(0);

        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', 'off');
        @ini_set('implicit_flush', '1');

        if (function_exists('apache_setenv')) {
            @apache_setenv('no-gzip', '1');
        }

        while (ob_get_level() > 0) {
            ob_end_flush();
        }
    }

    public static function flushOutput(): void
    {
        if (ob_get_level() > 0) {
            ob_flush();
        }
        flush();
    }
}
