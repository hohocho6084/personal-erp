import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { AppShell } from './shell/AppShell';
import { DayView } from '../modules/calendar/DayView';
import { FinancePage } from '../modules/finance/list/FinancePage';
import { BudgetPage } from '../modules/finance/budget/BudgetPage';
import { ReportsPage } from '../modules/finance/reports/ReportsPage';
import { RecurringPage } from '../modules/finance/recurring/RecurringPage';
import { MailPage } from '../modules/mail/MailPage';
import { IntegrationsPage } from '../modules/settings/integrations/IntegrationsPage';
import { MemoPage } from '../modules/memo/MemoPage';
import { SearchPage } from '../modules/search';
import DashboardPage from '../modules/dashboard/DashboardPage';
import { MonthView } from '../modules/calendar/MonthView';
import { DataPage } from '../modules/settings/data/DataPage';
import { GeneralPage } from '../modules/settings/general/GeneralPage';
import { FinanceLayout, NotFound, SettingsLayout } from './pages/pages';

// Screen ID ↔ Route (TD §4). 구현 전 Unit은 RoutePlaceholder.
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage />, handle: { title: '대시보드' } },
      { path: 'search', element: <SearchPage />, handle: { title: '통합 검색' } },
      { path: 'calendar', element: <MonthView />, handle: { title: '캘린더' } },
      { path: 'calendar/day/:date', element: <DayView />, handle: { title: '캘린더 일 뷰' } },
      { path: 'mail', element: <MailPage />, handle: { title: '메일' } },
      {
        path: 'finance',
        element: <FinanceLayout />,
        children: [
          { index: true, element: <FinancePage />, handle: { title: '가계부' } },
          { path: 'budget', element: <BudgetPage />, handle: { title: '예산 현황' } },
          { path: 'recurring', element: <RecurringPage />, handle: { title: '예정 결제' } },
          { path: 'reports', element: <ReportsPage />, handle: { title: '리포트' } },
        ],
      },
      {
        path: 'settings',
        element: <SettingsLayout />,
        children: [
          { index: true, element: <Navigate to="/settings/integrations" replace /> },
          { path: 'integrations', element: <IntegrationsPage />, handle: { title: '설정 · 연동' } },
          { path: 'general', element: <GeneralPage />, handle: { title: '설정 · 일반' } },
          { path: 'data', element: <DataPage />, handle: { title: '설정 · 데이터 관리' } },
        ],
      },
      { path: 'memo', element: <MemoPage />, handle: { title: '메모·할 일' } },
      { path: '*', element: <NotFound />, handle: { title: '페이지를 찾을 수 없습니다' } },
    ],
  },
];

// Pages 하위 경로(/personal-erp/) 대응. 기본 base '/' 이면 basename 없음.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

export const router = createBrowserRouter(routes, { basename });
