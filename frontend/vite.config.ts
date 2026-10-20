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
            if (id.includes('recharts') || id.includes('d3-') || id.includes('canvas-confetti')) {
              return 'vendor-charts';
            }
            if (id.includes('three') || id.includes('@react-three')) {
              return 'vendor-three';
            }
            return 'vendor-libs';
          }

          const lower = id.replace(/\\/g, '/').toLowerCase();
          if (lower.includes('/src/pages/auth/')) return 'chunk-pages-auth';
          if (lower.includes('/src/pages/landingpage')) return 'chunk-pages-landing';
          if (lower.includes('/src/components/search/')) return 'chunk-search';
          if (lower.includes('/src/pages/platform/')) return 'chunk-pages-platform';
          if (lower.includes('/src/pages/orgadmin/')) return 'chunk-pages-orgadmin';
          if (lower.includes('/src/pages/department/')) return 'chunk-pages-department';
          if (lower.includes('/src/pages/regional/')) return 'chunk-pages-regional';
          if (lower.includes('/src/pages/sales/')) return 'chunk-pages-sales';
          if (lower.includes('/src/pages/team/')) return 'chunk-pages-team';
          if (lower.includes('/src/pages/executive/')) return 'chunk-pages-executive';
          if (lower.includes('/src/pages/customer/')) return 'chunk-pages-customer';
          if (lower.includes('/src/pages/dashboards/customerportal')) return 'chunk-pages-dashboards-customer';
          if (lower.includes('/src/pages/dashboards/orgadmindashboard')) return 'chunk-pages-dashboards-orgadmin';
          if (lower.includes('/src/pages/dashboards/platformadmindashboard')) return 'chunk-pages-dashboards-platform';
          if (lower.includes('/src/pages/dashboards/salesexecutivedashboard')) return 'chunk-pages-dashboards-sales';
          if (lower.includes('/src/pages/dashboards/')) return 'chunk-pages-dashboards';
          if (lower.includes('/src/pages/modules/')) return 'chunk-pages-modules';
          if (lower.includes('/src/components/crm/')) return 'chunk-components-crm';
          if (lower.includes('/src/components/navigation/')) return 'chunk-navigation';
          if (lower.includes('/src/components/analytics/')) return 'chunk-analytics';
          if (lower.includes('/src/components/ai/')) return 'chunk-ai';
        },
      },
    },
  },
});

