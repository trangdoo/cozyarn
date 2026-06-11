<?php

namespace App\Services\Agent\Tools;

class ToolRegistry
{
    /** @var array<string, AgentTool> */
    private array $tools = [];

    public function __construct(iterable $tools)
    {
        foreach ($tools as $tool) {
            $this->tools[$tool->name()] = $tool;
        }
    }

    public static function makeDefault(): self
    {
        return new self([
            new SearchProductsTool(),
            new SearchPoliciesTool(),
            new SearchFaqTool(),
            new SearchBlogTool(),
            new LookupOrderTool(),
            new ListMyOrdersTool(),
            new LookupMyProfileTool(),
            new ListMyNotificationsTool(),
            new LookupUserTool(),
            app(CreateProductTool::class),
            app(DeleteProductTool::class),
        ]);
    }

    /** @return AgentTool[] */
    public function forContext(\App\Services\Agent\AgentContext $ctx): array
    {
        return array_values(array_filter(
            $this->tools,
            fn (AgentTool $t) => $t->allowedFor($ctx),
        ));
    }

    public function get(string $name): ?AgentTool
    {
        return $this->tools[$name] ?? null;
    }

    /** OpenAI function definitions. */
    public function openAiTools(\App\Services\Agent\AgentContext $ctx): array
    {
        $out = [];
        foreach ($this->forContext($ctx) as $tool) {
            $out[] = [
                'type'     => 'function',
                'function' => [
                    'name'        => $tool->name(),
                    'description' => $tool->description(),
                    'parameters'  => $tool->parameters(),
                ],
            ];
        }
        return $out;
    }
}
