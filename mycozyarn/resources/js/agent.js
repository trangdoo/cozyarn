/** CozyYarn AI Agent — robot fixed + modal chat + SSE */

function escAgent(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function renderAgentMarkdown(text) {
    let s = escAgent(text);
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
        const href = escAgent(url.trim());
        if (!/^(\/|https?:\/\/)/i.test(href)) return `[${label}](${url})`;
        const safe = href.startsWith('/') || href.startsWith(window.location.origin) ? href : '#';
        const target = href.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${safe}"${target}>${label}</a>`;
    });
    // Auto-link bare URLs (https://… or http://…) not already inside an <a> tag
    s = s.replace(/(^|[^"'>])(https?:\/\/[^\s<]+)/gi, (_, pre, url) => {
        const clean = url.replace(/[.,;:!?)]+$/, '');
        const tail = url.slice(clean.length);
        const safe = clean.startsWith(window.location.origin) ? clean : clean;
        const target = ' target="_blank" rel="noopener"';
        return `${pre}<a href="${safe}"${target}>${clean}</a>${tail}`;
    });
    // Auto-link bare relative paths starting with /word… (e.g. /donhang/3, /shop/abc)
    s = s.replace(/(^|[\s(>])(\/[a-z0-9][^\s<]*)/gi, (_, pre, path) => {
        const clean = path.replace(/[.,;:!?)]+$/, '');
        const tail = path.slice(clean.length);
        return `${pre}<a href="${clean}">${clean}</a>${tail}`;
    });
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/_(.+?)_/g, '<em>$1</em>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\n/g, '<br>');
    return s;
}

function appendUserMsg(box, text) {
    const div = document.createElement('div');
    div.className = 'cy-agent__msg cy-agent__msg--user';
    div.innerHTML = `<p>${escAgent(text)}</p>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function createBotMsg(box) {
    const div = document.createElement('div');
    div.className = 'cy-agent__msg cy-agent__msg--bot';
    div.innerHTML = `
        <div class="cy-agent__steps" data-agent-steps hidden></div>
        <p data-agent-reply></p>
        <span class="cy-agent__cursor" data-agent-cursor hidden>|</span>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
}

function setStep(stepsEl, text) {
    if (!stepsEl) return;
    stepsEl.hidden = false;
    const item = document.createElement('div');
    item.className = 'cy-agent__step cy-agent__step--active';
    item.innerHTML = `<span class="cy-agent__step-dot"></span><span>${escAgent(text)}</span>`;
    stepsEl.querySelectorAll('.cy-agent__step--active').forEach((el) => {
        el.classList.remove('cy-agent__step--active');
        el.classList.add('cy-agent__step--done');
    });
    stepsEl.appendChild(item);
    stepsEl.closest('.cy-agent__messages')?.scrollTo({ top: 99999, behavior: 'smooth' });
}

function finishSteps(stepsEl) {
    stepsEl?.querySelectorAll('.cy-agent__step--active').forEach((el) => {
        el.classList.remove('cy-agent__step--active');
        el.classList.add('cy-agent__step--done');
    });
}

function dispatchSseBlock(block, handlers) {
    if (!block.trim()) return;
    let event = 'message';
    let data = '';
    for (const line of block.replace(/\r\n/g, '\n').split('\n')) {
        if (line.startsWith('event: ')) event = line.slice(7).trim();
        else if (line.startsWith('data: ')) data += line.slice(6);
        else if (line.startsWith(':')) continue; // comment / keep-alive
    }
    if (!data) return;
    let payload;
    try {
        payload = JSON.parse(data);
    } catch {
        return;
    }
    handlers[event]?.(payload);
}

