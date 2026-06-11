<footer class="site-footer">
    <svg class="ft-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,40 C240,0 480,70 720,40 C960,10 1200,60 1440,30 L1440,0 L0,0 Z" fill="#fff"/>
    </svg>

    <div class="ft-deco ft-deco--1" aria-hidden="true"></div>
    <div class="ft-deco ft-deco--2" aria-hidden="true"></div>
    <div class="ft-deco ft-deco--3" aria-hidden="true"></div>

    <div class="ft-inner">

        <div class="ft-grid">
            {{-- Brand --}}
            <div class="ft-col ft-col--brand">
                <a href="/" class="ft-brand">
                    <img src="{{ $site['logo'] }}" alt="{{ $site['site_name'] }}" class="ft-brand__logo">
                    <span class="ft-brand__text">
                        <span class="ft-brand__name">{{ $site['site_name'] }}</span>
                        <span class="ft-brand__tag">{{ $site['tagline'] }}</span>
                    </span>
                </a>
                <p class="ft-about">{{ $site['footer_about'] ?: __('messages.footer.about') }}</p>
                <ul class="ft-meta">
                    <li>
                        <svg viewBox="0 0 24 24" fill="none"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.9-3.1-7-7-7Z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>
                        {{ $site['contact']['address'] }}
                    </li>
                    <li>
                        <svg viewBox="0 0 24 24" fill="none"><path d="M6.6 10.8a15.4 15.4 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.5 11.5 0 0 0 3.6.6 1 1 0 0 1 1 1V18a1 1 0 0 1-1 1A17 17 0 0 1 3 5a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8Z" stroke="currentColor" stroke-width="1.8"/></svg>
                        {{ $site['contact']['phone'] }}
                    </li>
                    <li>
                        <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="5" width="20" height="14" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M2 8 L12 14 L22 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                        {{ $site['contact']['email'] }}
                    </li>
                </ul>
                <div class="ft-social">
                    @if(!empty($site['social']['facebook']))
                    <a href="{{ $site['social']['facebook'] }}" target="_blank" rel="noopener" aria-label="Facebook" class="ft-soc ft-soc--fb">
                        <svg viewBox="0 0 24 24"><path d="M17 4h-3a5 5 0 0 0-5 5v3H6v4h3v8h4v-8h3l1-4h-4V9a1 1 0 0 1 1-1h3V4z" fill="currentColor"/></svg>
                    </a>
                    @endif
                    @if(!empty($site['social']['instagram']))
                    <a href="{{ $site['social']['instagram'] }}" target="_blank" rel="noopener" aria-label="Instagram" class="ft-soc ft-soc--ig">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>
                    </a>
                    @endif
                    @if(!empty($site['social']['tiktok']))
                    <a href="{{ $site['social']['tiktok'] }}" target="_blank" rel="noopener" aria-label="TikTok" class="ft-soc ft-soc--tt">
                        <svg viewBox="0 0 24 24"><path d="M19.6 8.2a4.8 4.8 0 0 1-4.6-4.2H12v10.5a2.4 2.4 0 1 1-1.7-2.3V9.4A5.4 5.4 0 1 0 15 14.4V9.9a7.7 7.7 0 0 0 4.6 1.5V8.6z" fill="currentColor"/></svg>
                    </a>
                    @endif
                    @if(!empty($site['social']['messenger']))
                    <a href="{{ $site['social']['messenger'] }}" target="_blank" rel="noopener" aria-label="Messenger" class="ft-soc ft-soc--ms">
                        <svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 2 6.1 2 11.2c0 2.9 1.4 5.4 3.6 7.1v3.5l3.3-1.8c.9.2 1.8.3 2.8.3 5.5 0 10-4.1 10-9.1S17.5 2 12 2zm1 12.3-2.5-2.7-4.9 2.7 5.4-5.7 2.6 2.7 4.8-2.7-5.4 5.7z" fill="currentColor"/></svg>
                    </a>
                    @endif
                    @if(!empty($site['social']['zalo']))
                    <a href="{{ $site['social']['zalo'] }}" target="_blank" rel="noopener" aria-label="Zalo" class="ft-soc ft-soc--zl">
                        <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M7 9h5l-5 6h6M13 9l3 3-3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </a>
                    @endif
                </div>
            </div>

            {{-- Categories --}}
            <div class="ft-col">
                <h3 class="ft-title">{{ __('messages.footer.categories') }}</h3>
                <ul class="ft-links">
                    <li><a href="/shop/len-soi">Len sợi các loại</a></li>
                    <li><a href="/shop/kim-moc">Kim &amp; Móc</a></li>
                    <li><a href="/shop/starter-kit">Starter Kit</a></li>
                    <li><a href="/shop/phu-kien">Phụ kiện handmade</a></li>
                    <li><a href="/shop">{{ __('messages.footer.all_products') }}</a></li>
                    <li><a href="/shop">{{ __('messages.footer.sale') }}</a></li>
                </ul>
            </div>

            {{-- Policies --}}
            <div class="ft-col">
                <h3 class="ft-title">{{ __('messages.footer.policies') }}</h3>
                <ul class="ft-links">
                    <li><a href="/chinh-sach/mua-hang">Chính sách mua hàng</a></li>
                    <li><a href="/chinh-sach/doi-tra">Chính sách đổi trả</a></li>
                    <li><a href="/chinh-sach/van-chuyen">Chính sách vận chuyển</a></li>
                    <li><a href="/chinh-sach/bao-mat">Chính sách bảo mật</a></li>
                    <li><a href="/chinh-sach/faq">Câu hỏi thường gặp</a></li>
                    <li><a href="/chinh-sach/huong-dan-dat-hang">Hướng dẫn đặt hàng</a></li>
                </ul>
            </div>

            {{-- Hours + badges --}}
            <div class="ft-col">
                <h3 class="ft-title">{{ __('messages.footer.hours') }}</h3>
                <ul class="ft-hours">
                    @foreach($site['hours'] as $hour)
                    <li><span>{{ __('messages.footer.' . $hour['key']) }}</span><strong>{{ $hour['time'] }}</strong></li>
                    @endforeach
                </ul>
                <div class="ft-badges">
                    <div class="ft-badge">
                        <span class="ft-badge__icon ft-badge__icon--pink">
                            <svg viewBox="0 0 24 24" fill="none"><path d="M12 2l2.5 6.5L21 10l-5 4.5L17.5 22 12 18 6.5 22 8 14.5 3 10l6.5-1.5L12 2z" fill="currentColor"/></svg>
                        </span>
                        <span class="ft-badge__body">
                            <strong>{{ __('messages.footer.authentic') }}</strong>
                            <small>{{ __('messages.footer.authentic_sub') }}</small>
                        </span>
                    </div>
                    <div class="ft-badge">
                        <span class="ft-badge__icon ft-badge__icon--rose">
                            <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="7" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M17 11h3l1 3v3h-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="18" r="2" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="18" r="2" stroke="currentColor" stroke-width="1.8"/></svg>
                        </span>
                        <span class="ft-badge__body">
                            <strong>{{ __('messages.footer.fast_ship') }}</strong>
                            <small>{{ __('messages.footer.fast_ship_sub') }}</small>
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <div class="ft-bottom">
            <p class="ft-copy">© {{ date('Y') }} <strong>{{ $site['site_name'] }}</strong>. <span class="ft-heart">♥</span> {{ __('messages.footer.copyright') }}</p>
            <div class="ft-bottom__links">
                <a href="/chinh-sach/mua-hang">{{ __('messages.footer.terms') }}</a>
                <a href="/chinh-sach/bao-mat">{{ __('messages.footer.privacy') }}</a>
                <a href="/chinh-sach/faq">{{ __('messages.footer.faq') }}</a>
                <a href="/shop">{{ __('messages.footer.sitemap') }}</a>
            </div>
            <div class="ft-pay" aria-label="{{ __('messages.footer.payment') }}">
                <span class="ft-pay__label">{{ __('messages.footer.payment') }}</span>
                <span class="ft-pay__chip">VISA</span>
                <span class="ft-pay__chip ft-pay__chip--mc">MC</span>
                <span class="ft-pay__chip ft-pay__chip--momo">MoMo</span>
                <span class="ft-pay__chip ft-pay__chip--cod">COD</span>
            </div>
        </div>

    </div>
</footer>
