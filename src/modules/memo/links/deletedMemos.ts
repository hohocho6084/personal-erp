import { create } from 'zustand';
import type { MemoRecord } from '../../../platform/storage/db';

/** 삭제 후 Undo 대기(5초) 중인 메모. 원본(2-4 / 4-1-1)의 "연결된 메모" 줄이 "삭제된 메모"로 비활성 표시된다(AC11). */
export const useDeletedMemos = create<{ items: Record<string, MemoRecord> }>(() => ({ items: {} }));

export const markMemoDeleted = (m: MemoRecord) => useDeletedMemos.setState((s) => ({ items: { ...s.items, [m.id]: m } }));
export const clearMemoDeleted = (id: string) =>
  useDeletedMemos.setState((s) => {
    const items = { ...s.items };
    delete items[id];
    return { items };
  });
