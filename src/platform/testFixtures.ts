import type { EventRecord } from './storage/db';

// QA/E2E 전용 Seed Fixture(개발/테스트 빌드에만 포함). 기준 시각 = 2026-09-16.
let seq = 0;
function ev(p: Partial<EventRecord> & Pick<EventRecord, 'title' | 'date'>): EventRecord {
  const allDay = p.allDay ?? !p.startTime;
  return { id: `fx-${++seq}`, allDay, exdates: [], createdAt: '2026-09-01T00:00:00', updatedAt: '2026-09-01T00:00:00', ...p };
}

export const calendarFixtures = {
  /** 일반 일정: 종일 + 시간 일정 + 9/5 겹침(10:00 2건) */
  'calendar-basic': (): { events: EventRecord[] } => ({
    events: [
      ev({ title: '주간 업무 정리', date: '2026-09-01', startTime: '09:00', endTime: '10:00' }),
      ev({ title: '병원 예약', date: '2026-09-01', startTime: '11:00', endTime: '12:00' }),
      ev({ title: '회사 창립기념일', date: '2026-09-05', allDay: true }),
      ev({ title: '팀 회의', date: '2026-09-05', startTime: '09:00', endTime: '10:00' }),
      ev({ title: '디자인 리뷰', date: '2026-09-05', startTime: '10:00', endTime: '11:00' }),
      ev({ title: '자료 검토', date: '2026-09-05', startTime: '10:00', endTime: '10:30' }),
      ev({ title: '치과 진료', date: '2026-09-05', startTime: '15:00', endTime: '16:00' }),
      ev({ title: '운동', date: '2026-09-05', startTime: '19:00', endTime: '20:00' }),
      ev({ title: '회사 휴무', date: '2026-09-11', allDay: true }),
      ev({ title: '리뷰 미팅', date: '2026-09-22', startTime: '11:00', endTime: '12:00' }),
      ev({ title: '워크숍', date: '2026-09-25', allDay: true }),
    ],
  }),
  /** 반복 일정: 매일(종료·제외) / 매주 월·목 / 매월 31일 / 매년 2/29 */
  'calendar-recurring': (): { events: EventRecord[] } => ({
    events: [
      ev({ title: '매일 스탠드업', date: '2026-09-01', startTime: '09:30', endTime: '09:45', repeat: { freq: 'daily', until: '2026-09-07' }, exdates: ['2026-09-03'] }),
      ev({ title: '매주 월목 운동', date: '2026-09-01', startTime: '19:00', endTime: '20:00', repeat: { freq: 'weekly', weekdays: [1, 4], until: '2026-12-31' } }),
      ev({ title: '월말 정산', date: '2026-01-31', startTime: '10:00', endTime: '11:00', repeat: { freq: 'monthly' } }),
      ev({ title: '윤일 기념', date: '2024-02-29', allDay: true, repeat: { freq: 'yearly' } }),
      ev({ title: '매년 창립일', date: '2020-09-16', allDay: true, repeat: { freq: 'yearly' } }),
    ],
  }),
  /** 밀집: 9/16 5건(Cell 3건 + "+ 2개 더"), 9/17 같은 시간 3건 겹침 */
  'calendar-dense': (): { events: EventRecord[] } => ({
    events: [
      ev({ title: '일정 A', date: '2026-09-16', startTime: '09:00', endTime: '10:00' }),
      ev({ title: '일정 B', date: '2026-09-16', startTime: '10:00', endTime: '11:00' }),
      ev({ title: '일정 C', date: '2026-09-16', startTime: '11:00', endTime: '12:00' }),
      ev({ title: '일정 D', date: '2026-09-16', startTime: '13:00', endTime: '14:00' }),
      ev({ title: '일정 E', date: '2026-09-16', startTime: '15:00', endTime: '16:00' }),
      ev({ title: '겹침 하나', date: '2026-09-17', startTime: '10:00', endTime: '11:00' }),
      ev({ title: '겹침 둘', date: '2026-09-17', startTime: '10:00', endTime: '11:00' }),
      ev({ title: '겹침 셋', date: '2026-09-17', startTime: '10:00', endTime: '11:00' }),
      ev({ title: '긴 제목 일정은 한 줄에서 말줄임 처리되어야 합니다 매우 긴 제목', date: '2026-09-18', startTime: '09:00', endTime: '10:00' }),
    ],
  }),
};

export type CalendarFixtureName = keyof typeof calendarFixtures;
