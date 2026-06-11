<?php

namespace App\Http\Controllers;

use App\Services\UserService;
use App\Support\SettingsStore;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use RuntimeException;
use Throwable;

class SocialAuthController extends Controller
{
    private const PROVIDERS = ['google', 'facebook'];

    public function __construct(private readonly UserService $users) {}

    public function redirect(string $provider, Request $request)
    {
        abort_unless(in_array($provider, self::PROVIDERS, true), 404);

        if (Auth::check()) {
            return redirect(Auth::user()->isAdmin() ? '/admin' : '/');
        }

        $cfg = SettingsStore::oauthConfig()[$provider] ?? null;
        if (! ($cfg['enabled'] ?? false)) {
            return redirect()->route('login')
                ->withErrors(['email' => 'Đăng nhập ' . ucfirst($provider) . ' chưa được bật.']);
        }

        $intended = (string) $request->query('intended', '');
        if ($intended !== '' && str_starts_with($intended, '/')) {
            $request->session()->put('url.intended', url($intended));
        }

        $this->applyProviderConfig($provider, $cfg);

        $driver = Socialite::driver($provider);
        if ($provider === 'facebook') {
            $driver = $driver->scopes(['email']);
        }

        return $driver->redirect();
    }

    public function callback(string $provider, Request $request)
    {
        abort_unless(in_array($provider, self::PROVIDERS, true), 404);

        if (Auth::check()) {
            return redirect(Auth::user()->isAdmin() ? '/admin' : '/');
        }

        $cfg = SettingsStore::oauthConfig()[$provider] ?? null;
        if (! ($cfg['enabled'] ?? false)) {
            return redirect()->route('login')
                ->withErrors(['email' => 'Đăng nhập ' . ucfirst($provider) . ' chưa được bật.']);
        }

        $this->applyProviderConfig($provider, $cfg);

        try {
            $socialUser = Socialite::driver($provider)->user();
            $user       = $this->users->findOrCreateFromOAuth($provider, $socialUser);
        } catch (RuntimeException $e) {
            return redirect()->route('login')->withErrors(['email' => $e->getMessage()]);
        } catch (Throwable) {
            return redirect()->route('login')
                ->withErrors(['email' => 'Không thể đăng nhập bằng ' . ucfirst($provider) . '. Vui lòng thử lại.']);
        }

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        if ($user->isAdmin()) {
            return redirect()->intended('/admin');
        }

        return redirect()->intended('/')
            ->with('cart_flash', "Chào mừng {$user->name} đến với CozyYarn!");
    }

    /** @param array<string, mixed> $cfg */
    private function applyProviderConfig(string $provider, array $cfg): void
    {
        config([
            "services.{$provider}.client_id"     => $cfg['client_id'],
            "services.{$provider}.client_secret" => $cfg['client_secret'],
            "services.{$provider}.redirect"      => $cfg['redirect'],
        ]);
    }
}
