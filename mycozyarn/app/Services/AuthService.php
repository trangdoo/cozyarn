<?php

namespace App\Services;

use App\Models\User;
use App\Support\ClientPasswordNormalizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthService
{
    private const RESET_EXPIRE_MINUTES = 15;
    private const MAX_RESET_PER_EMAIL = 5;
    private const MAX_RESET_PER_IP = 15;
    private const RESET_DECAY_SECONDS = 3600;

    public function issuePasswordResetToken(User $user): string
    {
        $token = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token'      => Hash::make($token),
                'created_at' => now(),
            ],
        );

        session(['password_reset_plain_token' => $token]);

        return $token;
    }

    public function canRequestReset(string $email, ?string $ip = null): bool
    {
        $ip = $ip ?: '0.0.0.0';

        return !RateLimiter::tooManyAttempts($this->emailKey($email), self::MAX_RESET_PER_EMAIL)
            && !RateLimiter::tooManyAttempts($this->ipKey($ip), self::MAX_RESET_PER_IP);
    }

    public function recordResetAttempt(string $email, ?string $ip = null): void
    {
        $ip = $ip ?: '0.0.0.0';
        RateLimiter::hit($this->emailKey($email), self::RESET_DECAY_SECONDS);
        RateLimiter::hit($this->ipKey($ip), self::RESET_DECAY_SECONDS);
    }

    public function resetSessionIsValid(?string $email): bool
    {
        if (!$email) {
            return false;
        }
        $expires = session('password_reset_expires_at');
        return $expires && now()->lte($expires);
    }

    public function startResetSession(string $email): void
    {
        session([
            'password_reset_email'      => $email,
            'password_reset_expires_at' => now()->addMinutes(self::RESET_EXPIRE_MINUTES)->toDateTimeString(),
        ]);
    }

    public function clearResetSession(): void
    {
        session()->forget([
            'password_reset_email',
            'password_reset_expires_at',
            'password_reset_plain_token',
        ]);
    }

    public function verifyAndConsumeToken(string $email, string $token): bool
    {
        $row = DB::table('password_reset_tokens')->where('email', $email)->first();
        if (!$row || !Hash::check($token, $row->token)) {
            return false;
        }

        $created = $row->created_at ? strtotime($row->created_at) : 0;
        if ($created && now()->timestamp - $created > self::RESET_EXPIRE_MINUTES * 60) {
            return false;
        }

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        return true;
    }

    public function normalizePassword(string $raw): string
    {
        return ClientPasswordNormalizer::normalize($raw);
    }

    private function emailKey(string $email): string
    {
        return 'password-reset:email:' . sha1(strtolower(trim($email)));
    }

    private function ipKey(string $ip): string
    {
        return 'password-reset:ip:' . $ip;
    }
}
