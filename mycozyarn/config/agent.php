<?php

return [
    /*
    | Driver:
    |   fastapi — Python FastAPI + Azure DeepSeek (agent/)
    |   rules   — keyword routing (fallback, không cần API)
    |   openai  — gọi OpenAI trực tiếp từ Laravel
    */
    'driver' => env('AGENT_DRIVER', 'fastapi'),

    /** Hiển thị widget chat AI trên web (user + admin). */
    'enabled' => filter_var(env('AGENT_ENABLED', true), FILTER_VALIDATE_BOOLEAN),

    'fastapi' => [
        'url' => env('AGENT_FASTAPI_URL', 'http://127.0.0.1:8011'),
    ],

    /** Secret dùng chung giữa FastAPI ↔ Laravel (header X-Agent-Secret). */
    'internal_secret' => env('AGENT_INTERNAL_SECRET', 'cozyarn-agent-secret-change-me'),

    'openai' => [
        'api_key'  => env('OPENAI_API_KEY', env('AGENT_API_KEY')),
        'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
        'model'    => env('AGENT_MODEL', 'gpt-4o-mini'),
    ],

    'max_history' => (int) env('AGENT_MAX_HISTORY', 20),

    /** In log agent ra console (terminal php artisan serve). */
    'log_console' => filter_var(env('AGENT_LOG_CONSOLE', true), FILTER_VALIDATE_BOOLEAN),

    'prompts' => [
        'guest' => base_path('agent/prompts/system-guest.md'),
        'user'  => base_path('agent/prompts/system-user.md'),
        'admin' => base_path('agent/prompts/system-admin.md'),
    ],
];
