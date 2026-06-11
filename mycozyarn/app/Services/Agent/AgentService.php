<?php

namespace App\Services\Agent;

use App\Models\User;
use App\Services\Agent\Tools\ToolRegistry;
use Generator;
use Illuminate\Support\Facades\File;

class AgentService
{
    private const SESSION_KEY = 'agent.history';

    private readonly ToolRegistry $registry;
    private readonly RuleEngine $rules;

    public function __construct(
        ?ToolRegistry $registry = null,
        ?RuleEngine $rules = null,
    ) {
        $this->registry = $registry ?? ToolRegistry::makeDefault();
        $this->rules = $rules ?? new RuleEngine($this->registry);
    }

    /**
     * @return array{reply: string, tools_used: array}
     */
    public function chat(string $message, AgentContext $ctx): array
    {
        $message = trim($message);
        if ($message === '') {
            return ['reply' => 'Bạn muốn hỏi gì ạ?', 'tools_used' => []];
        }

        $sessionKey = self::SESSION_KEY . '.' . $ctx->role;
        $history = session($sessionKey, []);
        $history[] = ['role' => 'user', 'content' => $message];

        $toolsUsed = [];
        $reply = null;

        if (config('agent.driver') === 'fastapi') {
            $historyForApi = array_slice($history, 0, -1);
            $fast = app(FastApiAgentClient::class)->chat($message, $ctx, $historyForApi);
            if ($fast) {
                $reply = $fast['reply'];
                $toolsUsed = $fast['tools_used'];
                $history[] = ['role' => 'assistant', 'content' => $reply];
                $max = (int) config('agent.max_history', 20);
                if (count($history) > $max * 2) {
                    $history = array_slice($history, -$max * 2);
                }
                session([$sessionKey => $history]);

                return ['reply' => $reply, 'tools_used' => $toolsUsed];
            }
        }

        if (config('agent.driver') === 'openai' && ($llm = LlmClient::fromConfig())) {
            try {
                [$reply, $toolsUsed] = $this->viaLlm($llm, $history, $ctx, $toolsUsed);
            } catch (\Throwable $e) {
                report($e);
                $reply = null;
            }
        }

        if ($reply === null) {
            [$reply, $toolsUsed] = $this->viaRules($message, $ctx, $toolsUsed);
        }

        $history[] = ['role' => 'assistant', 'content' => $reply];
        $max = (int) config('agent.max_history', 20);
        if (count($history) > $max * 2) {
            $history = array_slice($history, -$max * 2);
        }
        session([$sessionKey => $history]);

        return ['reply' => $reply, 'tools_used' => $toolsUsed];
    }

    /**
     * SSE stream — warming / thinking / token / done.
     *
     * @return Generator<int, string, mixed, void>
     */
    public function chatStream(string $message, AgentContext $ctx): Generator
    {
        $message = trim($message);
        if ($message === '') {
            yield AgentSse::event('token', ['text' => 'Bạn muốn hỏi gì ạ?']);
            yield AgentSse::event('done', ['reply' => 'Bạn muốn hỏi gì ạ?', 'tools_used' => []]);
            return;
        }

        $sessionKey = self::SESSION_KEY . '.' . $ctx->role;
        $history = session($sessionKey, []);
        $history[] = ['role' => 'user', 'content' => $message];
        session([$sessionKey => $history]);

        $historyForApi = array_slice($history, 0, -1);
        $reply = null;

        // Byte đầu tiên ngay lập tức — client biết SSE đang hoạt động.
        yield AgentSse::event('status', [
            'step' => 'warming',
            'text' => 'Đang kết nối trợ lý…',
        ]);

        if (config('agent.driver') === 'fastapi') {
            try {
                $gen = app(FastApiAgentClient::class)->streamChat($message, $ctx, $historyForApi);
                if ($gen) {
                    foreach ($gen as $chunk) {
                        yield $chunk;
                    }
                    $reply = $gen->getReturn();
                }
            } catch (\Throwable $e) {
                report($e);
                $reply = null;
            }
        }

        if ($reply === null) {
            AgentLog::info('chat.stream.fallback', array_merge(AgentLog::contextMeta($ctx), [
                'driver' => 'rules',
            ]));
            yield from $this->rulesStream($message, $ctx);
            return;
        }

        AgentLog::info('chat.stream.response', array_merge(AgentLog::contextMeta($ctx), [
            'driver' => config('agent.driver'),
            'reply'  => AgentLog::preview($reply),
        ]));

        $history[] = ['role' => 'assistant', 'content' => $reply];
        $max = (int) config('agent.max_history', 20);
        if (count($history) > $max * 2) {
            $history = array_slice($history, -$max * 2);
        }
        session([$sessionKey => $history]);
    }

