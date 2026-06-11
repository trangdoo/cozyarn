<div class="cy-agent" data-agent data-no-filter
    data-agent-stream-url="{{ $agentStreamUrl }}"
    data-agent-mode="{{ $agentMode ?? 'user' }}"
    data-agent-auth="{{ ($agentMode ?? 'user') === 'admin' || auth()->check() ? '1' : '0' }}"
    data-agent-driver="{{ config('agent.driver', 'rules') }}">

    {{-- Robot cố định — luôn hiển thị khi scroll --}}
    <button type="button" class="cy-agent__robot" data-agent-toggle aria-label="Mở trợ lý AI CozyYarn">
        <span class="cy-agent__robot-pulse" aria-hidden="true"></span>
        <svg class="cy-agent__robot-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="12" y="18" width="40" height="32" rx="10" fill="#7c3aed"/>
            <rect x="18" y="24" width="12" height="12" rx="4" fill="#ede9fe"/>
            <rect x="34" y="24" width="12" height="12" rx="4" fill="#ede9fe"/>
            <circle cx="24" cy="30" r="3" fill="#5b21b6"/>
            <circle cx="40" cy="30" r="3" fill="#5b21b6"/>
            <path d="M26 38h12" stroke="#c4b5fd" stroke-width="2" stroke-linecap="round"/>
            <rect x="28" y="8" width="8" height="8" rx="2" fill="#a855f7"/>
            <path d="M32 8V18" stroke="#a855f7" stroke-width="3"/>
            <circle cx="32" cy="6" r="3" fill="#f59e0b"/>
            <rect x="4" y="26" width="8" height="16" rx="4" fill="#8b5cf6"/>
            <rect x="52" y="26" width="8" height="16" rx="4" fill="#8b5cf6"/>
            <rect x="20" y="50" width="8" height="10" rx="3" fill="#6d28d9"/>
            <rect x="36" y="50" width="8" height="10" rx="3" fill="#6d28d9"/>
        </svg>
        <span class="cy-agent__robot-label">AI</span>
    </button>

    <div class="cy-agent__backdrop" data-agent-backdrop hidden></div>

    {{-- Modal chat giữa màn hình --}}
    <div class="cy-agent__modal" data-agent-panel hidden role="dialog" aria-modal="true" aria-labelledby="cy-agent-title">
        <header class="cy-agent__head">
            <div class="cy-agent__head-brand">
                <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true">
                    <rect x="12" y="18" width="40" height="32" rx="10" fill="#7c3aed"/>
                    <circle cx="24" cy="30" r="3" fill="#ede9fe"/>
                    <circle cx="40" cy="30" r="3" fill="#ede9fe"/>
                </svg>
                <div>
                    <strong id="cy-agent-title">CozyYarn Assistant</strong>
                    <small>
                        @if(($agentMode ?? 'user') === 'admin')
                            Quản trị · thao tác DB an toàn
                        @elseif(auth()->check())
                            {{ auth()->user()->name }} · tư vấn & đơn hàng của bạn
                        @else
                            Khách · tư vấn SP & chính sách · <a href="{{ route('login') }}">Đăng nhập</a> để xem đơn
                        @endif
                    </small>
                </div>
            </div>
            <button type="button" class="cy-agent__close" data-agent-close aria-label="Đóng">×</button>
        </header>

        <div class="cy-agent__messages" data-agent-messages>
            <div class="cy-agent__msg cy-agent__msg--bot">
                <p>
                    @if(($agentMode ?? 'user') === 'admin')
                        Xin chào admin! Mình hỗ trợ tra cứu DB, đơn hàng, khách hàng — thêm/xóa SP cần xác nhận rõ ràng.
                    @elseif(auth()->check())
                        Xin chào {{ auth()->user()->name }}! Hỏi về sản phẩm len, đơn hàng của bạn, hoặc gõ <strong>help</strong>.
                    @else
                        Xin chào! Mình tư vấn len & chính sách shop. <strong>Đăng nhập</strong> để tra cứu đơn hàng của bạn.
                    @endif
                </p>
            </div>
        </div>

        <form class="cy-agent__form" data-agent-form>
            @csrf
            <textarea name="message" rows="2"
                placeholder="{{ ($agentMode ?? 'user') === 'admin' ? 'Tra cứu đơn, khách, thêm/xóa SP (có xác nhận)...' : (auth()->check() ? 'Tư vấn len, đơn của tôi, đơn #12...' : 'Tư vấn len cotton, chính sách đổi trả...') }}"
                maxlength="2000" required data-agent-input></textarea>
            <button type="submit" class="cart-btn cart-btn--primary" data-agent-send aria-label="Gửi">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            </button>
        </form>
    </div>
</div>
