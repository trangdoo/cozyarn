<?php

namespace App\Services\Agent;

use App\Services\Agent\Tools\ToolRegistry;
use Illuminate\Support\Facades\Http;

class LlmClient
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $baseUrl,
        private readonly string $model,
    ) {}

    public static function fromConfig(): ?self
    {
        $key = (string) config('agent.openai.api_key', '');
        if ($key === '') {
            return null;
        }
        return new self(
            $key,
            rtrim((string) config('agent.openai.base_url'), '/'),
            (string) config('agent.openai.model'),
        );
    }

    /**
     * @param  array<int, array{role: string, content?: string, tool_calls?: mixed}>  $messages
     * @param  array<int, mixed>  $tools
     * @return array{content: ?string, tool_calls: array}
     */
    public function chat(array $messages, array $tools = []): array
    {
        $payload = [
            'model'    => $this->model,
            'messages' => $messages,
        ];
        if ($tools !== []) {
            $payload['tools'] = $tools;
            $payload['tool_choice'] = 'auto';
        }

        $res = Http::withToken($this->apiKey)
            ->timeout(60)
            ->post("{$this->baseUrl}/chat/completions", $payload);

        if (!$res->successful()) {
            throw new \RuntimeException('LLM API lỗi: ' . $res->body());
        }

        $choice = $res->json('choices.0.message') ?? [];

        return [
            'content'     => $choice['content'] ?? null,
            'tool_calls'  => $choice['tool_calls'] ?? [],
        ];
    }
}
