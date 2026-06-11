import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const hmrHost = env.VITE_HMR_HOST || '';
    const isTunnel = Boolean(hmrHost);

    // URL trình duyệt dùng để tải asset — KHÔNG dùng 0.0.0.0 (browser không resolve được).
    const devOrigin = env.VITE_DEV_SERVER_URL
        || (isTunnel ? `https://${hmrHost}` : 'http://127.0.0.1:5173');

    return {
        plugins: [
            laravel({
                input: [
                    'resources/css/app.css',
                    'resources/js/app.js',
                    'resources/css/auth.css',
                    'resources/js/auth-validate.js',
                    'resources/css/home.css',
                    'resources/css/about.css',
                    'resources/js/home.js',
                    'resources/js/public.js',
                    'resources/js/agent.js',
                ],
                refresh: true,
            }),
            tailwindcss(),
        ],
        server: {
            // Chỉ bind 0.0.0.0 khi chạy qua tunnel (cloudflared); local dev dùng 127.0.0.1.
            host: isTunnel ? '0.0.0.0' : '127.0.0.1',
            port: 5173,
            strictPort: true,
            // Ghi vào public/hot — Laravel @vite() đọc URL này thay vì http://0.0.0.0:5173.
            origin: devOrigin,
            cors: true,
            hmr: isTunnel
                ? { host: hmrHost, clientPort: 443, protocol: 'wss' }
                : { host: '127.0.0.1', port: 5173 },
            watch: {
                ignored: ['**/storage/framework/views/**'],
            },
        },
    };
});
