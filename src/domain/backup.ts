import { z } from 'zod';
import { db } from '../platform/storage/db';
import { applyFault, fault } from '../platform/storage/faultInjection';
import { KEYS, readSettings, useSettings } from '../platform/storage/localStore';
import { useDashboardLayout } from '../platform/storage/dashboardLayoutStore';
import { commitUndo } from '../platform/undo';
import { now } from '../platform/clock';
import { DEFAULT_CATEGORIES } from './categories';
import { parseStoredLayout } from './dashboardLayout';

// Backup / Restore (TD-D20). zod Schema + 참조 무결성 -> 사용자 확인 -> Dexie 단일 Transaction 대체.
export const BACKUP_APP = 'myerp';
export const BACKUP_SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const method = z.enum(['credit', 'debit', 'cash', 'transfer', 'etc']);
const str = z.string();

const eventRow = z.object({
  id: str.min(1),
  title: str,
  date,
  allDay: z.boolean(),
  startTime: time.optional(),
  endTime: time.optional(),
  repeat: z
    .object({
      freq: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
      weekdays: z.array(z.number().int().min(0).max(6)).optional(),
      until: date.optional(),
    })
    .optional(),
  exdates: z.array(date),
  note: str.optional(),
  createdAt: str,
  updatedAt: str,
});

const memoRow = z.object({
  id: str.min(1),
  body: str,
  description: str.optional(),
  isTask: z.boolean(),
  done: z.boolean(),
  doneAt: str.optional(),
  dueDate: date.optional(),
  linkedEventId: str.optional(),
  linkedTransactionId: str.optional(),
  createdAt: str,
  updatedAt: str,
});

// receiptId 는 일부러 Schema 에 없다: 영수증 이미지는 백업하지 않으므로 파일에 있어도 버린다.
const transactionRow = z.object({
  id: str.min(1),
  type: z.enum(['income', 'expense']),
  title: str,
  amount: z.number().int().nonnegative(),
  categoryId: str.min(1),
  date,
  method,
  memo: str.optional(),
  recurringRuleId: str.optional(),
  recurringOccurrence: str.optional(),
  createdAt: str,
  updatedAt: str,
});

const categoryRow = z.object({ id: str.min(1), name: str.min(1), createdAt: str });
const budgetRow = z.object({ effectiveMonth: z.string().regex(/^\d{4}-\d{2}$/), amount: z.number().int().nonnegative() });
const ruleRow = z.object({
  id: str.min(1),
  title: str,
  amount: z.number().int().nonnegative(),
  categoryId: str.min(1),
  method,
  freq: z.enum(['weekly', 'monthly', 'yearly']),
  startDate: date,
  createdAt: str,
});

export const backupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: str.refine((s) => !Number.isNaN(Date.parse(s))),
  data: z.object({
    events: z.array(eventRow),
    transactions: z.array(transactionRow),
    categories: z.array(categoryRow),
    budgets: z.array(budgetRow),
    recurringRules: z.array(ruleRow),
    memos: z.array(memoRow),
  }),
  settings: z.object({ weekStart: z.enum(['mon', 'sun']) }),
  // 값 검증은 복원 시 parseStoredLayout 이 한다(잘못된 Device Layout 만 Default 로 복구, TD-D20).
  dashboardLayout: z.unknown(),
});
export type BackupFile = z.infer<typeof backupSchema>;

export type ValidateResult = { ok: true; backup: BackupFile; summary: string[] } | { ok: false };

function unique(ids: string[]): boolean {
  return new Set(ids).size === ids.length;
}

