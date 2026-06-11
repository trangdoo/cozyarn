/** Polling 2s — chat + thông báo (không WebSocket). */
const POLL_MS = 2000;

function escHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function fmtChatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return '';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    return `${hh}:${mm} · ${dd}/${mo}`;
}

async function fetchPoll(url) {
    const res = await fetch(url, {
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'same-origin',
    });
    if (!res.ok) throw new Error('poll failed');
    return res.json();
}

function setBadge(el, count, max = 99) {
    if (!el) return;
    const n = Math.max(0, parseInt(count, 10) || 0);
    if (n <= 0) {
        el.hidden = true;
        el.textContent = '';
        return;
    }
    el.hidden = false;
    el.textContent = n > max ? `${max}+` : String(n);
}

function renderUserMessage(msg) {
    const isShop = msg.sender === 'shop';
    const hasImage = Boolean(msg.image);
    const hasContent = Boolean(msg.content);
    const bubbleClass = hasImage && !hasContent ? ' chat-msg__bubble--image-only' : '';
    const avatar = isShop
        ? '<div class="chat-msg__avatar">C</div>'
        : '';
    const image = hasImage
        ? `<a href="${escHtml(msg.image)}" class="chat-msg__image" target="_blank" rel="noopener">
               <img src="${escHtml(msg.image)}" alt="Ảnh đính kèm" loading="lazy">
           </a>`
        : '';
    const text = hasContent ? `<p>${escHtml(msg.content)}</p>` : '';

    const div = document.createElement('div');
    div.className = `chat-msg chat-msg--${msg.sender}`;
    div.dataset.msgId = msg.id;
    div.innerHTML = `${avatar}<div class="chat-msg__bubble${bubbleClass}">${image}${text}<span class="chat-msg__time">${fmtChatTime(msg.created_at)}</span></div>`;
    return div;
}

function renderAdminMessage(msg, lastReadByUser) {
    const isShop = msg.sender === 'shop';
    const seen = isShop && lastReadByUser && (msg.created_at || '') <= lastReadByUser;
    const hasImage = Boolean(msg.image);
    const hasContent = Boolean(msg.content);
    const image = hasImage
        ? `<a href="${escHtml(msg.image)}" target="_blank"><img src="${escHtml(msg.image)}" alt=""></a>`
        : '';
    const text = hasContent ? `<p>${escHtml(msg.content)}</p>` : '';
    let receipt = '';
    if (isShop) {
        receipt = seen
            ? '<span class="admin-chat-msg__seen" title="Đã xem">✓✓</span>'
            : '<span class="admin-chat-msg__sent" title="Đã gửi">✓</span>';
    }

    const div = document.createElement('div');
    div.className = `admin-chat-msg admin-chat-msg--${msg.sender}`;
    div.dataset.msgId = msg.id;
    div.innerHTML = `<div class="admin-chat-msg__bubble">${image}${text}<span class="admin-chat-msg__foot">${fmtChatTime(msg.created_at)} ${receipt}</span></div>`;
    return div;
}

function updateAdminSeen(box, lastReadByUser) {
    if (!lastReadByUser) return;
    box.querySelectorAll('.admin-chat-msg--shop').forEach((node) => {
        const created = node.dataset.createdAt;
        if (!created) return;
        const foot = node.querySelector('.admin-chat-msg__foot');
        if (!foot) return;
        const seen = created <= lastReadByUser;
        foot.querySelector('.admin-chat-msg__seen, .admin-chat-msg__sent')?.remove();
        foot.insertAdjacentHTML('beforeend', seen
            ? '<span class="admin-chat-msg__seen" title="Đã xem">✓✓</span>'
            : '<span class="admin-chat-msg__sent" title="Đã gửi">✓</span>');
    });
}

function initUserNotifPoll() {
    const root = document.querySelector('[data-notif-poll]');
    if (!root) return;

    const url = root.dataset.notifPollUrl;
    const badge = root.querySelector('[data-notif-badge]');
    const listPage = document.querySelector('[data-notif-list]');

    const tick = async () => {
        if (document.hidden) return;
        try {
            const q = listPage ? '?list=1' : '';
            const data = await fetchPoll(url + q);
            setBadge(badge, data.unread_count);

            if (listPage && Array.isArray(data.notifications)) {
                listPage.querySelectorAll('.notif-item').forEach((item) => {
                    const id = item.dataset.notifId;
                    const row = data.notifications.find((n) => n.id === id);
                    if (row) {
                        item.classList.toggle('is-unread', !row.is_read);
                        const dot = item.querySelector('.notif-item__dot');
                        if (dot) dot.hidden = Boolean(row.is_read);
                    }
                });
                const sub = document.querySelector('[data-notif-sub]');
                if (sub) {
                    const n = data.unread_count || 0;
                    sub.innerHTML = n > 0
                        ? `Bạn có <strong>${n}</strong> thông báo chưa đọc.`
                        : 'Tất cả thông báo đã được đọc.';
                }
            }
        } catch (_) { /* ignore */ }
    };

    setInterval(tick, POLL_MS);
}

