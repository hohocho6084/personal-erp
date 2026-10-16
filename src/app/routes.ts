// 모듈 Navigation 정의 (IA5 §2 · §8). 순서 = Sitemap 순서.
export interface NavItem {
  to: string;
  label: string;
  icon: string;
}

export const MODULES: NavItem[] = [
  { to: '/', label: '대시보드', icon: '▦' },
  { to: '/calendar', label: '캘린더', icon: '▤' },
  { to: '/mail', label: '메일', icon: '✉' },
  { to: '/finance', label: '가계부', icon: '₩' },
  { to: '/memo', label: '메모·할 일', icon: '✎' },
];
export const SETTINGS: NavItem = { to: '/settings', label: '설정', icon: '⚙' };

export const FINANCE_TABS = [
  { to: '/finance', label: '거래', end: true },
  { to: '/finance/budget', label: '예산 현황', end: false },
  { to: '/finance/recurring', label: '예정 결제', end: false },
  { to: '/finance/reports', label: '리포트', end: false },
];

export const SETTINGS_TABS = [
  { to: '/settings/integrations', label: '연동' },
  { to: '/settings/general', label: '일반' },
  { to: '/settings/data', label: '데이터 관리' },
];
