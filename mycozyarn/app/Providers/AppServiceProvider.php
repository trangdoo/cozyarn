<?php

namespace App\Providers;

use App\Interfaces\CartRepositoryInterface;
use App\Interfaces\CategoryRepositoryInterface;
use App\Interfaces\ProductRepositoryInterface;
use App\Interfaces\UserRepositoryInterface;
use App\Repositories\CartRepository;
use App\Repositories\CategoryRepository;
use App\Repositories\ProductRepository;
use App\Repositories\UserRepository;
use App\Services\Agent\Tools\ToolRegistry;
use App\Support\SettingsStore;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Bind các interface tầng Repository sang implementation Eloquent.
     * Khi cần đổi (vd: fake repo cho test), chỉ sửa ở đây.
     */
    public array $bindings = [
        UserRepositoryInterface::class     => UserRepository::class,
        CategoryRepositoryInterface::class => CategoryRepository::class,
        ProductRepositoryInterface::class  => ProductRepository::class,
        CartRepositoryInterface::class     => CartRepository::class,
    ];

    public function register(): void
    {
        $this->app->singleton(ToolRegistry::class, fn () => ToolRegistry::makeDefault());
    }

    public function boot(): void
    {
        // Khởi động tất cả plugin đang được bật (từ storage/app/plugins.json).
        // Mỗi plugin tự đăng ký listener vào App\Plugin\Hook ở boot().
        \App\Plugin\PluginManager::bootActive();

        View::composer('*', function ($view) {
            $view->with('site', SettingsStore::siteConfig());
            $view->with('socialAuth', SettingsStore::oauthPublicConfig());
        });

        $this->disableLocalViteHotForRemoteVisitors();

        // Force HTTPS khi deploy (APP_URL=https). Bỏ qua local — tránh upgrade-insecure-requests
        // đẩy http://127.0.0.1:8000 thành https → "Unsupported SSL request" trên artisan serve.
        $appUrl = (string) config('app.url', '');
        if (str_starts_with($appUrl, 'https://') && ! $this->app->environment('local')) {
            URL::forceScheme('https');
        }
    }

    /**
     * Khi demo qua tunnel/domain (web.tuvandaihoc.com), trình duyệt khách không thể
     * tải asset từ http://127.0.0.1:5173 — bỏ qua file public/hot, dùng public/build/.
     */
    private function disableLocalViteHotForRemoteVisitors(): void
    {
        if (! $this->app->runningInConsole()) {
            $hotPath = public_path('hot');
            if (! is_file($hotPath)) {
                return;
            }
            $hotUrl = trim((string) @file_get_contents($hotPath));
            if (! preg_match('#^https?://(127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\])(:\d+)?#i', $hotUrl)) {
                return;
            }
            $host = (string) request()->getHost();
            if (! in_array($host, ['127.0.0.1', 'localhost', '[::1]'], true)) {
                @unlink($hotPath);
            }
        }
    }
}
