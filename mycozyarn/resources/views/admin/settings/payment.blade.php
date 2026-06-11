@extends('layouts.admin')

@section('title', 'Cấu hình thanh toán — CozyYarn')
@section('page_title', 'Cấu hình thanh toán & tỷ giá')

@php $active = 'settings-payment'; @endphp

@section('content')
<div class="admin-page">
    <div class="admin-page__head">
        <div>
            <h1>Cấu hình thanh toán</h1>
            <p>SePay webhook, tài khoản nhận tiền, tỷ giá quốc tế (override .env)</p>
        </div>
    </div>

    @include('admin.settings._tabs', ['settingsTab' => 'payment'])

    <form method="POST" action="{{ route('admin.settings.payment.update') }}" class="admin-card admin-form">
        @csrf

        <h3>SePay Webhook</h3>
        <label>API Key (Authorization: Apikey ...)
            <input type="password" name="sepay_api_key" value="{{ old('sepay_api_key', $payment['api_key'] ?? '') }}" placeholder="Để trống = dùng .env">
        </label>

        <h3>Chuyển khoản ngân hàng</h3>
        <div class="admin-grid-2">
            <label>Mã ngân hàng (VCB, TCB...)
                <input type="text" name="bank_code" value="{{ old('bank_code', $payment['bank']['bank'] ?? '') }}">
            </label>
            <label>Tên ngân hàng
                <input type="text" name="bank_name" value="{{ old('bank_name', $payment['bank']['bank_name'] ?? '') }}">
            </label>
            <label>Số tài khoản
                <input type="text" name="bank_account" value="{{ old('bank_account', $payment['bank']['account_number'] ?? '') }}">
            </label>
            <label>Chủ tài khoản
                <input type="text" name="bank_account_name" value="{{ old('bank_account_name', $payment['bank']['account_name'] ?? '') }}">
            </label>
        </div>

        <h3>Ví MoMo</h3>
        <div class="admin-grid-2">
            <label>Số điện thoại MoMo
                <input type="text" name="momo_phone" value="{{ old('momo_phone', $payment['momo']['phone'] ?? '') }}">
            </label>
            <label>Tên hiển thị
                <input type="text" name="momo_name" value="{{ old('momo_name', $payment['momo']['name'] ?? '') }}">
            </label>
        </div>

        <h3>Tỷ giá (từ VND)</h3>
        <p style="font-size:13px;color:#666">VD: USD 0.00004 nghĩa là 1₫ ≈ $0.00004. Khách nước ngoài thấy giá quy đổi theo quốc gia.</p>
        <div class="admin-grid-2">
            <label>USD <input type="number" step="0.000001" name="rate_usd" value="{{ old('rate_usd', $rates['USD'] ?? 0.00004) }}"></label>
            <label>EUR <input type="number" step="0.000001" name="rate_eur" value="{{ old('rate_eur', $rates['EUR'] ?? 0.000037) }}"></label>
            <label>GBP <input type="number" step="0.000001" name="rate_gbp" value="{{ old('rate_gbp', $rates['GBP'] ?? 0.000032) }}"></label>
            <label>JPY <input type="number" step="0.0001" name="rate_jpy" value="{{ old('rate_jpy', $rates['JPY'] ?? 0.006) }}"></label>
            <label>KRW <input type="number" step="0.0001" name="rate_krw" value="{{ old('rate_krw', $rates['KRW'] ?? 0.054) }}"></label>
            <label>THB <input type="number" step="0.0001" name="rate_thb" value="{{ old('rate_thb', $rates['THB'] ?? 0.0014) }}"></label>
        </div>

        <div class="admin-form__actions">
            <button type="submit" class="admin-btn admin-btn--primary">Lưu cấu hình</button>
        </div>
    </form>
</div>
@endsection
