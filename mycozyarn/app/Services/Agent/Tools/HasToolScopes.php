<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;

/** Phân quyền tool: guest | user | admin */
trait HasToolScopes
{
    /** @return list<string> */
    abstract protected function scopes(): array;

    public function allowedFor(AgentContext $ctx): bool
    {
        $scopes = $this->scopes();
        if ($ctx->isAdmin()) {
            return in_array('admin', $scopes, true);
        }
        if ($ctx->role === 'user') {
            return in_array('user', $scopes, true);
        }

        return in_array('guest', $scopes, true);
    }

    public function adminOnly(): bool
    {
        $s = $this->scopes();

        return $s === ['admin'] || ($s !== [] && !array_diff($s, ['admin']));
    }
}
