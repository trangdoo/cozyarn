@extends('layouts.public')

@section('title', 'Không tìm thấy trang — CozyYarn')

@section('content')
<section class="error-page">
    <div class="error-page__inner">
        <div class="error-page__code" aria-hidden="true">404</div>

        <svg class="error-page__illus" viewBox="0 0 200 160" fill="none" aria-hidden="true">
            <ellipse cx="100" cy="138" rx="72" ry="10" fill="#fde4ee"/>
            <circle cx="100" cy="72" r="48" fill="#fff6fa" stroke="#f0c4d4" stroke-width="2"/>
            <circle cx="82" cy="68" r="5" fill="#d97b9d"/>
            <circle cx="118" cy="68" r="5" fill="#d97b9d"/>
            <path d="M88 88c4 6 20 6 24 0" stroke="#d97b9d" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M52 52c-8-14 8-28 22-22M148 52c8-14-8-28-22-22" stroke="#e8a8be" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M64 118c8 10 24 14 36 14s28-4 36-14" stroke="#f0c4d4" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 6"/>
        </svg>

        <span class="section-chip">Lỗi 404</span>
        <h1 class="error-page__title">Trang không tồn tại</h1>
        <p class="error-page__lead">
            Có thể đường dẫn đã thay đổi, bị gõ sai hoặc nội dung đã được gỡ bỏ.
            Hãy quay về trang chủ hoặc tiếp tục mua sắm nhé!
        </p>

        <div class="error-page__actions">
            <a href="{{ url('/') }}" class="cart-btn cart-btn--primary">Về trang chủ</a>
            <a href="{{ route('shop.index') }}" class="cart-btn cart-btn--ghost">Khám phá shop</a>
        </div>

        <form method="GET" action="{{ route('search') }}" class="error-page__search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7"/><line x1="16.65" y1="16.65" x2="21" y2="21"/>
            </svg>
            <input type="search" name="q" placeholder="Tìm sản phẩm, bài viết..." maxlength="120" aria-label="Tìm kiếm">
            <button type="submit" class="cart-btn cart-btn--primary">Tìm</button>
        </form>
    </div>
</section>
@endsection
