@extends('layouts.public')

@section('title', 'Đơn ' . $order['id'] . ' — CozyYarn')

@php
    use App\Support\OrderStatus;
    $statusMap = [
        'pending'          => ['Chờ xác nhận',            '#fff6cc', '#9a7a1f'],
        'placed'           => ['Đã đặt hàng',             '#fff6cc', '#9a7a1f'],
        'confirmed'        => ['Chờ lấy hàng',            '#e0f0ff', '#2c5580'],
        'shipping'         => ['Chờ giao hàng',           '#fde4ee', '#b55a82'],
        'delivered'        => ['Đã giao — chờ hoàn tất',  '#c3e8d5', '#3d7a52'],
        'received'         => ['Hoàn tất',                '#d4efdb', '#2f6a42'],
        'cancelled'        => ['Đã huỷ',                  '#ffe0e0', '#a63652'],
        'return_requested' => ['Đang xử lý hoàn tiền',    '#fff0d9', '#b15e1f'],
        'returned'         => ['Đã hoàn tiền',            '#e4dcf5', '#5b4ba5'],
    ];
    $payMap = [
        'cod'  => 'Thanh toán khi nhận hàng (COD)',
        'bank' => 'Chuyển khoản ngân hàng',
        'momo' => 'Ví MoMo',
    ];
    $stageKey  = OrderStatus::stageOf($order);
    [$statusText, $statusBg, $statusColor] = $statusMap[$stageKey] ?? $statusMap['pending'];
    $payText = $payMap[$order['payment']] ?? $order['payment'];
    $canCancel           ??= false;
    $canReturn           ??= false;
    $canConfirmReceived  ??= false;
@endphp

