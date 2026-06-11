@extends('layouts.admin')

@section('title', 'Mã giảm giá — CozyYarn')
@section('page_title', 'Mã giảm giá')

@php $active = 'coupons'; @endphp

@section('content')
<div class="admin-page">
    <div class="admin-page__head">
        <div>
            <h1>Mã giảm giá</h1>
            <p>{{ $coupons->total() }} mã</p>
        </div>
        <a href="{{ route('admin.coupons.create') }}" class="admin-btn admin-btn--primary">＋ Thêm mã</a>
    </div>

    <form method="GET" class="admin-filter">
        <input type="search" name="q" value="{{ $filter['q'] }}" placeholder="Tìm theo mã...">
        <select name="active">
            <option value="">Tất cả trạng thái</option>
            <option value="1" @selected($filter['active']==='1')>Đang bật</option>
            <option value="0" @selected($filter['active']==='0')>Đã tắt</option>
        </select>
        <button type="submit" class="admin-btn admin-btn--primary">Lọc</button>
    </form>

    <div class="admin-table-wrap">
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Mã</th>
                    <th>Loại</th>
                    <th>Giá trị</th>
                    <th>Đơn tối thiểu</th>
                    <th>Đã dùng</th>
                    <th>Hết hạn</th>
                    <th>Trạng thái</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                @forelse($coupons as $c)
                    <tr>
                        <td><strong>{{ $c->code }}</strong></td>
                        <td>{{ $c->type === 'percent' ? '%' : 'Cố định' }}</td>
                        <td>{{ $c->type === 'percent' ? $c->value . '%' : number_format($c->value, 0, ',', '.') . ' ₫' }}</td>
                        <td>{{ number_format($c->min_order, 0, ',', '.') }} ₫</td>
                        <td>{{ $c->used_count }}{{ $c->max_uses ? ' / ' . $c->max_uses : '' }}</td>
                        <td>{{ $c->expires_at?->format('d/m/Y') ?? '—' }}</td>
                        <td><span class="status-pill" style="{{ $c->active ? 'background:#dcfce7;color:#166534' : 'background:#fee2e2;color:#991b1b' }}">{{ $c->active ? 'Bật' : 'Tắt' }}</span></td>
                        <td class="admin-table__actions">
                            <a href="{{ route('admin.coupons.edit', $c) }}" class="admin-btn admin-btn--ghost">Sửa</a>
                            <form method="POST" action="{{ route('admin.coupons.destroy', $c) }}" onsubmit="return confirm('Xoá mã này?');">
                                @csrf @method('DELETE')
                                <button type="submit" class="admin-btn admin-btn--danger">Xoá</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="8" class="admin-empty">Chưa có mã giảm giá.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

    @if($coupons->hasPages())
        {{ $coupons->links('vendor.pagination.cozy') }}
    @endif
</div>
@endsection
