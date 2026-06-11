<?php

namespace App\Services\Agent;

use Illuminate\Support\Facades\Log;

class AgentLog
{
    public static function info(string $event, array $context = []): void
    {
        Log::channel('agent')->info($event, $context);

        if (! config('agent.log_console', true)) {
            return;
        }

        $line = self::formatLine($event, $context);
        if (defined('STDERR') && is_resource(STDERR)) {
            @fwrite(STDERR, $line . PHP_EOL);
        } else {
            error_log($line);
        }
    }

    public static function preview(?string $text, int $max = 160): string
    {
        if ($text === null || $text === '') {
            return '';
        }
        $oneLine = preg_replace('/\s+/u', ' ', trim($text)) ?? $text;
        if (mb_strlen($oneLine) <= $max) {
            return $oneLine;
        }

        return mb_substr($oneLine, 0, $max - 1) . '…';
    }

    /** @param array<string, mixed> $arguments */
    public static function safeArgs(array $arguments): array
    {
        $out = [];
        foreach ($arguments as $key => $val) {
            $k = strtolower((string) $key);
            if (in_array($k, ['password', 'token', 'secret', 'api_key'], true)) {
                $out[$key] = '***';
            } elseif (is_string($val) && mb_strlen($val) > 120) {
                $out[$key] = self::preview($val, 120);
            } else {
                $out[$key] = $val;
            }
        }

        return $out;
    }

    /** Human-readable one line for console (php artisan serve / stderr). */
    public static function formatLine(string $event, array $context = []): string
    {
        $parts = [$event];
        foreach (['role', 'user_id', 'tool', 'endpoint', 'ok', 'status', 'duration_ms', 'message', 'reply', 'driver'] as $key) {
            if (array_key_exists($key, $context) && $context[$key] !== null && $context[$key] !== '') {
                $val = is_array($context[$key]) ? json_encode($context[$key], JSON_UNESCAPED_UNICODE) : $context[$key];
                $parts[] = "{$key}={$val}";
            }
        }

        return '[agent] ' . implode(' ', $parts);
    }

    public static function contextMeta(AgentContext $ctx): array
    {
        return [
            'role'      => $ctx->role,
            'user_id'   => $ctx->userId(),
            'user_name' => $ctx->user?->name,
        ];
    }
}
