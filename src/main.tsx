import './platform/zodConfig';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import './ui/tokens.css';
import { router } from './app/router';
import { initMailProvider } from './integrations/mail';
import { installStorageSync } from './platform/storage/localStore';

async function start() {
  // Test Hook은 개발/테스트 빌드에만 존재한다(TD-D10). 운영 빌드에서는 이 분기가 제거된다.
  if (import.meta.env.DEV || import.meta.env.VITE_ENABLE_TEST_HOOKS === 'true') {
    const { installTestHooks } = await import('./platform/testHooks');
    installTestHooks();
  }
  await initMailProvider();
  installStorageSync();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}

void start();
