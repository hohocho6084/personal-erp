/** KRW 정수 표기: ₩1,240,000 */
export function formatWon(n: number): string {
  return `₩${Math.abs(Math.trunc(n)).toLocaleString('en-US')}`;
}

/** 수입 +₩ / 지출 −₩ (색과 별개로 기호 병행) */
export function formatSigned(type: 'income' | 'expense', n: number): string {
  return `${type === 'income' ? '+' : '−'}${formatWon(n)}`;
}
