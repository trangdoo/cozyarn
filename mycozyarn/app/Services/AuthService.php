<?php

namespace App\Services;

use App\Models\User;
use App\Support\ClientPasswordNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class AuthService
{
    private const RESET_EXPIRE_MINUTES = 15;
    private const MAX_RESET_ATTEMPTS = 5;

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

        // Demo: token trả về để hiển thị trên UI (production sẽ gửi email).
        session(['password_reset_plain_token' => $token]);

        return $token;
    }

    public function canRequestReset(string $email): bool
    {
        $key = 'password_reset:' . sha1(strtolower($email));
        $attempts = (int) session($key, 0);
        return $attempts < self::MAX_RESET_ATTEMPTS;
    }

    public function recordResetAttempt(string $email): void
    {
        $key = 'password_reset:' . sha1(strtolower($email));
        session([$key => (int) session($key, 0) + 1]);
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
}
