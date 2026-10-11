import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          const originalEmit = proxy.emit;
          proxy.emit = function (event: string, ...args: any[]) {
            if (event === 'error') {
              const [err, req, res] = args;
              if (
                err &&
                (err.code === 'ECONNRESET' ||
                  err.code === 'ECONNABORTED' ||
                  err.code === 'ECONNREFUSED' ||
                  err.code === 'EPIPE' ||
                  err.message?.includes('socket hang up') ||
                  err.message?.includes('ECONNRESET'))
              ) {
                if (res && 'writeHead' in res && !res.headersSent && !res.writableEnded) {
                  try {
                    if (req && req.url && req.url.includes('/events')) {
                      res.end();
                    } else {
                      res.writeHead(502, { 'Content-Type': 'application/json' });
                      res.end(JSON.stringify({ success: false, message: 'Backend service temporarily offline or restarting.' }));
                    }
                  } catch (_) {}
                }
                return false;
              }
            }
            return originalEmit.apply(this, [event, ...args] as any);
          };
        },
      },
    },
  },
});
