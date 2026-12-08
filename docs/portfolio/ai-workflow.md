# AI 활용 과정 기록 — Claude Code로 1인 프로덕트 팀 운영하기

## 1. 사용한 도구

| 도구 | 용도 |
|---|---|
| Claude Design | IA · Wireframe · Policy · Decision Log 작성 ([docs/wireframe/](../wireframe/)) |
| Claude Code (VS Code 확장) | 기술 설계 · 구현 · 테스트 · QA · 문서 동기화 · Git 관리 |
| Claude Code Sub-agent | 역할별 에이전트를 정의해 기획 → 개발 → QA를 분업 |

모델 사용(커밋 Co-Author 기준): Sonnet 122회 · Haiku 25회 · Opus 13회.

## 2. 운영 방식: "1인 기업" 구조

처음부터 "AI에게 코드를 시키는" 방식이 아니라, **AI 팀이 일하는 규칙**을 먼저 설계했습니다. 전역 규칙 파일 `~/.claude/CLAUDE.md`(Global Contract)에 다음을 정의했습니다.

```
사용자(Product Owner) ─ Level 3 결정 · 최종 Release 승인
        │
   CEO (메인 세션) ─ Stage 진행 · 위임 · 결과 검증 · 문서 상태 관리
        │
 ┌──────┼───────────────┬───────────────┐
planning-lead     dev-lead ──── fullstack-dev ⇄ qa-tester
(IA · Wireframe)  (기술 설계 · Work Unit · Orchestration)
```

### 핵심 규칙

| 규칙 | 내용 | 효과 |
|---|---|---|
| **결정 권한 3단계** | L1(구현 세부) · L2(작은 UX · 기술 선택)는 AI가 결정하고 근거를 기록. **L3**(범위 · 플랫폼 · 브랜드 · 정책 · 비용)만 사용자에게 질문 | AI가 사소한 것까지 묻지 않고, 중요한 것은 혼자 정하지 않음 |
| **질문 Batching** | L3 질문은 모아서 한 번에, 옵션 · 추천안 · 영향과 함께 | 결정 피로 감소 |
| **Source of Truth Manifest** | 문서마다 `CURRENT / HISTORY / REFERENCE ONLY / OLD`를 명시하고, 파일명(v2, final)으로 최신을 추측하지 않음 | 오래된 문서 기준으로 구현하는 사고 방지 |
| **Stage Gate** | 10단계(Discovery → … → Release → Retrospective), 단계마다 Exit 조건 | 기획이 확정되기 전에 구현하지 않음 |
| **Evidence 기반 상태 변경** | "완료/통과"라는 말만으로는 상태를 바꾸지 않고 `명령 → 결과 → 참조`를 남김 | AI의 "다 됐습니다" 환각 방지 |
| **Harness 파일 4개** | `project-state` · `development-checklist` · `qa-checklist` · `qa-issues` | 대화 기록 없이도 어느 세션에서든 재개 가능 |
| **Safety** | push · 원격 저장소 생성 · 파괴적 Git 명령 · 배포는 사용자 승인 필수 | 되돌릴 수 없는 행동 통제 |

## 3. 실제 진행 기록

| 날짜 | 단계 | 무슨 일이 있었나 | 내 역할 |
|---|---|---|---|
| 10-16 | 기획 확정 | Claude Design으로 만든 Wireframe 7종 · IA v5를 저장소에 올리고, 문서 간 충돌을 Source of Truth Audit으로 정리(DB38–DB41) | 충돌 4건 최종 결정 |
| 10-16 | Stage 5 Skip | "별도 Final Design 없이 Wireframe + Visual Reference로 구현" | Level 3 결정 |
| 10-16 | 기술 설계 | dev-lead가 기술 결정 22건 · 가정 25건 · Work Unit 23개 · QA Case 237개 작성 | 검수 |
| 10-16 ~ 10-20 | 구현 · Feature QA | Work Unit마다 브랜치 → 구현 → Self Test → qa-tester 검증 → Fix/Retest → Merge | Preview 확인 |
| 10-20 | 최종 회귀 | QA 239/239 · 결함 26건 해결 · 접근성(axe) 0 · E2E 3 Viewport | 결과 확인 |
| 10-26 | 디자인 교체 | "Design_1.md로 전체 디자인 수정" 요청 → CEO가 L3 결정 기록(DB42) → Stage 7 재개 → 100개 파일 Re-skin → QA가 시각 결함 2건 발견 | 요청 · 방향 결정 |
| 12-08 | 공개 준비 | 시각 결함 2건을 GitHub Issue + PR로 분리, 포트폴리오 문서 작성 | 공개 범위 결정 |

