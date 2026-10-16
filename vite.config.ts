import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// 운영 빌드에서만 CSP(네트워크 호출 0)를 삽입한다. Dev 서버는 HMR 인라인 스크립트가 필요하다.
const csp = {
  name: 'myerp-csp',
  apply: 'build' as const,
  transformIndexHtml() {
    return [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content:
            "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self'",
        },
        injectTo: 'head-prepend' as const,
      },
    ];
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), csp],
});
