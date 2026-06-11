@extends('layouts.admin')

@section('title', 'Đăng nhập Google & Facebook — CozyYarn')
@section('page_title', 'Đăng nhập Google & Facebook')

@php $active = 'settings-oauth'; @endphp

@section('content')
<div class="admin-page">
    <div class="admin-page__head">
        <div>
            <h1>Đăng nhập Google & Facebook</h1>
            <p>Cấu hình OAuth SDK — khách đăng nhập / đăng ký bằng tài khoản social</p>
        </div>
    </div>

    @include('admin.settings._tabs', ['settingsTab' => 'oauth'])

    <form method="POST" action="{{ route('admin.settings.oauth.update') }}" class="admin-card admin-form">
        @csrf

        <h3>Google OAuth</h3>
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
            <input type="checkbox" name="google_enabled" value="1" @checked(old('google_enabled', $oauthAdmin['google']['enabled'] ?? false))>
            Bật đăng nhập Google
        </label>
        <div class="admin-grid-2">
            <label>Client ID
                <input type="text" name="google_client_id" value="{{ old('google_client_id', $oauthAdmin['google']['client_id'] ?? '') }}" placeholder="xxx.apps.googleusercontent.com" autocomplete="off">
            </label>
            <label>Client Secret
                <input type="password" name="google_client_secret" value="" placeholder="{{ !empty($oauthAdmin['google']['has_secret']) ? '•••••••• (để trống = giữ nguyên)' : 'Nhập client secret' }}" autocomplete="new-password">
            </label>
        </div>
        <p style="font-size:13px;color:#666;margin:0 0 20px">
            Redirect URI (thêm vào <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Google Cloud Console</a>):
            <code style="background:#fff6fa;padding:2px 8px;border-radius:6px">{{ $oauthAdmin['google']['redirect'] }}</code>
        </p>

        <h3>Facebook Login</h3>
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
            <input type="checkbox" name="facebook_enabled" value="1" @checked(old('facebook_enabled', $oauthAdmin['facebook']['enabled'] ?? false))>
            Bật đăng nhập Facebook
        </label>
        <div class="admin-grid-2">
            <label>App ID
                <input type="text" name="facebook_client_id" value="{{ old('facebook_client_id', $oauthAdmin['facebook']['client_id'] ?? '') }}" placeholder="Facebook App ID" autocomplete="off">
            </label>
            <label>App Secret
                <input type="password" name="facebook_client_secret" value="" placeholder="{{ !empty($oauthAdmin['facebook']['has_secret']) ? '•••••••• (để trống = giữ nguyên)' : 'Nhập app secret' }}" autocomplete="new-password">
            </label>
        </div>
        <p style="font-size:13px;color:#666;margin:0 0 20px">
            Valid OAuth Redirect URI (thêm vào <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener">Facebook Developers</a> → Facebook Login → Settings):
            <code style="background:#fff6fa;padding:2px 8px;border-radius:6px">{{ $oauthAdmin['facebook']['redirect'] }}</code>
        </p>

        <div class="admin-form__actions">
            <button type="submit" class="admin-btn admin-btn--primary">Lưu cấu hình OAuth</button>
        </div>
    </form>

    <div class="admin-card" style="margin-top:20px;padding:16px;font-size:13px;color:#666;line-height:1.6">
        <strong style="color:#7f4e63">Hướng dẫn nhanh</strong>
        <ol style="margin:8px 0 0;padding-left:18px">
            <li>Tạo OAuth app trên Google / Facebook và copy Client ID + Secret.</li>
            <li>Dán Redirect URI ở trên vào console của từng nền tảng.</li>
            <li>Bật checkbox và lưu — nút Google/Facebook sẽ hiện ở trang đăng nhập & đăng ký.</li>
            <li>Có thể cấu hình thêm qua <code>.env</code> (<code>GOOGLE_CLIENT_ID</code>, …) — admin DB sẽ override.</li>
        </ol>
    </div>
</div>
@endsection
