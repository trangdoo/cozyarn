@php
    $isHome       = ($isHome ?? false);
    $homePrefix   = $isHome ? '' : '/';
    $cartCount    = \App\Support\Cart::count();
    $notifUnread  = auth()->check() ? \App\Support\Notifications::unreadCount(auth()->id()) : 0;
@endphp

<header class="site-header" data-header>
    <div class="site-header__inner">
        <div class="top-nav">
            <a href="/" class="brand-wrap">
                <img class="brand-avatar" src="{{ $site['avatar'] }}" alt="{{ $site['site_name'] }}">
                <span class="brand">{{ $site['site_name'] }}</span>
            </a>
            <nav class="menu" data-nav>
                <a href="{{ $homePrefix }}#home" @if($isHome) data-section="home" class="active" @endif>{{ __('messages.nav.home') }}</a>
                <a href="/shop">{{ __('messages.nav.shop') }}</a>
                <a href="/blog">{{ __('messages.nav.blog') }}</a>
                <a href="{{ $isHome ? $homePrefix.'#about' : route('about') }}"
                   @if($isHome) data-section="about" @endif
                   @if(request()->routeIs('about')) class="active" @endif>{{ __('messages.nav.about') }}</a>
                <a href="{{ $homePrefix }}#contact" @if($isHome) data-section="contact" @endif>{{ __('messages.nav.contact') }}</a>
            </nav>
            <div class="header-actions">

                <form method="GET" action="{{ url()->current() }}" class="locale-switch">
                    @foreach(request()->except(['locale', 'currency']) as $key => $value)
                        @if(is_array($value))
                            @foreach($value as $v)
                                <input type="hidden" name="{{ $key }}[]" value="{{ $v }}">
                            @endforeach
                        @else
                            <input type="hidden" name="{{ $key }}" value="{{ $value }}">
                        @endif
                    @endforeach
                    <label class="locale-switch__field">
                        <svg class="locale-switch__icon" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="9"/>
                            <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>
                        </svg>
                        <select name="locale" class="locale-switch__select" onchange="this.form.submit()" title="{{ __('messages.nav.language') }}" aria-label="{{ __('messages.nav.language') }}">
                            @foreach(['vi' => 'VI', 'en' => 'EN', 'ja' => 'JP', 'ko' => 'KR', 'th' => 'TH', 'zh' => 'CN'] as $code => $label)
                                <option value="{{ $code }}" @selected(($currentLocale ?? 'vi') === $code)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </label>
                    <label class="locale-switch__field">
                        <select name="currency" class="locale-switch__select locale-switch__select--currency" onchange="this.form.submit()" title="{{ __('messages.nav.currency') }}" aria-label="{{ __('messages.nav.currency') }}">
                            @foreach(['VND','USD','EUR','GBP','JPY','KRW','THB'] as $cur)
                                <option value="{{ $cur }}" @selected(($currentCurrency ?? 'VND') === $cur)>{{ $cur }}</option>
                            @endforeach
                        </select>
                    </label>
                </form>

                <button type="button" class="action-pill" data-search-toggle aria-label="{{ __('messages.nav.search') }}">
                    <svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="11" cy="11" r="7"></circle>
                        <line x1="16.65" y1="16.65" x2="21" y2="21"></line>
                    </svg>
                    <span>{{ __('messages.nav.search') }}</span>
                </button>

                @auth
                    <div class="action-menu" data-dropdown>
                        <button type="button" class="action-pill" data-dropdown-toggle>
                            <svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="12" cy="8" r="4"></circle>
                                <path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5"></path>
                            </svg>
                            <span>{{ \Illuminate\Support\Str::limit(auth()->user()->name, 12, '') }}</span>
                            <svg class="action-caret" viewBox="0 0 12 12" aria-hidden="true">
                                <path d="M3 5l3 3 3-3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </button>
                        <div class="dropdown-menu" role="menu">
                            <div class="dropdown-user">
                                <strong>{{ auth()->user()->name }}</strong>
                                <small>{{ auth()->user()->email }}</small>
                            </div>
                            <a href="{{ route('user.orders') }}" class="dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
                                {{ __('messages.nav.my_orders') }}
                            </a>
                            <a href="{{ route('user.profile') }}" class="dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5"/></svg>
                                {{ __('messages.nav.account') }}
                            </a>
                            <form method="POST" action="{{ route('logout') }}" class="dropdown-form">
                                @csrf
                                <button type="submit" class="dropdown-item dropdown-item--danger" role="menuitem">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"/></svg>
                                    {{ __('messages.nav.logout') }}
                                </button>
                            </form>
                        </div>
                    </div>
                @else
                    <a href="{{ route('login') }}" class="action-pill">
                        <svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="8" r="4"></circle>
                            <path d="M4 20c1.7-3.4 5-5 8-5s6.3 1.6 8 5"></path>
                        </svg>
                    </a>
                @endauth

                <a href="{{ route('cart.index') }}" class="action-pill action-pill--cart">
                    <svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="9" cy="20" r="1.5"></circle>
                        <circle cx="18" cy="20" r="1.5"></circle>
                        <path d="M3 4h2l2.2 10.3a1 1 0 0 0 1 .7h9.8a1 1 0 0 0 1-.8L21 8H7"></path>
                    </svg>
                    <span>{{ __('messages.nav.cart') }}</span>
                    @if($cartCount > 0)
                        <span class="cart-badge">{{ $cartCount > 99 ? '99+' : $cartCount }}</span>
                    @endif
                </a>

                @auth
                    <a href="{{ route('user.chat.inbox') }}" class="action-pill action-pill--chat" aria-label="{{ __('messages.nav.messages') }}">
                        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path d="M4 5h16v12H8l-4 4V5z" stroke-linejoin="round"/>
                        </svg>
                        <span>{{ __('messages.nav.messages') }}</span>
                    </a>

                    <a href="{{ route('user.notifications.index') }}" class="action-pill action-pill--notif" aria-label="{{ __('messages.nav.notifications') }}"
                       data-notif-poll data-notif-poll-url="{{ route('user.notifications.poll') }}">
                        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                            <path d="M6 10a6 6 0 1 1 12 0v4l2 3H4l2-3z" stroke-linejoin="round"/>
                            <path d="M10 20a2 2 0 0 0 4 0"/>
                        </svg>
                        <span class="cart-badge" data-notif-badge @if($notifUnread <= 0) hidden @endif>{{ $notifUnread > 99 ? '99+' : $notifUnread }}</span>
                    </a>
                @endauth
            </div>
        </div>

        <div class="search-panel" data-search-panel>
            <form method="GET" action="{{ route('search') }}" class="search-panel__form">
                <svg class="search-panel__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="7"/>
                    <line x1="16.65" y1="16.65" x2="21" y2="21"/>
                </svg>
                <input type="search" name="q" value="{{ request('q') }}"
                       placeholder="{{ __('messages.nav.search_placeholder') }}"
                       autocomplete="off"
                       data-search-input>
                <button type="submit" class="search-panel__submit">{{ __('messages.nav.search_submit') }}</button>
                <button type="button" class="search-panel__close" data-search-close aria-label="{{ __('messages.nav.close') }}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M6 6l12 12M18 6L6 18"/>
                    </svg>
                </button>
            </form>
        </div>
    </div>
