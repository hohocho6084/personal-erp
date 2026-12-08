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

// GitHub Pages 빌드(TD-D22)만 VITE_BASE=/personal-erp/ 로 하위 경로를 쓴다. 기본은 '/'.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss(), csp],
});