async function parseSseStream(response, handlers) {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No stream');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, '\n');
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';

        for (const block of blocks) {
            dispatchSseBlock(block, handlers);
        }
    }

    if (buffer.trim()) {
        dispatchSseBlock(buffer, handlers);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    let root = document.querySelector('[data-agent]');
    if (!root) return;

    // Luôn gắn widget trực tiếp vào body — tránh bị theme filter / overflow của ancestor phá fixed
    if (root.parentElement !== document.body) {
        document.body.appendChild(root);
    }

    const streamUrl = root.dataset.agentStreamUrl || '/agent/chat/stream';
    const panel = root.querySelector('[data-agent-panel]');
    const backdrop = root.querySelector('[data-agent-backdrop]');
    const toggle = root.querySelector('[data-agent-toggle]');
    const closeBtn = root.querySelector('[data-agent-close]');
    const form = root.querySelector('[data-agent-form]');
    const input = root.querySelector('[data-agent-input]');
    const sendBtn = root.querySelector('[data-agent-send]');
    const box = root.querySelector('[data-agent-messages]');
    const csrf = form?.querySelector('input[name="_token"]')?.value;

    let streaming = false;

    const openPanel = () => {
        panel.hidden = false;
        backdrop.hidden = false;
        root.classList.add('is-open');
        document.body.classList.add('cy-agent-open');
        input?.focus();
    };

    const closePanel = () => {
        panel.hidden = true;
        backdrop.hidden = true;
        root.classList.remove('is-open');
        document.body.classList.remove('cy-agent-open');
    };

    toggle?.addEventListener('click', () => {
        if (panel.hidden) openPanel();
        else closePanel();
    });
    closeBtn?.addEventListener('click', closePanel);
    backdrop?.addEventListener('click', closePanel);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && root.classList.contains('is-open')) closePanel();
    });

    input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            form?.requestSubmit();
        }
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = input?.value.trim();
        if (!msg || !box || streaming) return;

        appendUserMsg(box, msg);
        input.value = '';
        sendBtn.disabled = true;
        input.disabled = true;
        streaming = true;

        const botEl = createBotMsg(box);
        const stepsEl = botEl.querySelector('[data-agent-steps]');
        const replyEl = botEl.querySelector('[data-agent-reply]');
        const cursorEl = botEl.querySelector('[data-agent-cursor]');
        let replyText = '';
        let writing = false;

        try {
            const res = await fetch(streamUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'text/event-stream',
                    'X-CSRF-TOKEN': csrf || '',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ message: msg }),
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            await parseSseStream(res, {
                ping: () => {},
                status: (data) => {
                    if (data.text) setStep(stepsEl, data.text);
                    if (data.step === 'writing') {
                        finishSteps(stepsEl);
                        writing = true;
                        cursorEl.hidden = false;
                    }
                },
                token: (data) => {
                    if (!writing) {
                        finishSteps(stepsEl);
                        writing = true;
                        cursorEl.hidden = false;
                    }
                    replyText += data.text || '';
                    replyEl.innerHTML = renderAgentMarkdown(replyText);
                    box.scrollTop = box.scrollHeight;
                },
                done: (data) => {
                    replyText = data.reply || replyText;
                    replyEl.innerHTML = renderAgentMarkdown(replyText);
                    cursorEl.hidden = true;
                    finishSteps(stepsEl);
                },
                error: (data) => {
                    replyEl.innerHTML = `⚠ ${escAgent(data.message || 'Có lỗi xảy ra.')}`;
                    cursorEl.hidden = true;
                },
            });

            if (!replyText && replyEl.textContent === '') {
                replyEl.innerHTML = '⚠ Không nhận được phản hồi.';
            }
        } catch (err) {
            const hint = err?.message?.startsWith('HTTP ')
                ? `Máy chủ trả lỗi ${err.message.replace('HTTP ', '')}. Thử tải lại trang (F5).`
                : 'Không kết nối được agent. Chạy <code>cd agent && .\\run.ps1</code> rồi thử lại.';
            replyEl.innerHTML = `⚠ ${hint}`;
            cursorEl.hidden = true;
        } finally {
            streaming = false;
            sendBtn.disabled = false;
            input.disabled = false;
            input?.focus();
        }
    });
});
