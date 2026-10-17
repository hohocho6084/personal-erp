// 개발/테스트 전용 Test Hook (TD-D10). main.tsx에서 DEV 가드 뒤에 동적 import 한다.
import { createElement } from 'react';
import { setNow, resetNow } from './clock';
import { openOverlay, useOverlays, type OverlayKind } from './overlay/store';
import { openConfirm } from './overlay/OverlayHost';
import { showToast } from './toast';
import { pushUndo } from './undo';
import { db, TABLE_NAMES, type TableName } from './storage/db';
import { fault } from './storage/faultInjection';
import { clearLocalStore, useSettings } from './storage/localStore';
import { repos } from './storage/repositories';
import { getMailProvider, setMailProvider } from '../integrations/mail';
import { NullProvider } from '../integrations/mail/NullProvider';
import { MockProvider, MOCK_STORAGE_KEY, type MockState } from '../integrations/mail/MockProvider';
import { mailFixtures } from '../integrations/mail/mailFixtures';
import { todayStr } from '../domain/dates';
import { calendarFixtures, type CalendarFixtureName } from './testFixtures';
import { financeFixtures, type FinanceFixtureName } from './testFinanceFixtures';
import { memoFixtures, memoLinkFixtures, type MemoFixtureName } from './testMemoFixtures';

const allFixtures: Record<string, () => SeedData> = { ...calendarFixtures, ...financeFixtures, ...memoFixtures, ...memoLinkFixtures };

type SeedData = Partial<Record<TableName, unknown[]>>;

export const testHooks = {
  setNow,
  async seed(data: SeedData): Promise<void> {
    for (const name of TABLE_NAMES) {
      const rows = data[name];
      if (rows?.length) await db.table(name).bulkPut(rows);
    }
  },
  /** 이름 있는 Seed Fixture(예: 'calendar-basic' · 'finance-basic'). 기존 데이터에 추가한다. */
  async seedFixture(name: CalendarFixtureName | FinanceFixtureName | MemoFixtureName): Promise<void> {
    await testHooks.seed(allFixtures[name]());
  },
  /** QA 보조: 내 카테고리를 비운다(Empty 상태 재현) */
  async clearCategories(): Promise<void> {
    await db.categories.clear();
  },
  fixtureNames: Object.keys(allFixtures),
  async reset(): Promise<void> {
    resetNow();
    fault.clear();
    await Promise.all(TABLE_NAMES.map((n) => db.table(n).clear()));
    clearLocalStore();
    setMailProvider(new NullProvider());
  },
  fault,
  // QA 보조: 기능 화면이 없는 Unit에서 Overlay/Toast Primitive를 재현한다.
  overlay: {
    open(kind: Exclude<OverlayKind, 'confirm'>, title = '테스트 Overlay'): string {
      return openOverlay({
        kind,
        title,
        render: () =>
          createElement('div', null, createElement('button', { type: 'button' }, '내용 버튼')),
      });
    },
    confirm(title = '삭제할까요?'): string {
      return openConfirm({ title, message: '확인 메시지', confirmLabel: '삭제', destructive: true, onConfirm: () => {} });
    },
    closeAll: () => useOverlays.getState().closeAll(),
  },
  toast: { show: (message: string) => showToast({ message }), undo: (message: string, onRestore?: () => void) => pushUndo({ message, restore: onRestore ?? (() => {}) }) },
  nowStr: todayStr,
  /** Repository 쓰기 경로 검증용(장애 주입 확인) */
  async writeTx(): Promise<void> {
    await repos.transactions.put({
      id: 'hook-tx', type: 'expense', title: 'hook', amount: 1, categoryId: 'cat_food',
      date: todayStr(), method: 'cash', createdAt: '', updatedAt: '',
    });
  },
  settings: {
    get: () => useSettings.getState().weekStart,
    setWeekStart: (v: 'mon' | 'sun') => useSettings.getState().setWeekStart(v),
  },
  /** Mail Mock 제어(TD-D10). 처음 호출하면 MockProvider 가 활성화된다. 상태는 새로고침 후에도 유지(localStorage dev key). */
  mail: {
    fixtureNames: Object.keys(mailFixtures),
    setState(patch: Partial<MockState>): void {
      let p = getMailProvider();
      if (!(p instanceof MockProvider)) {
        p = new MockProvider();
        setMailProvider(p);
      }
      (p as MockProvider).setState(patch);
    },
    /** Null Provider(운영 기본)로 되돌린다 */
    reset(): void {
      localStorage.removeItem(MOCK_STORAGE_KEY);
      setMailProvider(new NullProvider());
    },
  },
  tables: [...TABLE_NAMES] as string[],
  async dump(table: TableName): Promise<unknown[]> {
    return db.table(table).toArray();
  },
};

declare global {
  interface Window {
    __myerp: typeof testHooks;
  }
}

export function installTestHooks(): void {
  window.__myerp = testHooks;
}
