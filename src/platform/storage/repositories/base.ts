import type { Table } from 'dexie';
import { applyFault } from '../faultInjection';

// 모든 읽기/쓰기는 Repository를 거친다(검증 + 장애 주입 훅). 도메인별 Repository는 이 기반 위에 후속 Unit이 추가한다.
export interface Repository<T, K> {
  get(key: K): Promise<T | undefined>;
  list(): Promise<T[]>;
  put(row: T): Promise<void>;
  bulkPut(rows: T[]): Promise<void>;
  delete(key: K): Promise<void>;
  clear(): Promise<void>;
}

export function createRepository<T, K>(name: string, table: Table<T, K>): Repository<T, K> {
  const read = `${name}.read`;
  const write = `${name}.write`;
  return {
    async get(key) {
      await applyFault(read);
      return table.get(key);
    },
    async list() {
      await applyFault(read);
      return table.toArray();
    },
    async put(row) {
      await applyFault(write);
      await table.put(row);
    },
    async bulkPut(rows) {
      await applyFault(write);
      await table.bulkPut(rows);
    },
    async delete(key) {
      await applyFault(write);
      await table.delete(key);
    },
    async clear() {
      await applyFault(write);
      await table.clear();
    },
  };
}