</header>

@if(session('cart_flash'))
<div class="cart-toast" data-toast>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <circle cx="12" cy="12" r="10"/>
        <path d="M8 12l3 3 5-6"/>
    </svg>
    <span>{{ session('cart_flash') }}</span>
</div>
@endif

<script>
(() => {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    const searchBtn   = header.querySelector('[data-search-toggle]');
    const searchPanel = header.querySelector('[data-search-panel]');
    const searchInput = header.querySelector('[data-search-input]');
    const searchClose = header.querySelector('[data-search-close]');
    const openSearch  = () => { searchPanel.classList.add('is-open'); setTimeout(() => searchInput?.focus(), 50); };
    const closeSearch = () => searchPanel.classList.remove('is-open');
    searchBtn?.addEventListener('click', (e) => { e.preventDefault(); searchPanel.classList.contains('is-open') ? closeSearch() : openSearch(); });
    searchClose?.addEventListener('click', closeSearch);
    document.addEventListener('click', (e) => {
        if (!searchPanel.classList.contains('is-open')) return;
        if (searchPanel.contains(e.target) || searchBtn.contains(e.target)) return;
        closeSearch();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSearch(); });
    header.querySelectorAll('[data-dropdown]').forEach(wrap => {
        const toggle = wrap.querySelector('[data-dropdown-toggle]');
        toggle?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); wrap.classList.toggle('is-open'); });
    });
    document.addEventListener('click', (e) => {
        header.querySelectorAll('[data-dropdown].is-open').forEach(wrap => {
            if (!wrap.contains(e.target)) wrap.classList.remove('is-open');
        });
    });
    const toast = document.querySelector('[data-toast]');
    if (toast) {
        setTimeout(() => toast.classList.add('is-leaving'), 2500);
        setTimeout(() => toast.remove(), 3200);
    }
})();
</script>
