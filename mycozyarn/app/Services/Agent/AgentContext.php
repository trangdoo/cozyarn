<?php

namespace App\Services\Agent;

use App\Models\User;

class AgentContext
{
    public function __construct(
        public readonly string $role, // guest | user | admin
        public readonly ?User $user = null,
    ) {}

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isGuest(): bool
    {
        return $this->role === 'guest';
    }

    public function isAuthenticated(): bool
    {
        return $this->user !== null && in_array($this->role, ['user', 'admin'], true);
    }

    public function userId(): ?int
    {
        return $this->user?->id;
    }
}
