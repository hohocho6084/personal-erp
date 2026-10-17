// 한 번만 쓰는 복귀 Callback. 다른 Page 의 상세를 열었다가 닫을 때 호출 Context(예: 6-2 Detail)로 돌아간다.
let pending: { key: string; run: () => void } | null = null;

export function setReturnContext(key: string, run: () => void): void {
  pending = { key, run };
}

/** key 가 일치하면 복귀 Callback 을 실행한다(한 번 쓰면 사라진다). */
export function runReturnContext(key: string): void {
  if (pending?.key !== key) return;
  const { run } = pending;
  pending = null;
  run();
}
