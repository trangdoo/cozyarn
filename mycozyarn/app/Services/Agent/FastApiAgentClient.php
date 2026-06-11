<?php

namespace App\Services\Agent;

use Generator;
use Illuminate\Support\Facades\Http;

class FastApiAgentClient
{
    public function chat(string $message, AgentContext $ctx, array $history): ?array
    {
        $url = rtrim((string) config('agent.fastapi.url', ''), '/');
        if ($url === '') {
            return null;
        }

        $endpoint = "{$url}/chat";
        AgentLog::info('fastapi.request', array_merge(AgentLog::contextMeta($ctx), [
            'endpoint'    => $endpoint,
            'message'     => AgentLog::preview($message),
            'history_len' => count($history),
        ]));

        $started = microtime(true);

        try {
            $res = Http::timeout(90)
                ->acceptJson()
                ->post($endpoint, $this->payload($message, $ctx, $history));

            $ms = round((microtime(true) - $started) * 1000, 1);

            if (!$res->successful()) {
                AgentLog::info('fastapi.response', array_merge(AgentLog::contextMeta($ctx), [
                    'endpoint'    => $endpoint,
                    'ok'          => false,
                    'status'      => $res->status(),
                    'duration_ms' => $ms,
                    'body'        => AgentLog::preview($res->body(), 200),
                ]));
                report(new \RuntimeException('FastAPI agent: ' . $res->body()));
                return null;
            }

            $data = $res->json();
            if (empty($data['reply'])) {
                AgentLog::info('fastapi.response', array_merge(AgentLog::contextMeta($ctx), [
                    'endpoint'    => $endpoint,
                    'ok'          => false,
                    'status'      => $res->status(),
                    'duration_ms' => $ms,
                    'error'       => 'empty reply',
                ]));
                return null;
            }

            AgentLog::info('fastapi.response', array_merge(AgentLog::contextMeta($ctx), [
                'endpoint'    => $endpoint,
                'ok'          => true,
                'status'      => $res->status(),
                'duration_ms' => $ms,
                'tools'       => $data['tools_used'] ?? [],
                'reply'       => AgentLog::preview((string) $data['reply']),
            ]));

            return [
                'reply'      => (string) $data['reply'],
                'tools_used' => $data['tools_used'] ?? [],
            ];
        } catch (\Throwable $e) {
            AgentLog::info('fastapi.error', array_merge(AgentLog::contextMeta($ctx), [
                'endpoint' => $endpoint,
                'error'    => AgentLog::preview($e->getMessage(), 200),
            ]));
            report($e);
            return null;
        }
    }

    /**
     * Proxy SSE từ FastAPI. Generator return: reply string hoặc null.
     *
     * @return Generator<int, string, mixed, ?string>
     */
    public function streamChat(string $message, AgentContext $ctx, array $history): Generator
    {
        $url = rtrim((string) config('agent.fastapi.url', ''), '/');
        if ($url === '') {
            return null;
        }

        $endpoint = "{$url}/chat/stream";
        AgentLog::info('fastapi.stream.request', array_merge(AgentLog::contextMeta($ctx), [
            'endpoint'    => $endpoint,
            'message'     => AgentLog::preview($message),
            'history_len' => count($history),
        ]));

        $started = microtime(true);

        try {
            $response = Http::withOptions(['stream' => true])
                ->timeout(120)
                ->withHeaders(['Accept' => 'text/event-stream'])
                ->post($endpoint, $this->payload($message, $ctx, $history));
        } catch (\Throwable $e) {
            AgentLog::info('fastapi.stream.error', array_merge(AgentLog::contextMeta($ctx), [
                'endpoint' => $endpoint,
                'error'    => AgentLog::preview($e->getMessage(), 200),
            ]));
            report($e);
            return null;
        }

        if (!$response->successful()) {
            $ms = round((microtime(true) - $started) * 1000, 1);
            AgentLog::info('fastapi.stream.response', array_merge(AgentLog::contextMeta($ctx), [
                'endpoint'    => $endpoint,
                'ok'          => false,
                'status'      => $response->status(),
                'duration_ms' => $ms,
                'body'        => AgentLog::preview($response->body(), 200),
            ]));
            report(new \RuntimeException('FastAPI agent stream: ' . $response->body()));
            return null;
        }

        $stream = $response->toPsrResponse()->getBody();
        $buffer = '';
        $reply = null;
        $toolsUsed = [];

        while (!$stream->eof()) {
            $chunk = $stream->read(1024);
            if ($chunk === '') {
                usleep(5000);
                continue;
            }
            yield $chunk;

            $buffer .= $chunk;
            while (($pos = strpos($buffer, "\n\n")) !== false) {
                $block = substr($buffer, 0, $pos);
                $buffer = substr($buffer, $pos + 2);
                $parsed = $this->parseSseBlock($block);
                if (($parsed['event'] ?? '') === 'done') {
                    $data = json_decode($parsed['data'] ?? '{}', true) ?: [];
                    $reply = $data['reply'] ?? $reply;
                    $toolsUsed = $data['tools_used'] ?? $toolsUsed;
                }
            }
        }

        $ms = round((microtime(true) - $started) * 1000, 1);
        AgentLog::info('fastapi.stream.response', array_merge(AgentLog::contextMeta($ctx), [
            'endpoint'    => $endpoint,
            'ok'          => is_string($reply) && $reply !== '',
            'status'      => $response->status(),
            'duration_ms' => $ms,
            'tools'       => $toolsUsed,
            'reply'       => AgentLog::preview(is_string($reply) ? $reply : ''),
        ]));

        return is_string($reply) && $reply !== '' ? $reply : null;
    }

    /** @return array{event?: string, data?: string} */
    private function parseSseBlock(string $block): array
    {
        $event = null;
        $data = null;
        foreach (explode("\n", $block) as $line) {
            if (str_starts_with($line, 'event: ')) {
                $event = substr($line, 7);
            } elseif (str_starts_with($line, 'data: ')) {
                $data = substr($line, 6);
            }
        }
        return array_filter(['event' => $event, 'data' => $data]);
    }

    private function payload(string $message, AgentContext $ctx, array $history): array
    {
        return [
            'role'      => $ctx->role,
            'message'   => $message,
            'history'   => $history,
            'user_id'   => $ctx->userId(),
            'user_name' => $ctx->user?->name,
            'app_url'   => rtrim((string) config('app.url', ''), '/'),
        ];
    }
}
