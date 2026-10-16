import Dexie, { type Table } from 'dexie';

// Schema v1 (TD §7.1). 이후 Unit은 Schema를 바꾸지 않는다.
// 날짜 'YYYY-MM-DD', 시각 'HH:mm', 금액 = KRW 정수, id = crypto.randomUUID()
export interface EventRecord {
  id: string;
  title: string;
  date: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  repeat?: {
    freq: 'daily' | 'weekly' | 'monthly' | 'yearly';
    weekdays?: number[];
    until?: string;
  };
  exdates: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoRecord {
  id: string;
  body: string;
  description?: string;
  isTask: boolean;
  done: boolean;
  doneAt?: string;
  dueDate?: string;
  linkedEventId?: string;
  linkedTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export type PayMethod = 'credit' | 'debit' | 'cash' | 'transfer' | 'etc';

export interface TransactionRecord {
  id: string;
  type: 'income' | 'expense';
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  method: PayMethod;
  memo?: string;
  receiptId?: string;
  recurringRuleId?: string;
  recurringOccurrence?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  createdAt: string;
}

export interface BudgetRecord {
  effectiveMonth: string; // 'YYYY-MM' (PK)
  amount: number;
}

export interface RecurringRuleRecord {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  method: PayMethod;
  freq: 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  createdAt: string;
}

export interface ReceiptRecord {
  id: string;
  blob: Blob;
  mime: string;
  name: string;
  size: number;
  createdAt: string;
}

export class MyErpDB extends Dexie {
  events!: Table<EventRecord, string>;
  memos!: Table<MemoRecord, string>;
  transactions!: Table<TransactionRecord, string>;
  categories!: Table<CategoryRecord, string>;
  budgets!: Table<BudgetRecord, string>;
  recurringRules!: Table<RecurringRuleRecord, string>;
  receipts!: Table<ReceiptRecord, string>;

  constructor(name = 'myerp') {
    super(name);
    this.version(1).stores({
      events: 'id, date',
      memos: 'id, createdAt, dueDate, linkedEventId, linkedTransactionId',
      transactions: 'id, date, type, categoryId, recurringRuleId',
      categories: 'id, &name',
      budgets: 'effectiveMonth',
      recurringRules: 'id',
      receipts: 'id',
    });
  }
}

export const TABLE_NAMES = [
  'events',
  'memos',
  'transactions',
  'categories',
  'budgets',
  'recurringRules',
  'receipts',
] as const;
export type TableName = (typeof TABLE_NAMES)[number];

export const db = new MyErpDB();
