@extends('layouts.admin')

@php
    $isEdit = !empty($coupon);
    $action = $isEdit ? route('admin.coupons.update', $coupon) : route('admin.coupons.store');
@endphp

@section('title', ($isEdit ? 'Sửa' : 'Thêm') . ' mã giảm giá — CozyYarn')
@section('page_title', $isEdit ? 'Sửa mã giảm giá' : 'Thêm mã giảm giá')

@php $active = 'coupons'; @endphp

@section('content')
<div class="admin-page">
    <div class="admin-page__head">
        <div>
            <a href="{{ route('admin.coupons.index') }}" class="admin-back">← Danh sách</a>
            <h1>{{ $isEdit ? 'Sửa mã' : 'Thêm mã' }}</h1>
        </div>
    </div>

    <form method="POST" action="{{ $action }}" class="admin-card admin-form">
        @csrf
        @if($isEdit) @method('PATCH') @endif

        <label>Mã coupon *
            <input type="text" name="code" required maxlength="40" value="{{ old('code', $coupon->code ?? '') }}" style="text-transform:uppercase">
        </label>

        <label>Loại *
            <select name="type" required>
                <option value="percent" @selected(old('type', $coupon->type ?? 'percent') === 'percent')>Phần trăm (%)</option>
                <option value="fixed" @selected(old('type', $coupon->type ?? '') === 'fixed')>Số tiền cố định (₫)</option>
            </select>
        </label>

        <label>Giá trị *
            <input type="number" name="value" required min="1" value="{{ old('value', $coupon->value ?? 10) }}">
        </label>

        <label>Đơn tối thiểu (₫)
            <input type="number" name="min_order" min="0" value="{{ old('min_order', $coupon->min_order ?? 0) }}">
        </label>

        <label>Giới hạn lượt dùng (để trống = không giới hạn)
            <input type="number" name="max_uses" min="1" value="{{ old('max_uses', $coupon->max_uses ?? '') }}">
        </label>

        <label>Ngày hết hạn
            <input type="date" name="expires_at" value="{{ old('expires_at', optional($coupon->expires_at ?? null)->format('Y-m-d')) }}">
        </label>

        <label class="admin-check">
            <input type="checkbox" name="active" value="1" @checked(old('active', $coupon->active ?? true))>
            Đang kích hoạt
        </label>

        <div class="admin-form__actions">
            <a href="{{ route('admin.coupons.index') }}" class="admin-btn admin-btn--ghost">Huỷ</a>
            <button type="submit" class="admin-btn admin-btn--primary">{{ $isEdit ? 'Lưu' : 'Tạo mã' }}</button>
        </div>
    </form>
</div>
@endsection
