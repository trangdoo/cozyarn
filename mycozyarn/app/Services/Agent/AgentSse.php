<?php

namespace App\Services\Agent;

use Generator;

class AgentSse
{
    public static function event(string $event, array $data): string
    {
        return 'event: ' . $event . "\n"
            . 'data: ' . json_encode($data, JSON_UNESCAPED_UNICODE) . "\n\n";
    }
}