function initAdminSidebarPoll() {
    const shell = document.querySelector('[data-admin-poll]');
    if (!shell) return;

    const url = shell.dataset.adminPollUrl;
    const ordersBadge = document.querySelector('[data-admin-badge="orders"]');
    const messagesBadge = document.querySelector('[data-admin-badge="messages"]');

    setInterval(async () => {
        if (document.hidden) return;
        try {
            const data = await fetchPoll(url);
            setBadge(ordersBadge, data.unread_orders);
            setBadge(messagesBadge, data.unread_messages);
        } catch (_) { /* ignore */ }
    }, POLL_MS);
}

function updateAdminThreadSidebar(threads) {
    if (!Array.isArray(threads)) return;
    threads.forEach((t) => {
        const link = document.querySelector(`.admin-chat__item[data-thread-id="${t.id}"]`);
        if (!link) return;
        link.classList.toggle('has-unread', (t.unread_count || 0) > 0);
        let badge = link.querySelector('.admin-chat__unread');
        const n = t.unread_count || 0;
        if (n > 0) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'admin-chat__unread';
                link.querySelector('.admin-chat__meta')?.prepend(badge);
            }
            badge.textContent = n > 9 ? '9+' : String(n);
            badge.hidden = false;
        } else if (badge) {
            badge.remove();
        }
        const preview = link.querySelector('.admin-chat__preview');
        if (preview && t.last_preview) preview.textContent = t.last_preview;
        const topic = link.querySelector('.admin-chat__topic');
        if (topic && t.topic) topic.textContent = t.topic;
    });
}

function initChatPoll() {
    const box = document.getElementById('chatMessages');
    if (!box?.dataset.pollUrl) return;

    const url = box.dataset.pollUrl;
    const mode = box.dataset.pollMode || 'user';
    let sinceId = parseInt(box.dataset.lastId || '0', 10) || 0;
    let lastReadByUser = box.dataset.lastReadByUser || '';

    const appendMessages = (messages, payload) => {
        if (!messages?.length) {
            if (mode === 'admin' && payload?.last_read_by_user && payload.last_read_by_user !== lastReadByUser) {
                lastReadByUser = payload.last_read_by_user;
                box.dataset.lastReadByUser = lastReadByUser;
                updateAdminSeen(box, lastReadByUser);
            }
            return;
        }

        const empty = box.querySelector('.chat-empty, .admin-empty');
        empty?.remove();

        const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;

        messages.forEach((msg) => {
            if (box.querySelector(`[data-msg-id="${msg.id}"]`)) return;
            const idNum = parseInt(msg.id, 10);
            if (idNum > sinceId) sinceId = idNum;

            const el = mode === 'admin'
                ? renderAdminMessage(msg, payload?.last_read_by_user || lastReadByUser)
                : renderUserMessage(msg);
            if (mode === 'admin') el.dataset.createdAt = msg.created_at || '';
            box.appendChild(el);
        });

        box.dataset.lastId = String(sinceId);
        if (payload?.last_message_id) {
            sinceId = Math.max(sinceId, payload.last_message_id);
            box.dataset.lastId = String(sinceId);
        }
        if (payload?.last_read_by_user) {
            lastReadByUser = payload.last_read_by_user;
            box.dataset.lastReadByUser = lastReadByUser;
        }

        if (atBottom) box.scrollTop = box.scrollHeight;
    };

    setInterval(async () => {
        if (document.hidden) return;
        try {
            const data = await fetchPoll(`${url}?since_id=${sinceId}`);
            appendMessages(data.messages, data);
            if (mode === 'admin' && data.threads) {
                updateAdminThreadSidebar(data.threads);
            } else if (mode === 'admin' && data.last_preview) {
                const activeId = document.getElementById('chatMessages')?.closest('.admin-chat')?.querySelector('.admin-chat__item.is-active')?.dataset.threadId;
                if (activeId) {
                    const link = document.querySelector(`.admin-chat__item[data-thread-id="${activeId}"]`);
                    const preview = link?.querySelector('.admin-chat__preview');
                    if (preview) preview.textContent = data.last_preview;
                }
            }
        } catch (_) { /* ignore */ }
    }, POLL_MS);
}

document.addEventListener('DOMContentLoaded', () => {
    initUserNotifPoll();
    initAdminSidebarPoll();
    initChatPoll();
});
