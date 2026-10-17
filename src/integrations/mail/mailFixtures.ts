import type { MailDetail } from './MailProvider';

// 개발/QA 전용 샘플. 운영 번들에 포함되지 않는다. 기준 시각 2026-09-30 (수).
const m = (id: string, senderName: string, subject: string, receivedAt: string, read: boolean, hasAttachment: boolean, bodyText: string): MailDetail => ({
  id, senderName, senderAddress: 'noreply@example.com', subject, receivedAt, read, hasAttachment, bodyText,
});

const longBody = Array.from({ length: 40 }, (_, i) => `${i + 1}. 이번 달 이용 내역 안내 문장입니다. 자세한 내용은 Gmail 원본에서 확인해 주세요.`).join('\n');

const card = m('m-card', '국민카드', '[국민카드] 9월 이용대금 명세서가 발송되었습니다', '2026-09-30T09:12', false, true, longBody);
const study = m('m-study', '김지훈', '스터디 발표 자료 공유드립니다', '2026-09-30T08:40', true, true, '지훈입니다.\n이번 주 스터디 발표 자료 첨부합니다.');
const office = m('m-office', '관리사무소', '10월 정기 소독 일정 안내 — 세대 방문 시간 확인 부탁드립니다. 부재 시 관리실로 연락 주시면 일정을 다시 잡아드립니다', '2026-09-27T14:00', false, false, '10월 정기 소독 일정을 안내드립니다.');
const kepco = m('m-kepco', '한국전력공사 사이버지점 고객센터', '전기요금 청구서 안내', '2026-09-10T10:00', false, true, '9월 전기요금 청구서입니다.');
const read3 = m('m-read3', '이서연', '점심 약속 확인', '2026-09-27T12:00', true, false, '목요일 점심 괜찮으세요?');
const read7 = m('m-read7', '박민수', '정확히 7일 전 읽은 메일', '2026-09-23T00:00', true, false, '경계 확인용 메일입니다.');
const read8 = m('m-read8', '최하늘', '8일 전 읽은 메일', '2026-09-22T23:59', true, false, '목록에서 제외되는 메일입니다.');
const read20 = m('m-read20', '오래된 발신자', '20일 전 읽은 메일', '2026-09-10T09:00', true, false, '목록에서 제외되는 메일입니다.');
const before = m('m-before', '자정직전', '어제 23:59 수신', '2026-09-29T23:59', false, false, '자정 직전 수신.');
const after = m('m-after', '자정직후', '오늘 00:00 수신', '2026-09-30T00:00', true, false, '자정 직후 수신.');
const xss = m('m-xss', '보안테스트', 'HTML 본문 테스트', '2026-09-28T10:00', false, false, '<script>window.__xss=1</script><b>굵게</b> <img src=x onerror="window.__xss=1">');

export const mailFixtures: Record<string, MailDetail[]> = {
  'mail-basic': [card, study, office, kepco, read3, read7, read8, read20, before, after, xss],
  'mail-empty': [],
  'mail-unread-only': [card, office],
  'mail-read-only': [study, read3],
};
export type MailFixtureName = keyof typeof mailFixtures;