### 사례 1 — AI가 스스로 범위를 지킨 순간

Design_1.md는 Calendly **마케팅 홈페이지**를 분석한 문서였습니다(80px 제목, 장식용 그라데이션 Blob, 로고 띠). CEO 에이전트는 이를 그대로 적용하지 않고 "색 · 그림자 · 모서리 · 글자 톤만 가져오고 홈페이지 전용 요소는 ERP에 적용하지 않는다"를 **L2 결정으로 기록**한 뒤 진행했습니다. 또 Gilroy 폰트가 유료이고 한글을 지원하지 않아 Pretendard 단일 폰트로 대체했습니다.

### 사례 2 — QA 에이전트가 잡은 CSS 우선순위 버그

Re-skin 후 qa-tester가 브라우저에서 `getComputedStyle`로 실제 색을 측정해, 사이드바 선택 메뉴의 글자 색이 기준(Cobalt `#004eba`)이 아니라 Navy로 나온다는 것을 찾았습니다. 원인은 Tailwind v4에서 기본 `text-text`와 활성 `text-badge-ink` 클래스가 함께 붙어 생성 순서상 기본값이 이긴 것이었습니다. 스크린샷만 봐서는 놓치기 쉬운 결함입니다. → [Issue / PR로 수정](#5-github-issue--pr)

### 사례 3 — 테스트 Flaky를 "통과"로 넘기지 않음

최종 회귀에서 E2E 864건 중 일부가 고부하에서 Timeout으로 실패했습니다. 단독으로 다시 돌리면 통과했지만, "한 번에 green이 아니면 안정화가 필요하다"는 규칙에 따라 별도 결함(BUG-REG-06/07)으로 등록하고 고쳤습니다.

## 4. 배운 점

- **AI에게 필요한 것은 프롬프트보다 운영 규칙이다.** 결정 권한 · 문서 권위 · 증거 기준을 먼저 정하니, 세션이 끊겨도 같은 품질로 이어졌습니다.
- **PM의 일은 "무엇을 묻지 않을지" 설계하는 것이기도 하다.** L1/L2를 AI에게 위임하자 사용자 질문이 줄었고, 범위 · 정책 같은 결정에 집중할 수 있었습니다.
- **검증은 AI끼리 교차시킨다.** 구현 에이전트와 QA 에이전트를 분리하고 QA만 결함을 RESOLVED로 바꿀 수 있게 하자, 자기 검증의 맹점이 줄었습니다.
- **한계**: 에이전트가 API 오류로 중간에 끊기는 일이 있었습니다(10-26). Harness 파일 덕분에 체크리스트 상태에서 그대로 재개할 수 있었습니다.

## 5. GitHub Issue · PR

| 구분 | 링크 | 내용 |
|---|---|---|
| Issue #1 | https://github.com/hohocho6084/personal-erp/issues/1 | [Bug] Re-skin 후 시각 불일치 2건 |
| Issue #2 | https://github.com/hohocho6084/personal-erp/issues/2 | [Feature] Gmail API 연동 (후속 Integration) |
| Issue #3 | https://github.com/hohocho6084/personal-erp/issues/3 | [Perf] Route 단위 Code Splitting |
| PR #4 | https://github.com/hohocho6084/personal-erp/pull/4 | #1 수정 — 2개 파일 각 1줄 · `npm run check` + 브라우저 측정 검증 |
