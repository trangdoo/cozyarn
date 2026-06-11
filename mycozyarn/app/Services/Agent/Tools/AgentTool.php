<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;

interface AgentTool
{
    public function name(): string;

    public function description(): string;

    /** JSON-schema style parameters for LLM. */
    public function parameters(): array;

    public function adminOnly(): bool;

    /** Guest / user / admin — tool có được gọi với context này không. */
    public function allowedFor(AgentContext $ctx): bool;

    /** @return array{ok: bool, data?: mixed, error?: string} */
    public function execute(array $args, AgentContext $ctx): array;
}
