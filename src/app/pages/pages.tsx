import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useBreakpoint } from "../../platform/breakpoint";
import { FINANCE_TABS, SETTINGS_TABS } from "../routes";

/** 구현 전 Unit의 자리표시. 사용자용 기능 문구 없음. */
export function RoutePlaceholder({
  title,
  screenId,
}: {
  title: string;
  screenId: string;
}) {
  const { pathname, search } = useLocation();
  return (
    <section data-testid="route-placeholder" data-screen-id={screenId}>
      <h1 className="font-page-title">{title}</h1>
      <p className="mt-2 text-xs">
        {screenId} · {pathname}
        {search}
      </p>
    </section>
  );
}

export function NotFound() {
  return (
    <section>
      <h1 className="font-page-title">페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="mt-4 inline-block text-ink underline">
        대시보드로 이동
      </Link>
    </section>
  );
}

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-control px-3 py-2 text-sm ${isActive ? "bg-surface-3 font-semibold text-ink" : "bg-surface-1 text-ink"}`;

export function FinanceLayout() {
  return (
    <div>
      <nav aria-label="가계부 탭" className="mb-4 flex gap-2 overflow-x-auto">
        {FINANCE_TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={tabClass}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

export function SettingsLayout() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === "mobile";
  return (
    <div>
      <h1 className="font-page-title">설정</h1>
      <p className="mt-1 mb-4 text-sm">
        연동 상태와 공통 환경, 데이터 백업을 관리합니다.
      </p>
      <div className={mobile ? "flex flex-col gap-4" : "flex gap-6"}>
        <nav
          aria-label="설정 탭"
          className={
            mobile ? "flex w-full gap-2" : "flex w-40 shrink-0 flex-col gap-2"
          }
        >
          {SETTINGS_TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={(s) =>
                `${tabClass(s)} ${mobile ? "flex-1 text-center" : ""}`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
