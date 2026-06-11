@php $settingsTab ??= 'site'; @endphp
<nav class="admin-settings-tabs" aria-label="Cấu hình hệ thống">
    <a href="{{ route('admin.settings.site') }}" class="admin-settings-tabs__item @if($settingsTab === 'site') is-active @endif">
        Trang web
    </a>
    <a href="{{ route('admin.settings.oauth') }}" class="admin-settings-tabs__item @if($settingsTab === 'oauth') is-active @endif">
        Đăng nhập social
    </a>
    <a href="{{ route('admin.settings.payment') }}" class="admin-settings-tabs__item @if($settingsTab === 'payment') is-active @endif">
        Thanh toán & tỷ giá
    </a>
</nav>
<style>
.admin-settings-tabs{display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap}
.admin-settings-tabs__item{padding:8px 16px;border-radius:999px;font-size:13px;font-weight:600;color:#9d7a8a;background:#fff;border:1px solid #f5d6e3;text-decoration:none}
.admin-settings-tabs__item.is-active{background:#d97b9d;color:#fff;border-color:#d97b9d}
.admin-settings-tabs__item:hover:not(.is-active){background:#fff6fa}
.admin-media-preview{display:flex;align-items:center;gap:12px;margin-top:8px}
.admin-media-preview img{width:64px;height:64px;object-fit:cover;border-radius:12px;border:1px solid #f5d6e3}
.admin-media-preview--wide img{width:120px;height:68px;border-radius:8px}
.admin-slide-block{border:1px solid #f5d6e3;border-radius:12px;padding:16px;margin-bottom:16px;background:#fffbfd}
.admin-slide-block h4{margin:0 0 12px;font-size:14px;color:#7f4e63}
</style>
