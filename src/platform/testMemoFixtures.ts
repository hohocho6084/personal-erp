import type { MemoRecord } from './storage/db';

// QA/E2E 전용 Seed Fixture(개발/테스트 빌드에만 포함). 기준 시각 = 2026-09-16 (수) · 주 시작 월요일 → 이번 주 9/14~9/20.
function memo(id: string, body: string, createdAt: string, p: Partial<MemoRecord> = {}): MemoRecord {
  return { id, body, isTask: false, done: false, createdAt, updatedAt: createdAt, ...p };
}

export const memoFixtures = {
  /** 6-1 Wireframe 예시 + 기간 경계: 오늘 기한 1 · 이번 주 기한(9/18) · 기한 없는 오늘 작성 할 일 · 완료 2 */
  'memo-basic': (): { memos: MemoRecord[] } => ({
    memos: [
      memo('mm-dentist', '치과 다시 예약하기', '2026-09-10T10:00:00.000', { isTask: true, dueDate: '2026-09-16' }),
      memo('mm-fee', '관리비 납부', '2026-09-12T09:00:00.000', { isTask: true, dueDate: '2026-09-30', description: '이번 달부터 자동이체 아님' }),
      memo('mm-library', '도서관 책 반납', '2026-09-16T08:00:00.000', { isTask: true }),
      memo('mm-report', '주간 보고 제출', '2026-09-01T09:00:00.000', { isTask: true, dueDate: '2026-09-18' }),
      memo('mm-grocery', '주말 장보기 목록', '2026-09-15T20:00:00.000', { description: '우유, 계란, 두부' }),
      memo('mm-onboarding', '온보딩 개선 아이디어', '2026-09-16T07:00:00.000'),
      memo('mm-old', '지난달 회의 메모', '2026-08-20T09:00:00.000'),
      memo('mm-done1', '보험 서류 제출', '2026-09-05T09:00:00.000', { isTask: true, done: true, doneAt: '2026-09-15T18:00:00.000', dueDate: '2026-09-15' }),
      memo('mm-done2', '전기요금 확인', '2026-09-03T09:00:00.000', { isTask: true, done: true, doneAt: '2026-09-12T12:00:00.000' }),
    ],
  }),
  /** 메모만(할 일 없음): 상태 Filter 0건 · 완료 영역 없음 확인용 */
  'memo-notes-only': (): { memos: MemoRecord[] } => ({
    memos: [memo('mn-1', '아이디어 메모', '2026-09-16T09:00:00.000'), memo('mn-2', '독서 메모', '2026-09-15T09:00:00.000', { description: '3장 요약' })],
  }),
};

export type MemoFixtureName = keyof typeof memoFixtures;