@section('content')
<section class="acc-page">
    <div class="acc-page__inner">
        <div class="acc-page__head">
            <span class="section-chip">Tài khoản</span>
            <h1 class="acc-page__title">Chi tiết đơn hàng</h1>
            <p class="acc-page__sub">
                <a href="{{ route('user.orders') }}">← Quay lại danh sách đơn</a>
            </p>
        </div>

        <div class="acc-layout">
            @include('user.account._sidebar', ['active' => 'orders'])

            <div class="acc-content">
                <div class="od-hero">
                    <div class="od-hero__left">
                        <span class="od-hero__label">Mã đơn hàng</span>
                        <strong class="od-hero__id">#{{ $order['id'] }}</strong>
                        <span class="od-hero__date">Đặt lúc {{ \Carbon\Carbon::parse($order['created_at'])->format('H:i · d/m/Y') }}</span>
                    </div>
                    <span class="order-card__status od-hero__status" style="background:{{ $statusBg }};color:{{ $statusColor }}">
                        {{ $statusText }}
                    </span>
                </div>

                {{-- TIMELINE --}}
                <section class="co-card" id="trang-thai">
                    <h3 class="co-card__title">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                        Tiến độ đơn hàng
                    </h3>

                    @if($timeline['cancelled'])
                        <div class="cart-alert" style="text-align:center">
                            Đơn hàng đã bị huỷ.
                            @if(!empty($order['cancel_reason']))
                                <br><small>Lý do: {{ $order['cancel_reason'] }}</small>
                            @endif
                        </div>
                    @elseif(\in_array($rawStatus, ['returned', 'return_requested'], true))
                        <div class="cart-alert" style="text-align:center">
                            @if($rawStatus === 'returned')
                                Đã hoàn tiền thành công cho đơn hàng này.
                            @else
                                Shop đang xử lý yêu cầu trả hàng & hoàn tiền của bạn.
                            @endif
                            @if(!empty($order['return_reason']))
                                <br><small>Lý do: {{ $order['return_reason'] }}</small>
                            @endif
                        </div>

                        @if(!empty($order['return_images']) || !empty($order['return_video']))
                            <div class="od-return__evidence">
                                <h4>Bằng chứng đã gửi</h4>
                                <div class="od-return__evidence-grid">
                                    @foreach($order['return_images'] ?? [] as $img)
                                        <a href="{{ $img }}" target="_blank" rel="noopener" class="od-return__evidence-item">
                                            <img src="{{ $img }}" alt="Bằng chứng" loading="lazy">
                                        </a>
                                    @endforeach
                                    @if(!empty($order['return_video']))
                                        <div class="od-return__evidence-item od-return__evidence-item--video">
                                            <video src="{{ $order['return_video'] }}" controls preload="metadata"></video>
                                        </div>
                                    @endif
                                </div>
                            </div>
                        @endif
                    @elseif($rawStatus === 'received')
                        <div class="cart-alert cart-alert--success" style="text-align:center">
                            ✓ Đã xác nhận nhận hàng
                            @if(!empty($order['received_at']))
                                <br><small>Vào {{ \Carbon\Carbon::parse($order['received_at'])->format('H:i · d/m/Y') }}</small>
                            @endif
                        </div>
                    @else
                        <ol class="timeline" style="--step-count: {{ count($timeline['steps']) }}">
                            @foreach($timeline['steps'] as $i => $step)
                                <li class="timeline__step @if($step['is_done']) is-done @endif @if($step['is_current']) is-current @endif">
                                    <span class="timeline__dot">
                                        @if($step['is_done'])
                                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 8l3 3 7-7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                        @elseif($step['is_current'])
                                            <span class="timeline__pulse"></span>
                                        @else
                                            {{ $i + 1 }}
                                        @endif
                                    </span>
                                    <span class="timeline__label">{{ $step['label'] }}</span>
                                    <span class="timeline__time @if($step['is_future']) timeline__time--future @endif" title="{{ $step['at_full'] }}">
                                        @if($step['is_future'])
                                            Dự kiến {{ $step['at_short'] }}
                                        @else
                                            {{ $step['at_short'] }}
                                        @endif
                                    </span>
                                </li>
                            @endforeach
                        </ol>
                        <p class="timeline__note">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
                            Trạng thái sẽ tự động cập nhật theo thời gian.
                            @if(!$canReview)
                                Bạn sẽ có thể đánh giá sản phẩm sau khi xác nhận đã nhận được hàng.
                            @endif
                        </p>
                    @endif
                </section>

                @if($canConfirmReceived && $canReturn)
                    {{-- Khi đơn đã giao: user chọn 1 trong 2 — xác nhận nhận hàng HOẶC trả hàng & hoàn tiền --}}
                    <section class="co-card od-actions-card od-actions-card--delivered">
                        <h3 class="co-card__title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12l5 5L20 7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                            Đơn đã giao — hãy kiểm tra sản phẩm
                        </h3>
                        <p class="od-actions__lead">
                            Nếu sản phẩm đúng như mô tả, hãy bấm <strong>Đã nhận hàng</strong> để hoàn tất đơn.
                            Nếu có vấn đề, bạn có thể yêu cầu <strong>trả hàng & hoàn tiền</strong>.
                        </p>
                        <div class="od-actions od-actions--split">
                            <form method="POST" action="{{ route('user.orders.confirm', ['id' => $order['id']]) }}"
                                  class="od-action-form od-action-form--primary"
                                  onsubmit="return confirm('Xác nhận bạn đã nhận được hàng đầy đủ và đúng mô tả?');">
                                @csrf
                                <div class="od-action-form__intro">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M5 12l5 5L20 7" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    <div>
                                        <strong>Đã nhận hàng đầy đủ</strong>
                                        <small>Hoàn tất đơn và mở ô viết đánh giá.</small>
                                    </div>
                                </div>
                                <button type="submit" class="cart-btn cart-btn--primary">Xác nhận đã nhận hàng</button>
                            </form>
                            <form method="POST" action="{{ route('user.orders.return', ['id' => $order['id']]) }}"
                                  class="od-action-form"
                                  enctype="multipart/form-data"
                                  data-return-form
                                  onsubmit="return confirm('Gửi yêu cầu trả hàng & hoàn tiền cho đơn này?');">
                                @csrf
                                <div class="od-action-form__intro">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M3 7l3-3 3 3M6 4v10a4 4 0 0 0 4 4h10" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    <div>
                                        <strong>Trả hàng & hoàn tiền</strong>
                                        <small>Có vấn đề về chất lượng hoặc sai sản phẩm?</small>
                                    </div>
                                </div>

                                @if($errors->any())
                                    <div class="od-return__errors">
                                        @foreach($errors->all() as $err)
                                            <div>⚠ {{ $err }}</div>
                                        @endforeach
                                    </div>
                                @endif

                                <label for="returnReason">Lý do trả hàng</label>
                                <textarea id="returnReason" name="reason" rows="2" maxlength="300"
                                          placeholder="VD: Sản phẩm không đúng mô tả, bị lỗi, giao thiếu..."></textarea>

                                <div class="od-return__media">
                                    <label class="od-return__media-label">
                                        Bằng chứng <span class="od-return__required">(bắt buộc: 3 ảnh + 1 video)</span>
                                    </label>
                                    <div class="od-return__slots">
                                        @for($i = 0; $i < 3; $i++)
                                            <label class="od-return__slot od-return__slot--image" data-return-slot="image">
                                                <input type="file" name="images[]" accept="image/jpeg,image/png,image/webp" hidden data-return-image>
                                                <div class="od-return__slot-empty">
                                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M21 17l-5-5-9 9"/></svg>
                                                    <small>Ảnh {{ $i + 1 }}</small>
                                                </div>
                                                <div class="od-return__slot-preview" hidden>
                                                    <img alt="">
                                                    <button type="button" class="od-return__slot-remove" aria-label="Bỏ ảnh" data-return-slot-remove>×</button>
                                                </div>
                                            </label>
                                        @endfor
                                        <label class="od-return__slot od-return__slot--video" data-return-slot="video">
                                            <input type="file" name="video" accept="video/mp4,video/quicktime,video/webm,video/x-matroska" hidden data-return-video>
                                            <div class="od-return__slot-empty">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="M17 10l4-2v8l-4-2z"/></svg>
                                                <small>Video</small>
                                            </div>
                                            <div class="od-return__slot-preview" hidden>
                                                <video muted playsinline></video>
                                                <button type="button" class="od-return__slot-remove" aria-label="Bỏ video" data-return-slot-remove>×</button>
                                            </div>
                                        </label>
                                    </div>
                                    <small class="od-return__hint">Ảnh ≤ 5MB (jpg/png/webp) · Video ≤ 50MB (mp4/mov/webm/mkv)</small>
                                </div>

                                <button type="submit" class="cart-btn cart-btn--warning" data-return-submit disabled>
                                    Yêu cầu trả hàng & hoàn tiền
                                </button>
                            </form>
                        </div>
                    </section>
                @elseif($canCancel)
                    <section class="co-card od-actions-card">
                        <h3 class="co-card__title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>
                            Thao tác
                        </h3>
                        <div class="od-actions">
                            <form method="POST" action="{{ route('user.orders.cancel', ['id' => $order['id']]) }}"
                                  class="od-action-form"
                                  onsubmit="return confirm('Bạn chắc chắn muốn huỷ đơn này?');">
                                @csrf
                                <label for="cancelReason">Lý do huỷ đơn (tuỳ chọn)</label>
                                <textarea id="cancelReason" name="reason" rows="2" maxlength="300"
                                          placeholder="VD: Đặt nhầm sản phẩm, muốn đổi size..."></textarea>
                                <button type="submit" class="cart-btn cart-btn--danger">Huỷ đơn hàng</button>
                            </form>
                        </div>
                    </section>
                @endif

                <div class="success-grid">
                    <section class="co-card">
                        <h3 class="co-card__title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.9-3.1-7-7-7Z"/><circle cx="12" cy="9" r="2.5"/></svg>
                            Thông tin giao hàng
                        </h3>
                        <ul class="success-info">
                            <li><span>Người nhận</span><strong>{{ $order['name'] }}</strong></li>
                            <li><span>Số điện thoại</span><strong>{{ $order['phone'] }}</strong></li>
                            <li><span>Địa chỉ</span><strong>{{ $order['address'] }}, {{ $order['district'] }}, {{ $order['province'] }}</strong></li>
                            @if(!empty($order['note']))
                                <li><span>Ghi chú</span><strong>{{ $order['note'] }}</strong></li>
                            @endif
                            <li><span>Thanh toán</span><strong>{{ $payText }}</strong></li>
                        </ul>
                    </section>

                    <section class="co-card">
                        <h3 class="co-card__title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v6h6"/></svg>
                            Thanh toán
                        </h3>
                        <div class="co-summary__row">
                            <span>Tạm tính</span>
                            <strong>{{ number_format($order['subtotal'], 0, ',', '.') }} ₫</strong>
                        </div>
                        <div class="co-summary__row">
                            <span>Phí vận chuyển</span>
                            @if($order['shippingFee'] === 0)
                                <strong style="color:#3d7a52">Miễn phí</strong>
                            @else
                                <strong>{{ number_format($order['shippingFee'], 0, ',', '.') }} ₫</strong>
                            @endif
                        </div>
                        @if(($order['discount'] ?? 0) > 0)
                        <div class="co-summary__row">
                            <span>Giảm giá @if(!empty($order['discount_code']))({{ $order['discount_code'] }})@endif</span>
                            <strong style="color:#3d7a52">-{{ money((int) $order['discount']) }}</strong>
                        </div>
                        @endif
                        <div class="co-summary__total">
                            <span>Tổng cộng</span>
                            <strong>{{ number_format($order['total'], 0, ',', '.') }} ₫</strong>
                        </div>
                    </section>
                </div>

                {{-- ITEMS + REVIEW FORMS --}}
                <section class="co-card">
                    <h3 class="co-card__title">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h12"/></svg>
                        Sản phẩm ({{ count($order['items']) }})
                    </h3>

                    <div class="od-items">
                        @foreach($order['items'] as $item)
                            @php
                                $itemKey = $item['key'] ?? '';
                                $existingReview = $itemReviews[$itemKey] ?? null;
                            @endphp
                            <article class="od-item">
                                <div class="od-item__main">
                                    <a href="{{ route('shop.product', ['category' => $item['category'], 'product' => $item['slug']]) }}" class="od-item__img">
                                        <img src="{{ $item['image'] ?? '/images/1.jpg' }}" alt="{{ $item['name'] }}">
                                        <span class="co-item__qty">{{ $item['qty'] }}</span>
                                    </a>
                                    <div class="od-item__body">
                                        <a href="{{ route('shop.product', ['category' => $item['category'], 'product' => $item['slug']]) }}" class="od-item__name">{{ $item['name'] }}</a>
                                        @if(!empty($item['variant']) || !empty($item['size']))
                                            <span class="od-item__meta">
                                                @if(!empty($item['variant'])){{ $item['variant'] }}@endif
                                                @if(!empty($item['variant']) && !empty($item['size'])) · @endif
                                                @if(!empty($item['size'])){{ $item['size'] }}@endif
                                            </span>
                                        @endif
                                    </div>
                                    <div class="od-item__price">{{ number_format($item['price'] * $item['qty'], 0, ',', '.') }} ₫</div>
                                </div>

                                @if($existingReview)
                                    {{-- Đã đánh giá --}}
                                    <div class="od-review od-review--done">
                                        <div class="od-review__head">
                                            <span class="od-review__label">Đánh giá của bạn</span>
                                            <div class="star-row">
                                                @for($s = 1; $s <= 5; $s++)
                                                    <span class="star @if($s <= $existingReview['rating']) is-on @endif">★</span>
                                                @endfor
                                            </div>
                                        </div>
                                        @if(!empty($existingReview['comment']))
                                            <p class="od-review__comment">{{ $existingReview['comment'] }}</p>
                                        @endif
                                        <div class="od-review__foot">
                                            <span class="od-review__date">{{ \Carbon\Carbon::parse($existingReview['created_at'])->format('H:i d/m/Y') }}</span>
                                            <form method="POST" action="{{ route('user.reviews.destroy') }}" onsubmit="return confirm('Xoá đánh giá này?')">
                                                @csrf
                                                @method('DELETE')
                                                <input type="hidden" name="id" value="{{ $existingReview['id'] }}">
                                                <button type="submit" class="od-review__del">Xoá đánh giá</button>
                                            </form>
                                        </div>
                                    </div>
                                @elseif($canReview)
                                    {{-- Form đánh giá --}}
                                    <form method="POST" action="{{ route('user.reviews.store') }}" class="od-review od-review--form" data-review-form>
                                        @csrf
                                        <input type="hidden" name="order_id" value="{{ $order['id'] }}">
                                        <input type="hidden" name="item_key" value="{{ $itemKey }}">
                                        <input type="hidden" name="rating" value="5" data-rating-value>

                                        <div class="od-review__head">
                                            <span class="od-review__label">Đánh giá sản phẩm:</span>
                                            <div class="star-row star-row--input" data-star-input>
                                                @for($s = 1; $s <= 5; $s++)
                                                    <button type="button" class="star @if($s <= 5) is-on @endif" data-value="{{ $s }}" aria-label="{{ $s }} sao">★</button>
                                                @endfor
                                            </div>
                                        </div>
                                        <textarea name="comment" rows="2" placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..." maxlength="1000"></textarea>
                                        <div class="od-review__foot">
                                            <span class="od-review__hint">Tối đa 1000 ký tự</span>
                                            <button type="submit" class="cart-btn cart-btn--primary">Gửi đánh giá</button>
                                        </div>
                                    </form>
                                @endif
                            </article>
                        @endforeach
                    </div>
                </section>
            </div>
        </div>
    </div>
