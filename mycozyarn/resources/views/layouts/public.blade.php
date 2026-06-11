<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    {{-- CSP upgrade-insecure-requests: chỉ production. Local/tunnel+artisan serve dùng HTTP. --}}
    @unless(app()->environment('local'))
    <meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">
    @endunless
    <title>@yield('title', $site['site_name'] ?? 'CozyYarn')</title>
    @if(!empty($site['favicon']))
        <link rel="icon" href="{{ $site['favicon'] }}" type="image/x-icon">
    @endif
    @vite(['resources/css/home.css', 'resources/js/public.js', 'resources/js/agent.js'])
    {{-- Skin <link> + plugin hook (home.top / site.body_start) được inject tự động
         bởi App\Http\Middleware\ApplyTheme — không cần khai báo lại ở đây để
         tránh duplicate cho các view standalone (user/home/index, user/about, ...). --}}
    @stack('head')
</head>
<body>
    <main class="home-page">
        @include('partials.site-header', ['isHome' => $isHome ?? false])

        @yield('content')

        @include('partials.site-footer')
    </main>

    @include('partials.back-to-top')
    @if(config('agent.enabled', true))
        @include('partials.agent-widget', [
            'agentStreamUrl' => '/agent/chat/stream',
            'agentMode' => 'user',
        ])
    @endif
</body>
</html>