    /** @return Generator<int, string, mixed, void> */
    private function rulesStream(string $message, AgentContext $ctx): Generator
    {
        yield AgentSse::event('status', ['step' => 'warming', 'text' => 'Đang khởi động trợ lý…']);
        usleep(300000);
        yield AgentSse::event('status', ['step' => 'thinking', 'text' => 'Đang xử lý câu hỏi…']);

        [$reply, $toolsUsed] = $this->viaRules($message, $ctx, []);
        $parts = preg_split('/(\s+)/u', $reply, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [$reply];

        yield AgentSse::event('status', ['step' => 'writing', 'text' => 'Đang soạn câu trả lời…']);

        foreach ($parts as $part) {
            if ($part === '') {
                continue;
            }
            yield AgentSse::event('token', ['text' => $part]);
            usleep(15000);
        }

        yield AgentSse::event('done', ['reply' => $reply, 'tools_used' => $toolsUsed]);

        AgentLog::info('chat.stream.response', array_merge(AgentLog::contextMeta($ctx), [
            'driver' => 'rules',
            'tools'  => $toolsUsed,
            'reply'  => AgentLog::preview($reply),
        ]));

        $sessionKey = self::SESSION_KEY . '.' . $ctx->role;
        $history = session($sessionKey, []);
        $history[] = ['role' => 'assistant', 'content' => $reply];
        $max = (int) config('agent.max_history', 20);
        if (count($history) > $max * 2) {
            $history = array_slice($history, -$max * 2);
        }
        session([$sessionKey => $history]);
    }

    public static function contextFromUser(?User $user, bool $adminPanel = false): AgentContext
    {
        if ($adminPanel && $user?->isAdmin()) {
            return new AgentContext('admin', $user);
        }
        if ($user) {
            return new AgentContext('user', $user);
        }
        return new AgentContext('guest');
    }

    /** @return array{0: string, 1: array} */
    private function viaRules(string $message, AgentContext $ctx, array $toolsUsed): array
    {
        $lower = mb_strtolower(trim($message));
        if (preg_match('/^(help|giúp|huong dan|hướng dẫn|\/help)$/ui', $lower)) {
            return [$this->rules->helpMessage($ctx), $toolsUsed];
        }

        $lower = mb_strtolower(trim($message));
        if (preg_match('/^(xin chào|chào|hello|hi|hey)[\s!.,]*$/ui', $lower)) {
            return [
                "Xin chào! 👋 Mình là trợ lý CozyYarn.\n\n" . $this->rules->helpMessage($ctx),
                $toolsUsed,
            ];
        }

        $detected = $this->rules->detectTool($message, $ctx);

        if ($detected === null && $ctx->isAdmin() && preg_match('/(?:thêm|them|tao|tạo)\s+(?:sản phẩm|san pham|sp)/ui', $lower)) {
            return [$this->rules->missingProductFieldsHint(), $toolsUsed];
        }

        if ($detected === null) {
            return [
                "Mình chưa hiểu rõ câu hỏi. Gõ **help** để xem các lệnh hỗ trợ.\n\n"
                . $this->rules->helpMessage($ctx),
                $toolsUsed,
            ];
        }

        return $this->runTool($detected['tool'], $detected['args'], $ctx, $toolsUsed);
    }

    /** @return array{0: string, 1: array} */
    private function viaLlm(LlmClient $llm, array $history, AgentContext $ctx, array $toolsUsed): array
    {
        $promptPath = $ctx->isAdmin()
            ? config('agent.prompts.admin')
            : config('agent.prompts.user');

        $system = File::exists($promptPath) ? File::get($promptPath) : 'You are CozyYarn assistant.';

        $messages = [['role' => 'system', 'content' => $system]];
        foreach ($history as $h) {
            $messages[] = ['role' => $h['role'], 'content' => $h['content']];
        }

        $tools = $this->registry->openAiTools($ctx);
        $response = $llm->chat($messages, $tools);

        if (!empty($response['tool_calls'])) {
            $messages[] = [
                'role'       => 'assistant',
                'content'    => $response['content'],
                'tool_calls' => $response['tool_calls'],
            ];

            foreach ($response['tool_calls'] as $call) {
                $fn = $call['function']['name'] ?? '';
                $args = json_decode($call['function']['arguments'] ?? '{}', true) ?: [];
                [$chunk, $toolsUsed] = $this->runTool($fn, $args, $ctx, $toolsUsed);
                $messages[] = [
                    'role'         => 'tool',
                    'tool_call_id' => $call['id'] ?? $fn,
                    'content'      => $chunk,
                ];
            }

            $final = $llm->chat($messages, $tools);
            $reply = trim((string) ($final['content'] ?? ''));
            if ($reply === '') {
                $reply = 'Đã xử lý yêu cầu của bạn.';
            }
            return [$reply, $toolsUsed];
        }

        $reply = trim((string) ($response['content'] ?? ''));
        return [$reply !== '' ? $reply : $this->rules->helpMessage($ctx), $toolsUsed];
    }

    /** @return array{0: string, 1: array} */
    private function runTool(string $name, array $args, AgentContext $ctx, array $toolsUsed): array
    {
        $tool = $this->registry->get($name);
        if (!$tool || !$tool->allowedFor($ctx)) {
            return ["Không có quyền dùng tool `{$name}`.", $toolsUsed];
        }

        $result = $tool->execute($args, $ctx);
        $toolsUsed[] = $name;
        $formatted = AgentResponseFormatter::fromTool($name, $result);

        return [$formatted, $toolsUsed];
    }
}