</section>

<script>
(() => {
    // Star rating interaction: click chọn số sao
    document.querySelectorAll('[data-review-form]').forEach(form => {
        const starRow = form.querySelector('[data-star-input]');
        const hidden  = form.querySelector('[data-rating-value]');
        if (!starRow || !hidden) return;

        const stars = starRow.querySelectorAll('.star');
        const paint = (value) => {
            stars.forEach(s => {
                s.classList.toggle('is-on', parseInt(s.dataset.value, 10) <= value);
            });
        };

        stars.forEach(s => {
            s.addEventListener('click', () => {
                const v = parseInt(s.dataset.value, 10);
                hidden.value = v;
                paint(v);
            });
            s.addEventListener('mouseenter', () => paint(parseInt(s.dataset.value, 10)));
        });
        starRow.addEventListener('mouseleave', () => paint(parseInt(hidden.value, 10)));
    });
})();

// ═════ Return form: 3 ảnh + 1 video — preview và disable submit đến khi đủ ═════
(() => {
    const form = document.querySelector('[data-return-form]');
    if (!form) return;

    const slots   = form.querySelectorAll('[data-return-slot]');
    const submit  = form.querySelector('[data-return-submit]');

    const updateSubmitState = () => {
        const imagesOk = Array.from(form.querySelectorAll('[data-return-image]'))
            .every(i => i.files && i.files.length === 1);
        const videoOk = form.querySelector('[data-return-video]').files?.length === 1;
        submit.disabled = !(imagesOk && videoOk);
    };

    slots.forEach(slot => {
        const input    = slot.querySelector('input[type="file"]');
        const empty    = slot.querySelector('.od-return__slot-empty');
        const preview  = slot.querySelector('.od-return__slot-preview');
        const mediaEl  = preview.querySelector('img, video');
        const removeBtn = preview.querySelector('[data-return-slot-remove]');

        input.addEventListener('change', () => {
            const file = input.files?.[0];
            if (!file) {
                preview.hidden = true;
                empty.hidden = false;
                updateSubmitState();
                return;
            }
            const url = URL.createObjectURL(file);
            if (mediaEl.tagName === 'VIDEO') {
                mediaEl.src = url;
            } else {
                mediaEl.src = url;
            }
            empty.hidden = true;
            preview.hidden = false;
            slot.classList.add('is-filled');
            updateSubmitState();
        });

        removeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            input.value = '';
            if (mediaEl.src) URL.revokeObjectURL(mediaEl.src);
            mediaEl.removeAttribute('src');
            preview.hidden = true;
            empty.hidden = false;
            slot.classList.remove('is-filled');
            updateSubmitState();
        });
    });

    updateSubmitState();
})();
</script>
@endsection
