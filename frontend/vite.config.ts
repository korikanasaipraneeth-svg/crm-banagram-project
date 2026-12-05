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
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  server: {
    host: true,
    port: 3000,
    open: 'http://localhost:3000',
    proxy: {
      '/health': {
        target: process.env.VITE_BACKEND_URL || `http://127.0.0.1:${process.env.BACKEND_PORT || 5000}`,
        changeOrigin: true,
      },
      '/api': {
        target: process.env.VITE_BACKEND_URL || `http://127.0.0.1:${process.env.BACKEND_PORT || 5000}`,
        changeOrigin: true,
        secure: false,
        ws: true,
        configure: (proxy) => {
          const originalEmit = proxy.emit;
          proxy.emit = function (event: string, ...args: any[]) {
            if (event === 'error') {
              const [err, req, res] = args;
              const isStreamingOrEvent =
                Boolean(
                  (req && req.url && (
                    req.url.includes('/events') ||
                    req.url.includes('/stream') ||
                    req.url.includes('/realtime') ||
                    req.url.includes('/telemetry') ||
                    req.url.includes('/sse')
                  )) ||
                  (req && req.headers && req.headers['accept']?.includes('text/event-stream'))
                );

              if (isStreamingOrEvent) {
                if (res && 'writeHead' in res && !res.headersSent && !res.writableEnded) {
                  try {
                    res.end();
                  } catch (_) {}
                }
                return false;
              }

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
                    res.writeHead(502, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: false, message: 'Backend service temporarily offline or restarting.' }));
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
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            return 'vendor-libs';
          }
        },
      },
    },
  },
});

