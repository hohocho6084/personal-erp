import { Component, useEffect, type ReactNode } from 'react';
import { Outlet, useLocation, useMatches } from 'react-router';
import { useBreakpoint } from '../../platform/breakpoint';
import { OverlayHost } from '../../platform/overlay/OverlayHost';
import { useOverlays } from '../../platform/overlay/store';
import { useQuickAddShortcuts } from '../../modules/quickadd';
import { ToastHost } from '../../ui/ToastHost';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div role="alert" className="p-6 text-sm">
          문제가 발생했습니다. 새로고침해 주세요.
        </div>
      );
    return this.props.children;
  }
}

export function AppShell() {
  const { tier, presentation } = useBreakpoint();
  const matches = useMatches();
  const location = useLocation();
  const title = (matches.at(-1)?.handle as { title?: string } | undefined)?.title ?? 'MY.ERP';
  const mobile = presentation === 'mobile';
  useQuickAddShortcuts();

  useEffect(() => {
    document.title = `${title} · MY.ERP`;
  }, [title]);

  // Page 이동 시 열려 있던 Overlay(더보기 등)는 닫는다.
  useEffect(() => {
    useOverlays.getState().closeAll();
  }, [location.pathname]);

  return (
    <div className="flex h-full">
      {tier === 'desktop' && <Sidebar rail={false} />}
      {tier === 'tablet' && <Sidebar rail />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar mobile={mobile} title={title} />
        <main className={`flex-1 overflow-auto p-6 ${mobile ? 'pb-20' : ''}`}>
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      {mobile && <BottomNav />}
      <OverlayHost />
      <ToastHost />
    </div>
  );
}