/** 참조 무결성 · 중복 ID. 하나라도 어긋나면 false. */
export function checkIntegrity(b: BackupFile): boolean {
  const d = b.data;
  const cats = new Set([...DEFAULT_CATEGORIES.map((c) => c.id), ...d.categories.map((c) => c.id)]);
  const names = [...DEFAULT_CATEGORIES.map((c) => c.name), ...d.categories.map((c) => c.name)];
  return (
    unique(d.events.map((x) => x.id)) &&
    unique(d.memos.map((x) => x.id)) &&
    unique(d.transactions.map((x) => x.id)) &&
    unique(d.categories.map((x) => x.id)) &&
    unique(d.budgets.map((x) => x.effectiveMonth)) &&
    unique(d.recurringRules.map((x) => x.id)) &&
    unique(names) &&
    !d.categories.some((c) => DEFAULT_CATEGORIES.some((x) => x.id === c.id)) &&
    d.transactions.every((t) => cats.has(t.categoryId)) &&
    d.recurringRules.every((r) => cats.has(r.categoryId))
  );
}

/** 포함 항목 요약(State C). 비어 있지 않은 항목 + 설정. */
export function summarize(b: BackupFile): string[] {
  const d = b.data;
  const out: string[] = [];
  if (d.events.length) out.push('일정');
  if (d.transactions.length) out.push('거래');
  if (d.categories.length) out.push('카테고리');
  if (d.budgets.length) out.push('예산');
  if (d.recurringRules.length) out.push('반복 결제');
  if (d.memos.length) out.push('메모');
  out.push('설정');
  return out;
}

/** 파일 본문 -> 검증. 어떤 이유로든 실패하면 { ok:false } (기존 데이터는 건드리지 않는다). */
export function validateBackupText(text: string): ValidateResult {
  try {
    const parsed = backupSchema.safeParse(JSON.parse(text));
    if (!parsed.success || !checkIntegrity(parsed.data)) return { ok: false };
    return { ok: true, backup: parsed.data, summary: summarize(parsed.data) };
  } catch {
    return { ok: false };
  }
}

export function backupFileName(d = now()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `myerp-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/** 현재 데이터 -> 백업 객체. 영수증 Blob / receiptId 는 포함하지 않는다. */
export async function buildBackup(): Promise<BackupFile> {
  const data = await db.transaction('r', [db.events, db.memos, db.transactions, db.categories, db.budgets, db.recurringRules], async () => ({
    events: await db.events.toArray(),
    transactions: (await db.transactions.toArray()).map((t) => {
      const copy = { ...t };
      delete copy.receiptId;
      return copy;
    }),
    categories: await db.categories.toArray(),
    budgets: await db.budgets.toArray(),
    recurringRules: await db.recurringRules.toArray(),
    memos: await db.memos.toArray(),
  }));
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now().toISOString(),
    data: data as BackupFile['data'],
    settings: { weekStart: readSettings().weekStart },
    dashboardLayout: parseStoredLayout(localStorage.getItem(KEYS.dashboardLayout)),
  };
}

/** 단일 Transaction 으로 전 Table 대체. 실패하면 Rollback 되어 기존 데이터 불변. localStorage 는 성공 후에만 반영. */
export async function restoreBackup(b: BackupFile): Promise<void> {
  await applyFault('restore.write'); // delay 모드는 Transaction 밖에서 소화한다(Dexie Tx 는 외부 Timer 를 기다리지 못한다)
  commitUndo(); // 진행 중 Undo 정리
  const d = b.data;
  const failMid = () => {
    if (fault.list().some((f) => f.mode === 'fail' && (f.target === 'restore.write' || f.target.endsWith('.write')))) {
      throw new Error('Injected failure: restore.write');
    }
  };
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear())); // receipts 포함
    await db.events.bulkAdd(d.events);
    await db.transactions.bulkAdd(d.transactions);
    failMid();
    await db.categories.bulkAdd(d.categories);
    await db.budgets.bulkAdd(d.budgets);
    await db.recurringRules.bulkAdd(d.recurringRules);
    await db.memos.bulkAdd(d.memos);
  });
  localStorage.setItem(KEYS.settings, JSON.stringify({ weekStart: b.settings.weekStart }));
  const layout = parseStoredLayout(JSON.stringify(b.dashboardLayout ?? null));
  if ((!layout.desktop && !layout.mobile)) localStorage.removeItem(KEYS.dashboardLayout);
  else localStorage.setItem(KEYS.dashboardLayout, JSON.stringify(layout));
  useSettings.getState().reload();
  useDashboardLayout.getState().reload();
}
