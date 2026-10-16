import { db } from '../db';
import { createRepository } from './base';

export const repos = {
  events: createRepository('events', db.events),
  memos: createRepository('memos', db.memos),
  transactions: createRepository('transactions', db.transactions),
  categories: createRepository('categories', db.categories),
  budgets: createRepository('budgets', db.budgets),
  recurringRules: createRepository('recurringRules', db.recurringRules),
  receipts: createRepository('receipts', db.receipts),
};
