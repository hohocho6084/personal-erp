# MY.ERP — Technical Design (Stage 6)

<!-- Owner: dev-lead. 구현 기준 = Manifest CURRENT Wireframe/Policy/IA + 이 문서. Product 규칙을 바꾸지 않는다(CLAUDE.md §5).
     Product 문서와 충돌하면 Product(최신 Module Wireframe + Policy → IA) 우선. 이 문서는 "어떻게"만 정한다. -->

- 작성: 2026-10-16 (dev-lead) · 상태: Stage 6 산출물(CEO가 Manifest `Technical` 행을 CURRENT로 전환 요청)
- Platform: Responsive Web (Desktop + Mobile responsive · Native 없음) — Level 3 확정, 재질문 없음
- 입력(Manifest CURRENT): Dashboard v3 · Dashboard Policy v2 · Calendar v2 · Finance v3 · Memo v1 · Mail v1 · Settings v1 · IA v5. Visual = `docs/design/references/Design_1.md`(REFERENCE ONLY, DB42 · 이전 DESIGN.md = OLD). Decision Log v5 = HISTORY(근거 검색용). `docs/design/시안*.html` = OLD(사용 안 함).
- 용어 약칭(문서 내): `DASH3`=Dashboard v3 · `POL2`=Dashboard Policy v2 · `CAL2`=Calendar v2 · `FIN3`=Finance v3 · `MEMO1`=Memo v1 · `MAIL1`=Mail v1 · `SET1`=Settings v1 · `IA5`=IA v5. Finance Screen ID는 Wireframe의 `FIN-4-x`와 IA의 `4-x`가 같은 화면이다(IA5 = Canonical).

---

## 0. 요약 (Architecture at a glance)

| 영역 | 결정 |
|---|---|
| App 형태 | 단일 SPA(Single Page App · 브라우저에서만 도는 화면). Backend 없음. 정적 파일로 배포 |
| Stack | Vite + React + TypeScript · React Router · Tailwind CSS v4 + CSS Variable Token · Zustand(UI 상태) · Dexie(IndexedDB) · react-hook-form + zod |
| 데이터 위치 | 브라우저 로컬(IndexedDB + localStorage). 서버·계정·Cloud 동기화 없음(Product가 5-3 JSON 백업만 허용) |
| Routing | Page만 Route. Modal/Sheet/Drawer/Popover/Dropdown/Panel은 Page가 아닌 State(OverlayHost) |
| Responsive | Breakpoint ≥1024 / 768–1023 / ≤767 (+ 세부 ≤480). `≥768` = Desktop 계열 Presentation, `≤767` = Mobile 계열 |
| Dashboard | 자체 Layout Engine(순수 함수, Unit Test) + dnd-kit(입력 Sensor). Layout은 localStorage, Desktop/Mobile 분리 |
| Integration | Mail은 `MailProvider` adapter 경계만. v1 기본 = `NullProvider`(미연동). Gmail API/OAuth/Sync 코드 없음 |
| Test | Vitest(단위/컴포넌트) · Playwright(E2E, 3 Viewport) · axe(접근성) · Test Hook(시계·Seed·장애 주입, 개발/테스트 전용) |

---

## 1. Technical Decisions (Decision / Reason / Evidence / Affected Files)

> 모두 Level 1~2로 결정했다. Level 3 후보(데이터 위치 · 비용 · 보안)는 Product 문서 근거로 결론이 나서 L2로 기록한다(근거: TD-D01). User Decision Gate 항목 = **없음**. CEO 참고(FYI, Gate 아님)는 §15.

### TD-D01 — 데이터는 브라우저 로컬에만 저장한다 (서버 없음)
- **Decision**: 모든 사용자 데이터는 사용자의 브라우저 안(IndexedDB + localStorage)에 둔다. Backend · 계정 · 인증 · Cloud DB를 만들지 않는다. 기기 간 이동은 5-3 JSON 내보내기/가져오기가 유일한 경로다.
- **Reason**: Product가 서버 저장을 요구하지 않고 오히려 배제한다. 외부 유료 서비스 · 호스팅 DB 비용 · Lock-in · 개인정보 서버 보관이 모두 0이다(가장 단순하고 되돌리기 쉬운 선택).
- **Evidence**: SET1 5-3 DM4 "자동 · 예약 · Cloud 백업 없음 … 서버 Sync 없음" · ST5–ST8(JSON 전체 백업/복원 = 데이터 안전장치, 영수증 이미지는 백업 제외 = 이미지는 JSON 밖 저장소에 있다는 전제) · POL2 P1-2 §13 "MVP 기준 로컬 저장소" · DB13 · MAIL1 "Gmail 전체 Mailbox를 복제하거나 영구 저장하지 않음" · FIN3 "거래는 수기 입력 … 데이터 구조는 확장 가능하게" · 모든 문서에 로그인/계정 화면이 없음.
- **Affected Files**: `src/platform/storage/*` · `src/domain/backup.ts` · `src/integrations/*`(확장 지점) · 전 Repository.
- **확장 지점**: 모든 데이터 접근은 `src/platform/storage/repositories/*` 인터페이스 뒤에 둔다. 나중에 서버 DB가 Product에 들어오면 Repository 구현만 교체한다(Level 3 시점에 재결정).

### TD-D02 — Vite + React + TypeScript SPA
- **Decision**: SSR/Next 등을 쓰지 않는다. Vite로 번들하는 SPA.
- **Reason**: Backend 없음 · SEO 불필요 · 로그인 없음 → 서버 렌더링 이점이 없다. 정적 배포가 가장 단순하다.
- **Evidence**: TD-D01. IA5 §1 "과도한 확장 금지".
- **Affected Files**: `package.json` · `vite.config.ts` · `index.html` · `src/main.tsx`.

### TD-D03 — 도구 버전은 현재 Node(v20.18.1)와 호환되는 Major로 고정한다
- **Decision**: 개발 PC의 Node를 바꾸지 않는다. Vite 6.x · @vitejs/plugin-react 4.x · Vitest 3.x · React Router 7.x · ESLint 9.x · TypeScript 5.9.x · Playwright 1.x를 쓴다. `package-lock.json`으로 고정. React 19, Tailwind v4(@tailwindcss/vite), Dexie 4, zod, zustand, react-hook-form, date-fns, @dnd-kit/core·sortable, jsdom, fake-indexeddb, @testing-library/*, axe-core 최신 호환판.
- **Reason**: 확인한 사실 — 최신 Vite 8(Node ≥20.19) · Vitest 5(Node ≥22.12) · React Router 8(Node ≥22.22)은 현재 Node v20.18.1을 요구 조건으로 만족하지 못한다. Node 업그레이드는 PC 환경 변경이라 범위 밖이고, Major를 낮추면 기능 손실이 없다.
- **Evidence**: `node -v` = v20.18.1 · `npm view <pkg> engines`(2026-10-16): vite@6 `^18||^20||>=22`, vitest@3 동일, react-router@7 `>=20`, eslint@9 `^20.9`. 최신 vite@8 `^20.19||>=22.12`, vitest@5 `^22.12`, react-router@8 `>=22.22`.
- **Affected Files**: `package.json` · `package-lock.json` · `.nvmrc`(없음. Node 변경 안 함).
- **Scaffold 시 확인**: DEV-G-01이 `npm install` 후 engine 경고 0건을 Evidence로 남긴다. 호환 문제가 나오면 해당 패키지만 한 단계 낮춘다(L1).

### TD-D04 — Routing: React Router 7(Data Router, library mode) · Overlay는 OverlayHost
- **Decision**: Page(독립 링크·복귀 대상)만 Route. 나머지는 전역 `OverlayHost`가 그리는 State. 목록에 종속된 선택(`4-1-1 거래 상세`)과 Page 필터는 URL Query로 보관한다.
- **Reason**: IA5 §1 "Page는 최소, 나머지는 State" · §9 "Modal/Sheet는 배경 Page를 유지, 저장·취소하면 호출한 그 자리로 복귀" · Filter는 Parameter.
- **Evidence**: IA5 §1 · §4 · §9 · FIN3 4-1-1 "별도 Page 아님 … 목록 Context 유지".
- **Affected Files**: `src/app/router.tsx` · `src/platform/overlay/*` · 각 Page.
- 상세 = §4.

### TD-D05 — 저장소: IndexedDB(Dexie) + localStorage
- **Decision**: 일정·거래·메모·카테고리(내 것)·예산·반복 결제·영수증 이미지 = IndexedDB(Dexie 4). Dashboard Layout · 설정(주 시작일) · 알림 읽음 상태 · Gmail Mock 상태(개발 전용) = localStorage.
- **Reason**: Dashboard Layout은 Product가 "Local Storage"로 못 박았다(POL2 P1-1 §5 · IA 1-3-3). 영수증은 이미지(Blob)라 IndexedDB가 필요하고, 일정/거래는 기간 검색·필터가 많아 Index가 필요하다.
- **Evidence**: POL2 P1-1 §5 "로컬 저장소" · IA5 1-3-3 "Persistence: Local Storage · Auto Save · Desktop/Mobile 레이아웃 분리" · SET1 ST6 영수증 이미지 = JSON 백업 제외.
- **Affected Files**: `src/platform/storage/db.ts` · `localStore.ts`.

### TD-D06 — 상태 관리: Dexie liveQuery + Zustand(UI 전용) + React 지역 상태
- **Decision**: 영속 데이터의 "읽기"는 `dexie-react-hooks`의 `useLiveQuery`(DB가 바뀌면 화면이 자동 갱신)로 한다. UI 전용 상태(Overlay Stack · Toast/Undo · Dashboard 편집 모드와 Drag 임시 상태 · 검색 입력)는 Zustand. Redux · TanStack Query는 쓰지 않는다.
- **Reason**: 서버가 없어 "서버 상태 Cache"가 필요 없다. liveQuery가 한 모듈의 변경(예: 메모 체크)을 다른 화면(Dashboard KPI)에 즉시 반영해 준다(MEMO1 "Dashboard 오늘 할 일 KPI 즉시 갱신").
- **Evidence**: MEMO1 6-1 ⑥ · DASH3 메모 카드 ☐ · FIN3 삭제/Undo 시 KPI 재계산.
- **Affected Files**: `src/platform/storage/repositories/*` · `src/platform/state/*`.

### TD-D07 — Dashboard Layout Engine은 직접 구현(순수 함수) + dnd-kit
- **Decision**: 배치 규칙(Collision · 연쇄 Auto Reflow · Compact · Resize Snap · Click Add 첫 유효 슬롯)은 `src/domain/dashboardLayout.ts`의 순수 함수로 직접 구현하고 Unit Test로 고정한다. 마우스/터치/키보드 입력은 `@dnd-kit/core`(+`sortable`, 모바일 세로 재정렬)를 쓴다.
- **Reason**: 범용 Grid Library(예: react-grid-layout)의 Compaction은 "아래로 밀기"만 하고, Product는 "오른쪽 또는 다음 Row로 연쇄 Reflow · 위쪽 행→왼쪽 칸 Compact · 크기 불변 · 구조적 빈칸 허용"이라는 고유 규칙을 요구한다. 규칙을 Library에 맞추면 Product Policy가 바뀐다.
- **Evidence**: POL2 P1-1 ④ · P1-2 §06 §09 §24 §25 · C절 §5 · IA5 1-2-2/1-2-3.
- **Affected Files**: `src/domain/dashboardLayout.ts` · `src/modules/dashboard/*`.
- 알고리즘 = §9.3.

### TD-D08 — Styling: Tailwind v4 + CSS Variable Token, 자체 UI Primitive
- **Decision**: Tailwind v4(@tailwindcss/vite) + `src/ui/tokens.css`의 CSS 변수. 외부 UI Kit(MUI 등) 없음. Modal/Drawer/Sheet/Popover/Dropdown/Toast/Select 등 Primitive는 `src/ui/*`에 직접 만든다(접근성 규칙은 §13).
- **Reason**: Design_1.md(Visual Reference)의 Color·Radius·Shadow·Typography Token을 Tailwind v4 `@theme` 변수로 그대로 옮길 수 있다(DB42). Product가 Drawer(Non-modal) · Sheet · Modal 중첩 예외 등 고유 Overlay 규칙을 정의해서 범용 Kit과 충돌한다.
- **Evidence**: Design_1.md "Tailwind v4" 블록 · FIN3 Layer 규칙 · IA5 §5 "Modal 중첩 예외".
- **Affected Files**: `src/ui/*` · `src/ui/tokens.css`.

### TD-D09 — Mail은 Adapter 경계만, 기본 Provider는 NullProvider
- **Decision**: `MailProvider` 인터페이스를 정의하고 UI는 이것만 본다. v1 기본 구현 = `NullProvider`(항상 "미연동", 네트워크 호출 없음). 개발/QA 전용 `MockProvider`(Env `VITE_MAIL_PROVIDER=mock` 또는 Test Hook으로만 활성)가 Wireframe의 모든 State(연결됨·동기화 중·연동 오류·빈 목록·본문 오류)를 재현한다. Gmail API · OAuth · Sync · historyId · Webhook · HTML Sanitization 구현은 하지 않는다.
- **Reason**: Product가 "Gmail 연동 전제 UI/UX 설계 범위 … 실제 API 구현 = 후속 Integration"이라 확정했다. UI State는 구현하고(검증 가능해야 함) 실제 연동 코드는 만들지 않는다.
- **Evidence**: IA5 §1 ¶ "외부 서비스 연동 화면" · MAIL1 "기술 설계(이후): Gmail API Endpoint … Webhook" · SET1 5-1 S3 · ST2.
- **Affected Files**: `src/integrations/mail/*` · `src/modules/mail/*` · `src/modules/settings/integrations/*`.
- 상세 = §10.

### TD-D10 — Test Hook(시계 · Seed · 장애 주입)은 개발/테스트 빌드에만 존재
- **Decision**: `window.__myerp`(개발/테스트 모드에서만 등록)에서 `setNow(iso)`, `seed(fixtureName | data)`, `reset()`, `fault.set({target, mode: 'fail'|'delay', ms})`, `mail.setState(...)`(Mock)을 제공한다. 운영 빌드(`vite build` 기본 mode)에서는 코드가 포함되지 않는다(`import.meta.env.DEV || VITE_ENABLE_TEST_HOOKS` 가드 + Dead-code Elimination, 빌드 산출물 grep으로 검증).
- **Reason**: Wireframe가 요구하는 Loading Skeleton · Save Error · 오늘 날짜(Today) 규칙 · "오늘 기한" KPI 등은 시계와 장애를 통제하지 않으면 재현·검증할 수 없다. 사용자에게 보이는 기능이 아니다(새 Product 기능 아님).
- **Evidence**: CAL2 State ③ Loading · ④ Save Error · MEMO1 6-2 E Save Error · FIN3 T14 · POL2 "Today".
- **Affected Files**: `src/platform/testHooks.ts` · `src/platform/clock.ts` · `src/platform/storage/faultInjection.ts` · `tests/fixtures/*`.

### TD-D11 — Test Stack: Vitest 3 + Testing Library + fake-indexeddb + Playwright + axe
- **Decision**: 순수 Domain(재귀·예산·Layout Engine·Mail 가시성·Backup 검증·알림 규칙)은 Vitest Unit. 컴포넌트는 Testing Library(jsdom). Persistence는 fake-indexeddb. E2E는 Playwright(Chromium) 3 Project(Desktop 1280×800 · Tablet 900×1000 · Mobile 390×844). 접근성 자동검사는 @axe-core/playwright.
- **Reason**: Product 규칙의 대부분이 숫자·경계 규칙이라 Domain Unit Test가 가장 싸고 빠르다. Responsive Presentation(Drawer vs Sheet)은 Viewport 3개로 검증한다.
- **Evidence**: FIN3 Responsive Rule · IA5 "≥768 / ≤767".
- **Affected Files**: `vitest.config.ts` · `playwright.config.ts` · `tests/**`.

### TD-D12 — 인증/계정 없음
- **Decision**: 로그인·계정·권한을 만들지 않는다. 앱을 열면 바로 1-1 Dashboard다.
- **Reason**: Product 어디에도 Login 화면 · 사용자 모델이 없다. IA5 1-1 진입점의 "로그인 직후"는 화면 정의가 없는 표현이며, 서버가 없으므로(TD-D01) 인증 대상이 없다.
- **Evidence**: IA5 §3 Sitemap(Login 없음) · §5 Screen Inventory 38행(Login 없음).
- **Affected Files**: 없음(만들지 않음).

### TD-D13 — 차트는 직접 그리는 SVG(Library 없음)
- **Decision**: 4-4 월별 추이(막대 2개/월)와 대시보드 막대(카테고리별 지출)는 자체 SVG/CSS 컴포넌트. Chart Library 미사용.
- **Reason**: 요구가 단순(월 6~12개 × 2 시리즈) · "수입 = 채움 / 지출 = 빗금 · 이번 달 점선 + `*`"처럼 Color 단독 구분 금지 패턴을 정확히 통제해야 한다 · Dependency 최소.
- **Evidence**: FIN3 FIN-4-4 R4 · R5("Chart와 같은 값을 월별 수치로 함께 제공") · "Chart Library · 구현 방식 미정 (Technical Design)".
- **Affected Files**: `src/modules/finance/reports/*` · `src/ui/charts/*`.

### TD-D14 — 날짜는 문자열(`YYYY-MM-DD`, `HH:mm`) + date-fns
- **Decision**: 날짜/시각은 TimeZone이 섞이지 않는 문자열로 저장한다(`date: '2026-09-05'`, `startTime: '15:00'`). 계산은 date-fns, "지금"은 항상 `now()`(Clock, TD-D10)를 통한다.
- **Reason**: 시간대 변환 버그 방지 · FIN3 "시간 정보는 사용하지 않는다" · 반복/말일 처리 Test 용이.
- **Evidence**: FIN3 T6/D4 · CAL2 2-3.
- **Affected Files**: `src/domain/dates.ts` · `src/platform/clock.ts`.

### TD-D15 — Form: react-hook-form + zod
- **Decision**: 모든 입력 Form(일정·거래·메모·예산·반복 결제·카테고리)은 react-hook-form + zod Schema. Dirty 판정 = `defaultValues`(= Prefill 포함 초기값)와의 비교.
- **Reason**: FIN3 T12 / MEMO1 S11 "Initial State와 현재 값 비교, Prefill 자체가 비교 기준" 규칙과 RHF의 isDirty가 같은 모델이다. 필드별 Inline Error(상단 Summary 없음)도 그대로 맞는다.
- **Evidence**: FIN3 T12 · T13 · MEMO1 S11 · CAL2 2-3 ⑩.
- **Affected Files**: `src/modules/*/forms/*`.

### TD-D16 — Undo는 "즉시 반영 + 5초 복원 Snapshot"
- **Decision**: 삭제는 즉시 DB에 반영하고, 되돌리기 정보(삭제 직전 Snapshot: 레코드 · 연결관계 · 영수증 Blob)를 `UndoManager`(전역 단일 Slot, 5초 Timer)에 둔다. [되돌리기] = Snapshot을 한 Transaction으로 복원. 5초 경과/새 삭제 발생/Context 이탈(FIN-4-1 벗어남) = 영수증 Blob 영구 삭제로 확정. 새로고침으로 Timer가 사라지면 시작 시 "참조 없는 영수증" 정리(orphan sweep)가 확정 처리한다.
- **Reason**: Product가 휴지통·삭제 이력 없이 "삭제 확정 + 5초 Undo, 동시에 1개"만 요구한다. 거래+영수증+연결관계를 하나의 논리 단위로 다루고 Physical Delete 시점은 Technical Design에서 정하라고 위임했다(DB20) → 이 결정이 그 답이다.
- **Evidence**: FIN3 D11(연속 삭제 · 영수증 논리 단위 · "Physical Delete 시점 … 기술 설계 단계(DB20)") · CAL2 D7 · MEMO1 State H.
- **Affected Files**: `src/platform/undo.ts` · 각 Repository `delete/restore`.

### TD-D17 — Overlay는 Stack + Return Context
- **Decision**: `OverlayHost`가 `stack: OverlayEntry[]`을 그린다. 항목 = `{kind, props, hidesBelow, dimsBelow, returnTo}`. 6-2-1(6-2 숨김) · 4-5-1 삭제 확인(Sheet 위 Confirmation, 아래는 Dimmed/비활성) · 6-2→2-3(저장 후 6-2 복귀) 같은 규칙을 데이터로 표현한다. 한 번에 **보이는** 층은 1개(확인 Modal 예외만 겹침).
- **Reason**: IA5 §9 Context 유지 · FIN3 "Popup 위 Popup 금지 + Modal 중첩 예외" · MEMO1 "Return Context 표".
- **Evidence**: IA5 §5 "Modal 중첩 예외" · MEMO1 6-2 "진입 · 복귀(Return Context)" · FIN3 FIN-4-1-3 "Layer".
- **Affected Files**: `src/platform/overlay/*`.

### TD-D18 — Responsive 3단계 + Presentation 규칙
- **Decision**: CSS/JS 모두 같은 Breakpoint를 쓴다 — `desktop ≥1024`, `tablet 768–1023`, `mobile ≤767`(그 안에서 `≤480` 세부). `useBreakpoint()`가 `presentation: 'desktop' | 'mobile'`(≥768 / ≤767)을 준다. Overlay 형태(Drawer vs Sheet, Modal vs Sheet), 내비게이션(Sidebar vs Bottom Nav), Dashboard Layout(4칸 vs 1열)은 이 값 하나로 결정한다.
- **Reason**: IA5는 일관되게 "≥768 / ≤767"로 Presentation을 나눈다(4-1-1, 4-1-3, 4-3, 6-2-1, 4-5-1, 3-2). 3개 Tier는 FIN3 Responsive Rule의 Desktop ≥1024 / Tablet 768–1023 / Small Tablet 481–767 / Mobile ≤480과 맞춘다.
- **Evidence**: IA5 §5 · FIN3 "Responsive Rule" · CAL2 "M" · POL2 P1-1 A.
- **Affected Files**: `src/platform/breakpoint.ts` · `src/ui/*`.
- Tablet(768–1023) 처리는 TD-A03·§12.

### TD-D19 — Visual Token은 Design_1.md 팔레트 + ERP 밀도로 번역한다 (DB42 · 2026-10-26, DESIGN.md 대체)
- **Decision**: §14. 색(Ink Navy 텍스트 · Signal Blue Primary)·Surface·Hairline Border·Blue-tinted 다층 Shadow(기존 "평면, 그림자 없음" 정책을 대체)는 Design_1.md를 따르고, 크기·밀도는 ERP/Policy Density Token을 우선한다. Card Radius 16px(L2: 16~24 범위에서 위젯 밀도 기준 하한 선택) · Button/Input 8px. 폰트 = Pretendard 단일(§14.2, Gilroy 대체). Landing 전용 요소는 적용하지 않는다.
- **Reason / Evidence**: Design_1.md는 "VISUAL REFERENCE(REFERENCE ONLY)", Product는 Row ≥26px 같은 밀도를 이미 확정(POL2 §4). decision-log DB42(사용자 확정). Affected: `src/ui/tokens.css` · `src/ui/typography.css` · 하드코딩 색/radius/그림자 클래스 전수.
- **Affected Files**: `src/ui/tokens.css` · `src/ui/typography.css`.

### TD-D20 — Backup/Restore는 zod 검증 + 단일 Transaction 대체
- **Decision**: 내보내기 = 사용자 생성 데이터(+설정+Layout)를 JSON 1개로 직렬화(영수증 Blob 제외). 가져오기 = 파일 → zod Schema + 참조 무결성 검증 → 모두 통과해야 "복원 가능" → 사용자 확인 → Dexie 단일 Transaction에서 전 Table clear + bulkAdd → localStorage 반영. 실패하면 기존 데이터 불변(Transaction Rollback). 영수증 Table은 복원 시 비운다.
- **Evidence**: SET1 5-3(DM1–DM4, State A–G) · ST5–ST8.
- **Affected Files**: `src/domain/backup.ts` · `src/modules/settings/data/*`.

### TD-D21 — 알림은 저장하지 않고 "파생"한다
- **Decision**: 알림 항목은 DB에 저장하지 않고 현재 데이터(일정 · 예정 결제 · 예산)와 `NOTIFICATION_RULES` 상수에서 계산한다. 저장하는 것은 "읽음 ID 집합"과 "나중에(Snooze) 해제 시각"뿐(localStorage).
- **Reason**: 데이터가 바뀌면(결제 기록, 일정 삭제) 알림이 자동으로 사라져야 한다. 별도 저장은 불일치만 만든다.
- **Evidence**: DASH3 1-1-3 · IA5 1-1-3. 임계값은 Product 미정 → TD-A01.
- **Affected Files**: `src/domain/notifications.ts`.

### TD-D22 — 배포는 정적 파일(`dist/`); 호스팅 = GitHub Pages (Preview)
- **Decision**: 호스팅은 GitHub Pages(`https://hohocho6084.github.io/personal-erp/`)로 확정(사용자 승인). 산출물은 정적 `dist/`. Docker 사용 안 함. Pages 빌드(`npm run build:pages`)에서만 Vite `base=/personal-erp/`(env `VITE_BASE`)를 쓰고, Router는 `basename = import.meta.env.BASE_URL`. SPA Deep link는 `dist/404.html = index.html` 복사로 처리. 배포는 `.github/workflows/deploy-pages.yml`(main push → check → upload-pages-artifact → deploy-pages). 로컬 dev/preview/e2e는 base `/` 그대로.
- **Reason**: 서버가 없다 → 서버 운영 0. 무료, 외부 요청 0 유지(CSP 그대로).
- **Evidence**: TD-D01 · 사용자 승인 · 운영 빌드는 Seed 없음(TD-D10) → 방문자용 샘플은 `docs/portfolio/sample-backup.json`(설정 > 데이터 가져오기).
- **Affected Files**: `vite.config.ts`, `src/app/router.tsx`, `package.json`, `.github/workflows/deploy-pages.yml`, `docs/portfolio/sample-backup.json`.

---

## 2. Assumptions & Spec Gaps (Level 2로 처리한 Product 미정 세부)

> Product 문서에 값이 없거나 샘플 값만 있는 항목. "새 Product 기능"이 아니라 구현에 필요한 최소 해석이다. 값은 상수/한 곳에 모아 두고 Acceptance Criteria에서는 이 ID로 참조한다. CEO가 Product 확정을 원하면 이 ID만 바꾸면 된다(비용 낮음).

| ID | 간극 | 구현 해석(기본값) | 근거/비고 |
|---|---|---|---|
| TD-A01 | 알림(1-1-3) 발생 조건·임계값 미정(샘플만 있음) | `NOTIFICATION_RULES`: 일정 = 시작 24시간 이내 + 종료 후 24시간 이내(종료 알림) · 결제 = 예정일까지 7일 이내 및 지난 미기록 · 예산 = 사용률 ≥ 90%(FIN3 Warning 경계) · Snooze(나중에) 해제 = 결제 당일 08:00(로컬) | DASH3 1-1-3 샘플("10분 뒤", "3일 뒤", "어제 종료", "예산 62% 사용")은 문구 예시. 샘플의 62%는 임계값 근거로 쓰지 않는다 |
| TD-A02 | 통합 검색 "기간 · 이번 달 ▾" 옵션 미정(샘플 결과는 이번 달 밖 거래 포함) | 옵션 = 전체 기간(기본) / 이번 달. 기본값을 "전체 기간"으로 둬 샘플과 일치 | DASH3 1-1-4 |
| TD-A03 | 768–1023(Tablet)의 Dashboard·내비게이션 미정 | Presentation은 ≥768 = Desktop 계열(4칸 Dashboard · Desktop Layout 사용). Sidebar는 아이콘 Rail(약 64px, 라벨은 Tooltip/aria-label)로 접는다. KPI 4개는 2×2 | FIN3 Tablet "KPI 2×2 허용" · IA5 ≥768 규칙. ≥1024 = 전체 Sidebar |
| TD-A04 | 모바일 Dashboard 편집 바에 `[+ 위젯 추가]`·`[기본값으로 초기화]` 노출 여부 | 모바일 편집 바에 두 버튼을 함께 둔다. 위젯 추가는 Drawer를 Full-height Sheet로 열고 Click Add(맨 아래에 추가)만 제공(모바일엔 Grid Drop 대상이 없음) | POL2 §17("제거 후 재추가 가능") · §18(초기화 5초) · §08(Click Add = 접근성 보조) |
| TD-A05 | 모바일 위젯 Default 크기 | 최초 생성 시 Desktop Layout의 순서를 복사. 크기: 오늘 타임라인 Standard · 최근 메일 Standard · 카테고리별 지출 Compact · 다가오는 결제 Compact · 메모 Standard (+ 추가 시 Standard) | POL2 모바일 ① 일반 모드 샘플(타임라인·메일 Standard, 카테고리 Compact, 메모 Standard). 샘플에 없는 "다가오는 결제"는 Desktop Small → Compact로 해석 |
| TD-A06 | `[Gmail 연결]`/`[연결]`/`[재인증]`의 동작(실제 API 없음) | 버튼은 Wireframe대로 표시. 동작은 `provider.connect()/reauthenticate()`에 위임. `NullProvider`는 no-op(State 유지, 새 문구 없음). `MockProvider`만 State 전이 | SET1 S5 "실제 OAuth 흐름은 Integration 단계". 연동 후 UX는 Integration 때 확정 |
| TD-A07 | 일정 반복 편집 범위 | 반복 일정 수정 = 시리즈 전체 수정(범위 선택 UI 없음). 삭제만 범위 선택(이 일정만 / 이후 모두) | CAL2는 삭제 범위(D6)만 정의. 수정 범위 UI는 새 기능이 되므로 만들지 않음 |
| TD-A08 | 종료 시간이 시작보다 빠를 때 | 저장 불가 + 종료 필드 아래 Inline Error "종료 시간은 시작 시간 이후여야 합니다." (같은 날 안에서만 일정 허용, 자정 넘김 일정 없음) | CAL2에 규칙 없음. 최소 방어 |
| TD-A09 | "매월 (같은 날짜)"에서 31일 | 지정일이 없는 달은 그 달 말일(FIN-4-5 말일 규칙과 동일) | FIN3 P5와 일관 |
| TD-A10 | 반복 결제 "지난 결제 · 미기록" 추적 범위 | 추적 시작 = max(시작일, 규칙 등록일). 한 Rule의 "다음 예정일" = 추적 시작 이후 아직 기록되지 않은 가장 이른 회차. 한 Row에는 그 1건만 표시, 기록하면 다음 회차로 이동 | FIN3 FIN-4-5 샘플(월세 시작일 2026.01.01인데 지난 미기록 없음)을 만족 |
| TD-A11 | 다가오는 결제 Dashboard 위젯의 대상 기간 | 대상 = 오늘 이후 이번 달 말일까지의 예정 회차(Rule당 1건) + 지난 미기록. Small의 "건수·합계"와 Medium/Large의 "예정 합계"는 모두 이 전체 대상 기준. Medium 노출 최대 3, Large 최대 4 | POL2 C절 §3 표("건수는 최대 노출 건수"). 샘플의 Small 3건/Large 4건 불일치는 샘플 값으로 해석 |
| TD-A12 | 예산 위젯 "하루 사용 가능액 · 남은 일수" | 남은 일수 = 이번 달 말일 − 오늘 + 1(오늘 포함). 하루 사용 가능액 = floor(max(남은 예산,0) ÷ 남은 일수) | POL2 C절 §2 Medium 노출 정보. 샘플 숫자는 임의 날짜 기준 |
| TD-A13 | KPI "지난달 대비 −8%" 지난달 지출 0 | 비교 줄을 숨긴다(0 나눗셈 방지). 소수점은 반올림 정수 % | DASH3 KPI 이번 달 지출 |
| TD-A14 | KPI 예산 미설정 | 카드 값 "예산 미설정", 클릭 → 4-2(State A 안내) | FIN3 FIN-4-2 State A · DASH3 KPI 예산 |
| TD-A15 | 메모 카드 둘째 줄 우선순위(설명 vs 연결 정보 동시 존재) | 설명이 있으면 설명, 없으면 연결 정보(일정 → 거래 순). `[지출 열기]`는 거래 연결이 있으면 항상 표시 | MEMO1 6-1 ⑥ "설명 또는 연결 정보" · DASH3 카드 둘째 줄 |
| TD-A16 | 메모 위젯(Medium/Wide)의 "미완료" 목록 구성 | 미완료 영역 = 미완료 할 일 → 순수 메모 순(6-1 Active List 정렬과 동일). Checkbox는 할 일에만 | MEMO1 6-1 ⑤ · DASH3 메모 카드 |
| TD-A17 | 영수증 파일 제약 | `accept="image/*"` · 개수 1 · 별도 크기 제한 없음(IndexedDB Blob). 비이미지 선택은 무시 | FIN3 T9 "이미지 1개" · 업로드 Architecture는 기술 설계 위임 |
| TD-A18 | Dashboard 최근 메일 위젯의 미연동 표시 | "연동 필요"만 표시(CTA는 `[메일 전체 보기]` → 3-1 하나). 위젯에서 5-1로 직접 이동 금지 | IA5 5-1 진입점 "(Recent Mail Widget은 5-1로 직접 이동하지 않음)" |
| TD-A19 | KPI "안 읽은 메일" 미연동 시 클릭 | 5-1 연동으로 이동("연동 필요 표시 후 설정 › 연동 안내") | DASH3 KPI 안 읽은 메일 · POL2 §16 · IA5 §6(3-1 미연동 State도 같은 5-1로 안내) |
| TD-A20 | "더보기"(Mobile) | Page가 아닌 Sheet(State). 항목 = 메모·할 일 / 메일 / 설정 / 연동 상태 | IA5 §8 Mobile |
| TD-A21 | "이번 주" 기준 요일 | 설정 5-2 주 시작일을 따른다(Calendar·Memo 공통) | SET1 5-2 "주 시작일 … Calendar 월 보기" + MEMO1 "이번 주" 미정의 → 일관성 |
| TD-A22 | 위젯 설정(⋯ › 위젯 설정…) | v1은 옵션이 있는 위젯이 없다 → "옵션이 없는 위젯은 이 줄을 숨김" 규칙에 따라 모든 위젯에서 숨김. Schema에는 `settings: {}` 자리만 둔다 | DASH3 1-2-4 · POL2 |
| TD-A23 | 사이드바 "연동 박스" 표현 | Gmail 미연동일 때 DASH3 표기("연동 예정 · Gmail · Google 캘린더")를 그대로. Gmail 연결 State가 다르면 Gmail 줄에 State 문구(연결됨/동기화 중/연동 오류). Google 캘린더 줄은 항상 "Phase 2 예정"(버튼 아님) | DASH3 사이드바 · SET1 S6 |
| TD-A24 | 새 Dashboard 위젯 모바일 기본 크기 | Standard | POL2 모바일 크기 |
| TD-A25 | 영수증이 있는 거래 삭제 후 Undo 중 새로고침 | 삭제 확정(복원 불가)으로 본다 | TD-D16 |

---

## 3. 시스템 구조

### 3.1 디렉터리 구조 (DEV-G-01이 생성)

```
src/
  main.tsx                      진입점
  app/
    router.tsx                  Route 표(§4)
    shell/                      AppShell · Sidebar · BottomNav · Topbar · MoreSheet · IntegrationBox
    providers/                  Overlay / Toast / Breakpoint / Clock Provider
  ui/                           공통 Primitive (도메인 모름)
    tokens.css · typography.css
    Button · IconButton · Segmented · Select · Field · DatePicker · Tabs · Chip
    Modal · Drawer · Sheet · Popover · Dropdown · ConfirmDialog · Toast
    Skeleton · EmptyState · InlineError · DensityRow · MoneyText
    charts/                     SVG 막대 등
  platform/
    breakpoint.ts · clock.ts · ids.ts · format/ (money, date, relativeTime)
    overlay/ (store, OverlayHost, returnContext)
    undo.ts (UndoManager)
    testHooks.ts
    storage/
      db.ts (Dexie schema) · localStore.ts · faultInjection.ts
      repositories/ events · transactions · categories · budgets · recurringRules · memos · receipts · settings · dashboardLayout
  domain/                       순수 함수 (UI/DB 모름) — Unit Test 중심
    dates.ts · recurrence.ts · budget.ts · money.ts · categories.ts
    mailVisibility.ts · notifications.ts · search.ts · backup.ts
    dashboardLayout.ts · widgetRegistry.ts · memoRules.ts · recurringPayments.ts
  integrations/
    mail/ MailProvider.ts · NullProvider.ts · MockProvider.ts · index.ts
  modules/
    dashboard/ calendar/ mail/ finance/ memo/ settings/ search/ notifications/ quickadd/
tests/
  unit/ · component/ · e2e/ · fixtures/
docs/ (Harness 4 파일 + tech-design + wireframe(수정 금지))
```

### 3.2 계층 규칙
- `ui` → 아무것도 import하지 않음(도메인 모름). `domain` → `ui`/`platform` import 금지(순수). `modules` → `ui`, `domain`, `platform`, `integrations` 사용 가능. `modules`끼리는 `modules/<m>/index.ts`가 공개하는 것만 쓴다(예: Memo가 Calendar Form을 열 때는 `openEventForm()` 공개 함수만 사용).
- 데이터 쓰기 = `Repository`(검증 + Dexie Transaction + 장애 주입 훅). 읽기 = Repository의 liveQuery Hook.

### 3.3 데이터 흐름
```
UI(Form/Click) → module action → Repository.write (Dexie tx) ──┐
                                                               ├─ liveQuery 갱신 → 모든 구독 화면(Dashboard KPI 포함)
Repository.delete → UndoManager.push(snapshot, 5s) → Toast[되돌리기] → Repository.restore(snapshot)
Settings/Layout → localStore → storage 이벤트(다른 탭) + Zustand 반영
Mail → MailProvider (Null | Mock) → modules/mail (가시성 규칙은 domain/mailVisibility)
```

---

## 4. Routing — Screen ID ↔ Route

원칙: Page = Route, 그 외 = State. 필터/기간/선택 월은 URL Query(Context 유지 · 새로고침 복원 · 뒤로가기 복귀).

| Screen ID | 화면 | Type | Route / State | 비고 |
|---|---|---|---|---|
| 1-1 | 대시보드 홈 | Page | `/` | Summary + Custom Widget Grid |
| 1-1-2 | 빠른 등록 | Dropdown(≥768) / Sheet(≤767) | State (Topbar ＋ / Bottom Nav ＋) | ⌘1 ⌘2 단축키 |
| 1-1-3 | 알림 패널 | Panel | State (Topbar 🔔) | |
| 1-1-4 | 통합 검색 결과 | Page | `/search?q=&scope=all\|event\|mail\|tx&tab=all\|event\|mail\|tx&period=all\|month` | |
| 1-2-1 | 편집 모드 기본 | State | `/` 위 UI 상태(`dashboardUi.editing`) | URL 아님. 새로고침 시 일반 모드 |
| 1-2-2 / 1-2-3 | 드래그 / 리사이즈 | State | `dashboardUi.drag/resize` | 임시 상태 |
| 1-2-4 | 위젯 옵션 메뉴 | Popover | State | |
| 1-2-5 | 기본값 초기화 확인 | Modal | State | |
| 1-3-1 | 위젯 추가 드로어 | Drawer | State | 일반/편집 모드 모두 |
| 1-3-2 | Size Preview Panel | State | 1-3-1 내부 | |
| 1-3-3 | Size·Footprint·Density 정책 | Policy | (화면 아님) | `widgetRegistry.ts` + `tokens.css`로 구현 |
| 2-1 | 월 뷰 | Page | `/calendar?month=YYYY-MM&sel=YYYY-MM-DD` | Year/Month Picker = State |
| 2-1-1 | 캘린더 필터 | — | **구현 안 함**(Phase 2 Reserved · Route/UI/Disabled 버튼 없음) | CAL2 D14–D16 |
| 2-2 | 일 뷰 | Page | `/calendar/day/:date` | Date Picker = State |
| 2-3 | 일정 추가/수정 | Modal(≥768)/Sheet(≤767) | Overlay `event-form` (mode add\|edit) | |
| 2-3-1 | 반복 설정 | Popover(≥768)/Sheet(≤767) | Overlay `repeat-setting` | |
| 2-4 | 일정 상세 | Modal(≥768)/Sheet(≤767) | Overlay `event-detail` | |
| 2-4-1 | 일정 삭제 확인 | Modal | Overlay `event-delete-confirm` | |
| 3-1 | 받은편지함 | Page | `/mail?filter=all\|unread\|read` | |
| 3-2 | 메일 상세 | Modal(≥768)/Sheet(≤767) | Overlay `mail-detail` | |
| 4-1 | 거래 목록 | Page | `/finance?period=month\|30d\|custom&from=&to=&type=all\|income\|expense&category=&method=&q=&tx=` | `tx` = 4-1-1 선택 |
| 4-1-1 | 거래 상세 | Drawer(≥768, Non-modal)/Sheet(≤767) | 4-1의 `tx` Query로 구동 | 같은 Container가 4-3 Edit로 교체 |
| 4-1-2 | 영수증 미리보기 | Modal | Overlay `receipt-preview` | |
| 4-1-3 | 카테고리 관리 | Modal(≥768)/Sheet(≤767) | Overlay `category-manager` | 4-1의 Modal State |
| 4-2 | 예산 현황 | Page | `/finance/budget` | |
| 4-2-1 | 예산 설정 | Sheet(≥768 오른쪽/≤767 아래) | Overlay `budget-sheet` | |
| 4-3 | 거래 입력/수정 | Drawer(≥768)/Sheet(≤767) | Overlay `transaction-form` (mode new\|edit) | 4-1-1 Container 내부 교체 포함 |
| 4-4 | 리포트 | Page | `/finance/reports?view=trend\|category&range=6\|12` | |
| 4-5 | 예정·반복 결제 | Page | `/finance/recurring` | |
| 4-5-1 | 반복 결제 설정 | Sheet | Overlay `recurring-sheet` (new\|edit) | 삭제 확인 Modal 중첩 허용 |
| 5-1 | 연동 | Page | `/settings/integrations` (`/settings` → redirect) | |
| 5-1-1 | 연동 해제 확인 | Modal(≥768)/Sheet(≤767) | Overlay `disconnect-confirm` | |
| 5-2 | 일반 | Page | `/settings/general` | |
| 5-3 | 데이터 관리 | Page | `/settings/data` | 내부 State(파일선택·검증·확인·진행·완료·오류) |
| 6-1 | 메모·할 일 목록 | Page | `/memo?period=all\|today\|week&status=all\|open\|done&ctx=due-today` | `ctx` = "오늘 기한 할 일" Context |
| 6-2 | 메모 시트 | Sheet | Overlay `memo-sheet` (new\|detail\|edit) | |
| 6-2-1 | 연결 대상 선택 | Modal(≥768)/Sheet(≤767) | Overlay `link-picker` | 6-2 숨김 |
| — | 더보기(Mobile) | Sheet | State | 화면 ID 아님 |
| — | NotFound | Page | `*` | 기술 안전망 |

### 4.1 Context 유지 규칙의 구현
- Dashboard → 목록 이동 시 Query로 필터를 전달한다(예: KPI 이번 달 지출 → `/finance?period=month&type=all`, 카테고리 막대 → `/finance?period=month&category=<id>`, KPI 안 읽은 메일 → `/mail?filter=unread`, KPI 오늘 할 일 → `/memo?ctx=due-today`). 진입 필터는 선택 상태의 Control/칩으로 화면 상단에 보이고, 브라우저 뒤로가기는 대시보드로 돌아온다.
- Overlay는 배경 Page를 Unmount하지 않는다 → 저장/취소하면 호출한 화면 그 자리(스크롤·필터·선택 월 유지). `ScrollRestoration`은 Page 간 이동에만 사용.
- 호출 Context 복귀: `OverlayEntry.returnTo`(예: 6-2 → 2-3 저장 후 6-2 복귀, 2-4의 "연결된 메모 열기" → 6-2 → 닫으면 2-4 복귀).
- Search 결과에서 일정/메일 클릭 = 결과 Page 위에 Overlay(닫으면 결과 Page). 거래 클릭 = `/finance?tx=<id>`로 이동(4-1 위 4-1-1 선택, DASH3 1-1-4).

---

## 5. Component Hierarchy

```
<App>
  <Providers>  (Clock · Breakpoint · Overlay · Toast)
    <RouterProvider>
      <AppShell>
        <Sidebar | Rail | BottomNav>      (presentation + tier)
        <Topbar>                          Search(1-1-4 입력) · Bell(1-1-3) · QuickAdd(1-1-2)
        <main> <Outlet/> </main>          Page
        <OverlayHost/>                    stack 렌더 (Modal/Drawer/Sheet/Popover…)
        <ToastHost/>                      단일 Slot
      </AppShell>
```
Page 예시(요약):
- `DashboardPage` → `SummaryRow(KpiCard×4)` + `WidgetGrid(Desktop 4칸 | Mobile 1열)` → `WidgetFrame(헤더: ≡ 핸들 · 제목 · ⋯ · ◢)` → `WidgetBody(registry[widgetId][size])`; `EditBar`; `WidgetDrawer(+SizePreviewPanel)`.
- `CalendarMonthPage`(`MonthGrid`, `YearMonthPicker`), `CalendarDayPage`(`DayTimeline`, `DatePicker`).
- `FinancePage`(`FinanceTabs`, `KpiRow`, `CategorySummary`, `Filters`, `TransactionList(TransactionRow)`) + `TransactionPanel`(detail | form 교체 Container) 등.
- `MemoPage`(`QuickInput`, `Filters`, `MemoList(MemoCard)`) + `MemoSheet`(new|detail|edit) + `LinkPicker`.
- `MailPage`(`GmailStatusChip`, `MailFilter`, `MailList`) + `MailDetail`.
- `SettingsLayout`(tabs) → `IntegrationsPage` / `GeneralPage` / `DataPage`.

공유 Component 소유: 공통 Primitive는 `ui`, 도메인 의존 Component는 해당 모듈(예: `TransactionRow`는 finance). 모듈 간 공유가 필요하면 `modules/<m>/index.ts`로 공개한다.

---

## 6. State Management 정리

| 종류 | 저장소 | 예 |
|---|---|---|
| 영속 데이터 | Dexie + liveQuery | 일정·거래·메모·카테고리·예산·반복 규칙·영수증 |
| 영속 설정 | localStorage + Zustand 미러(`storage` 이벤트로 다른 탭 동기화) | 주 시작일 · Dashboard Layout · 알림 읽음/Snooze |
| 화면 URL 상태 | Router Query | 필터·기간·선택 월/일·`tx` |
| UI 임시 상태 | Zustand | OverlayStack · Toast/Undo · `dashboardUi`(editing · drag · resize · drawerOpen) · 검색 입력 |
| 폼 상태 | react-hook-form | 각 Form |
| 외부(Mail) | MailProvider 구독 | 연결 State · 목록 |

장애/지연 주입(TD-D10)은 Repository 경계 한 곳에서 처리한다 → Loading/Save Error를 모든 모듈에서 같은 방식으로 재현한다.

---

## 7. Data Model

### 7.1 Dexie Schema v1 (DEV-G-01이 전체 Table을 한 번에 선언 · 이후 Unit은 Schema를 바꾸지 않는다. 바꿔야 하면 dev-lead가 Version 2를 설계)
```ts
// 날짜 'YYYY-MM-DD', 시각 'HH:mm', 금액 = KRW 정수(원), id = crypto.randomUUID()
interface EventRecord {            // 2-x
  id; title; date; allDay: boolean; startTime?; endTime?;
  repeat?: { freq: 'daily'|'weekly'|'monthly'|'yearly'; weekdays?: number[] /*0-6 weekly만*/; until?: string };
  exdates: string[];               // "이 일정만" 삭제된 회차 날짜
  note?; createdAt; updatedAt;
}
interface MemoRecord {             // 6-x  (별도 memo/task Type 필드 없음)
  id; body; description?; isTask: boolean; done: boolean; doneAt?; dueDate?;
  linkedEventId?; linkedTransactionId?;   // 종류당 최대 1
  createdAt; updatedAt;
}
interface TransactionRecord {      // 4-x
  id; type: 'income'|'expense'; title; amount; categoryId; date; method: PayMethod; memo?;
  receiptId?; recurringRuleId?; recurringOccurrence?: string; createdAt; updatedAt;
}
type PayMethod = 'credit'|'debit'|'cash'|'transfer'|'etc'; // 수입은 transfer|cash|etc만
interface CategoryRecord { id; name; createdAt }           // 내 카테고리만 저장
//   기본 13개는 코드 상수(고정 id: 'cat_food' …). 거래는 categoryId로 참조 → 이름 변경 시 과거 거래 자동 반영
interface BudgetRecord { effectiveMonth: 'YYYY-MM' /*PK*/; amount }
//   month M의 예산 = effectiveMonth ≤ M 중 가장 최근 값. 수정 = 현재 월 행 upsert(소급 없음, 과거 월 값 유지)
interface RecurringRuleRecord { id; title; amount; categoryId; method; freq: 'weekly'|'monthly'|'yearly'; startDate; createdAt }
interface ReceiptRecord { id; blob: Blob; mime; name; size; createdAt }
```
Index: events `id, date`; transactions `id, date, type, categoryId, recurringRuleId`; memos `id, createdAt, dueDate, linkedEventId, linkedTransactionId`; categories `id, &name`; budgets `effectiveMonth`; recurringRules `id`; receipts `id`.

### 7.2 localStorage Key
- `myerp.dashboard.layout.v1` — `StoredLayout` (§9.2)
- `myerp.settings.v1` — `{ weekStart: 'mon'|'sun' }` (기본 'mon')
- `myerp.notifications.v1` — `{ read: string[], snoozeUntil: Record<string,string> }`
- `myerp.dev.mailMock.v1` — 개발 전용(운영 빌드 미포함)

### 7.3 규칙 요약 (Domain에서 Unit Test로 고정)
- **Budget State** (FIN3 ②): 사용률 = 지출÷예산. `<90%` Normal · `90–<100` Warning · `=100` Fully Used(라벨 "남은 예산" · ₩0 · "100% 사용") · `>100` Over(라벨 "예산 초과" · 지출−예산 "초과"). 사용률 Bar는 100%에서 멈춤. 예산 미설정 = 별도 State.
- **Category Spending**: Bar·% 분모 = 이번 달 전체 지출(상위 N 합계 아님).
- **Daily Spending**: 해당 날짜 expense 합. 0이면 금액 숨김.
- **오늘 할 일**: 할 일 ∧ 미완료 ∧ dueDate=오늘 = 남은 개수. 보조 "전체 X · 완료 Y" = dueDate=오늘 할 일 전체/완료. 6-1 `ctx=due-today` 목록 건수와 항상 같다.
- **6-1 기간 기준일**: 순수 메모=작성일 · 할 일(기한 있음)=기한 · 할 일(기한 없음)=작성일.
- **카테고리 삭제**: 사용 거래 ≥1 → 삭제 불가. 이름 변경: 사용 거래가 있으면 확인 후 ID 불변이라 일괄 반영.
- **통화**: KRW 정수 고정. 표시 `₩1,240,000` · 압축 표기 `520k` / `1.24M`(M은 소수 2자리까지, 후행 0 제거).

---

## 8. Calendar · 반복 일정 엔진

- `domain/recurrence.ts`: `expand(event, rangeStart, rangeEnd) → Occurrence[]` (`daily` / `weekly`+요일 / `monthly`(TD-A09 말일 처리) / `yearly`(2/29 → 평년 2/28) · `until` 포함 · `exdates` 제외). Month/Day/Dashboard/알림/검색이 모두 이 함수를 쓴다.
- 삭제: "이 일정만" = `exdates`에 날짜 추가. "이 일정 및 이후" = `repeat.until`을 해당 회차 전날로 줄임(첫 회차면 이벤트 삭제). 지난 회차는 기록으로 남는다.
- Month Cell: 일정 Preview 최대 3 + "+ n개 더"(Cell 높이 고정). 종일은 "종일 ·" 접두 + Ink Navy 바, 시간 일정은 좌측 4px Event(Cobalt) 바(§14).
- Day View: 시간축 `00:00–24:00` 렌더 후 초기 스크롤을 06:00(오늘이면 현재 시각 라인 위치)에 맞춘다(= "기본 06–24, 범위 밖은 스크롤", CAL2 D8). 겹침: Desktop 2열 + "+n", Mobile Stack.
- Month의 D17 Prefill: ① 선택 날짜 ② 없으면 현재 월이 오늘의 월이면 오늘 ③ 아니면 보고 있는 월 1일(날짜 필드 Focus).
- 주 시작일 = Settings(TD-A21).

## 9. Dashboard

### 9.1 Widget Registry (`domain/widgetRegistry.ts`) — POL2 C절 §2의 표를 코드화
| Widget ID | 이름 | 그룹 | Default | Desktop 지원 Size → Footprint(열×행) | Mobile |
|---|---|---|---|---|---|
| `timeline` | 오늘 타임라인 | 일정 | ✔ M | M 2×2 · L 3×3 · W 4×3 | Compact/Standard |
| `monthCalendar` | 월간 캘린더 | 일정 | ✘(선택 추가) | M 2×2 · L 4×3 | Compact/Standard |
| `recentMail` | 최근 메일 | 메일 | ✔ M | S 1×2 · M 2×2 · L 3×2 | Compact/Standard |
| `categorySpending` | 카테고리별 지출 | 가계부 | ✔ L | S 1×2 · M 2×2 · L 3×2 | Compact/Standard |
| `upcomingPayments` | 다가오는 결제 | 가계부 | ✔ S | S 1×2 · M 2×2 · L 3×2 | Compact/Standard |
| `budgetStatus` | 예산 현황 | 가계부 | ✘ | S 1×2 · M 2×2 | Compact/Standard |
| `memo` | 메모 | 생산성 | ✔ W | M 2×2 · W 4×2 | Compact/Standard |

한 대시보드에 같은 위젯은 1 Instance. 모든 Size 최소 2행. 하나의 Size Config를 Drawer·Size Preview·⋯ 메뉴·Resize·렌더링이 같이 읽는다(POL2 C §2).

### 9.2 Layout State (localStorage `myerp.dashboard.layout.v1`)
```ts
interface StoredLayout {
  schemaVersion: 1;
  desktop: { items: { id: WidgetId; size: 'S'|'M'|'L'|'W'; x: number /*0-3*/; y: number }[] } | null; // null = Default Layout
  mobile:  { items: { id: WidgetId; size: 'compact'|'standard' }[] } | null;                       // null = 아직 생성 안 됨
}
```
- Default Layout(Desktop): `timeline M (0,0)` · `recentMail M (2,0)` · `categorySpending L (0,2)` · `upcomingPayments S (3,2)` · `memo W (0,4)`. (POL2 C §1)
- 모바일 Layout은 처음 모바일로 렌더되는 순간 Desktop 순서(행→열)로 만들어 저장한다(TD-A05). 이후 서로 영향 없음.
- **검증(load 시)**: `schemaVersion` 불일치 · 없는 위젯 ID · 지원하지 않는 Size · 격자 밖(x+w>4, y<0) · 겹침 · 중복 Instance 중 하나라도 있으면 해당 Device Layout을 Default로 복구(앱은 정상 동작, 예외 없음).
- 조작(이동·크기·추가·제거·초기화)은 즉시 저장. "초기화" = 해당 Device Layout을 `null`(Default)로. 초기화/제거 Undo(5초)는 직전 Layout Snapshot을 복원.

### 9.3 Layout Engine 알고리즘 (`domain/dashboardLayout.ts` · 모두 순수 함수)
좌표계: 열 0..3, 행 0.. (무한). 위젯 = `{x,y,w,h}`.
1. `placeAt(layout, id, size, x, y)` — (x는 `0..4-w`로 Clamp) 대상을 (x,y)에 둔다. 겹치는 기존 위젯을 `(y,x)` 순서로 하나씩 처리: ① 놓인 위젯의 오른쪽 끝(`placed.x+placed.w`)으로 옮겨 **같은 행에 들어가고 어떤 위젯과도 안 겹치면** 오른쪽으로 이동, ② 아니면 놓인 위젯 아래 행(`placed.y+placed.h`), 왼쪽 끝부터 가장 가까운 빈 자리로 이동. 이동된 위젯이 또 다른 위젯과 겹치면 같은 규칙으로 연쇄 처리. 크기는 절대 바꾸지 않는다. 종료 후 `compact`.
2. `compact(layout)` — 위젯을 `(y,x)` 순으로 훑으며 각 위젯을 "자기보다 앞선 위치(위쪽 행 → 같은 행이면 왼쪽 칸)" 중 **현재 크기 그대로 들어가는 가장 앞선 슬롯**으로 옮긴다. 변화가 없을 때까지 반복. 크기를 바꿔야만 메울 수 있는 빈칸은 그대로 둔다(구조적 빈칸 허용).
3. `resize(layout, id, newSize)` — 지원 Size(레지스트리)일 때만. 새 Footprint가 다른 위젯과 겹치면 `placeAt` 규칙으로 주변을 재배치(대상 위젯의 x는 Clamp). 다른 위젯 크기는 불변.
4. `firstFit(layout, size)` (Click Add) — 행 0부터 아래로, 각 행에서 왼쪽 칸부터 훑어 처음으로 들어가는 슬롯. 없으면 마지막 행 아래(`y = 현재 최대 y+h`, `x=0`)에 추가 + "잠시 강조"를 위한 `highlightId` 반환.
5. `previewDrop` / `previewResize` — 위 함수를 Pointer 이동 중 호출해 Placeholder와 연쇄 재배치 미리보기를 계산(원본 Layout은 변경하지 않음).
6. Pointer→Grid 변환: Grid 컨테이너 좌표에서 `col = floor(px / (colW+gap))`, `row = floor(py / (rowH+gap))`. `rowH`/`gap`은 CSS 변수 `--grid-row`/`--grid-gap`(§14).
Unit Test는 POL2 §4배치 · DASH3 1-2-2 / 1-2-3 예시(최근 메일을 첫 자리로 → 다가오는 결제 "밀려남", 카테고리 Medium→Large 시 다가오는 결제 "아래로 밀림")를 Fixture로 포함한다.

### 9.4 편집 모드
- 상태: `dashboardUi.editing`(URL 아님). 켜면 KPI 잠금(Dim, 핸들/메뉴 없음), 각 위젯 헤더에 ≡ · `Size · 칸수` 라벨 · ⋯, 우하단 ◢(Desktop만), 본문 클릭 잠금(Dim + 링크/버튼/입력 비활성 · 메모 위젯 "편집 중에는 입력할 수 없습니다"). `[완료]` = `editing=false`만(저장 X, 이미 저장됨).
- 드래그 = ≡ 핸들에서만 시작(dnd-kit PointerSensor + KeyboardSensor + Touch long-press). 끄는 동안 `DragOverlay`(Floating, 그림자·기울기) + 같은 크기의 점선 Placeholder + `previewDrop` 결과로 주변 위젯 실시간 재배치. 격자 밖은 가장 가까운 칸으로 Snap.
- 리사이즈 = ◢ 핸들 Pointer Drag → 포인터 위치를 가장 가까운 "지원 Size"로 Snap + 굵은 점선 외곽선 + "Large · 3×2" 라벨. 지원 안 하는 단계는 흐리게.
- ⋯ 메뉴: 크기 변경(지원 Size만, 한 크기만 지원하면 줄 숨김) · (위젯 설정 숨김, TD-A22) · 대시보드에서 제거. 접근성 보조: 위/아래/왼쪽/오른쪽 이동 명령(키보드·스크린리더).
- 모바일: Resize 없음. 세로 재정렬(≡ 드래그 또는 헤더 길게 누르기) + ⋯ 메뉴(간단히 보기(Compact) / 자세히 보기(Standard) · 위로·맨 위로·아래로·맨 아래로 · 제거). 놓일 자리에 같은 높이의 슬롯 표시("여기로 이동").

### 9.5 Content Density (POL2 C §4 → Token)
- `--row-min-h: 26px; --row-pad-y: 3px;` Row 간 추가 여백 없음(점선 divider만). `DensityRow` 한 Component가 List/Timeline/Mail/Payment Row에 공통 사용.
- 위젯 본문 구조 = Header → Content(위에서부터) → 남는 여백(Footer 앞 한 곳) → Footer/CTA. `justify-content: space-between` / `flex-grow`로 항목 사이 간격 분배 금지(Lint 규칙 대신 Component Test로 확인: Row 높이가 Size와 무관).
- 메타(발신자·시간)는 `nowrap + ellipsis`. 시간축을 픽셀로 비례 표현하지 않는다(대시보드 타임라인).

---

## 10. Integration Boundary (Mail)

```ts
type MailConnection = 'disconnected' | 'connected' | 'syncing' | 'error';
interface MailSummary { id; senderName; subject; receivedAt: string /*ISO*/; read: boolean; hasAttachment: boolean }
interface MailDetail extends MailSummary { senderAddress; bodyText: string /* v1은 Plain Text만. HTML Sanitization = Integration 단계 */ }
interface MailProvider {
  readonly id: 'null' | 'mock' | 'gmail';
  getConnection(): MailConnection;
  subscribe(fn: (c: MailConnection) => void): () => void;
  connect(): Promise<void>;           // NullProvider: no-op (TD-A06)
  reauthenticate(): Promise<void>;
  disconnect(): Promise<void>;
  listMessages(): Promise<MailSummary[]>;   // 원본 후보. 7일 규칙·정렬은 domain/mailVisibility가 적용
  getMessage(id: string): Promise<MailDetail>;
  buildOpenUrl(id: string): string;    // [Gmail에서 열기 ↗]
}
```
- UI/Dashboard/검색/설정은 `getMailProvider()`(싱글톤)만 사용 → Gmail 도입 시 `GmailProvider`만 추가.
- **표시 범위 규칙은 Provider 밖에 둔다**(`domain/mailVisibility.ts`): 안 읽음 = 기간 제한 없음, 읽음 = 수신일 기준 최근 7일, 전체 = 둘의 합집합, 수신 최신순(안 읽음 상단 고정 없음). 읽음 7일 판정은 `now()`(Clock) 기준.
- 운영 빌드 번들에는 `MockProvider`와 샘플 데이터가 포함되지 않는다(조건부 import + 빌드 후 grep 검증). `gmail`/`googleapis`/OAuth 문자열·SDK·네트워크 호출 0건.
- 상태 매핑: `disconnected`→Chip "Gmail · 미연동"/3-1 State C · `connected`→"연결됨" · `syncing`→"동기화 중"(목록 Loading과 함께 가능) · `error`→"연동 오류"(3-1 State H와 함께). Chip은 아이콘 모양 + Text(Color 단독 X).
- 읽음 상태 표시만(상세 진입이 읽음 상태를 바꾸지 않음 · [읽음으로 표시] 없음).
- Calendar는 v1 = MY.ERP 자체 일정. Google Calendar는 **Interface조차 만들지 않는다**(Phase 2). 5-1에 정적 Card만("Phase 2 예정", 버튼 없음).

---

## 11. 모듈별 설계 요약

### 11.1 Finance
- 4-1 Page 구성: Header(`+ 거래 입력` Primary + `카테고리 관리` Secondary; ≤767은 ⋯ 더보기) → KPI 4 → Category Spending(당월 고정, Desktop 상위 4 / Mobile 상위 3·% 숨김) → 거래내역(선택 기간) 필터 → Date Group List. 가계부 상단 탭(거래·예산 현황·예정 결제·리포트) = 4개 Route.
- KPI와 Category Spending은 기간 Filter와 무관하게 "당월". 거래내역은 Period/Type/Category/Method/Search의 AND.
- 거래 Filter 유형 변경 시: 카테고리 유지, 결제/입금 방식은 전체로 초기화(Label/Option Domain 변경).
- 4-1-1 Drawer(≥768, Non-modal: Backdrop 없음 · 목록 조작 유지 · 다른 Row 클릭 = 같은 Drawer 내용 교체) / Bottom Sheet(≤767, Backdrop). `TransactionPanel` 하나가 `detail` ↔ `edit` 내용을 같은 Container에서 교체한다(닫았다 다시 열기 금지).
- 4-3 New는 어떤 Page에서나 `openTransactionForm({mode:'new', prefill, lockType?, returnContext, onSaved})` 공개 함수로 연다(4-5 `[지출로 기록]` · Quick Add · 알림 · 메모 `[지출로]`가 사용).
- 영수증: 거래당 1개 `ReceiptRecord`. 거래 삭제 = 거래+영수증+Memo 연결을 하나의 Undo Snapshot(TD-D16).
- 카테고리: 변경 즉시 반영(Select Option · 거래 Row · 상세 · Filter). 선택 중이던 카테고리 Filter가 삭제되면 그 Filter만 전체로.
- 반복 결제: 자동 거래 생성 없음. `recurringPayments.ts`: `nextOccurrence(rule, recordedSet, today)` · 말일 처리 · 지난 미기록(TD-A10). 기록된 회차는 `Transaction.recurringRuleId + recurringOccurrence`로 판정, 거래 상세에 "반복 결제에서 생성됨".
- 리포트: 월별 합계(수입/지출), 최근 6/12개월(이번 달 포함 · `*` 진행 중), 카테고리별 지출 비중(지출만).

### 11.2 Memo / Task
- 한 레코드(`isTask`로 할 일 표시). 연결: `linkedEventId`/`linkedTransactionId` 각 최대 1. 저장 성공 시에만 Link 확정(일정으로/지출로 Flow는 원본 저장 `onSaved` 콜백에서 Link 기록, 취소하면 생성·연결 없음).
- 원본 삭제 시 Memo의 Link는 남기고 "삭제된 일정/거래" 표시(참조 조회 실패 = 삭제됨으로 해석). Memo 삭제 = Link 제거(원본 유지), Undo 시 Link 복원.
- Dirty = Initial(New=처음 상태 / Edit=저장값)과 비교. 만들기 Flow 진입 Prefill은 "마지막 저장값"(폐기한 값 전달 안 함).
- 6-2-1: 6-2 숨김(입력값 유지) · 선택은 6-2 Dirty에 반영(저장 시 확정).

### 11.3 Settings
- 5-1: Mail Provider 구독. 5-2: `weekStart`(즉시 저장 · "저장됨 ✓" 1~2초). 5-3: TD-D20.
- 설정 탭: Desktop 좌측 Tab / Mobile 상단 전체 폭 Tab.

### 11.4 Global Search (1-1-4)
`domain/search.ts`: 일정 제목 · 메일 제목(Provider가 연동일 때 가시 범위 내) · 거래명(가맹점명) 부분 일치(대소문자 무시 · 입력은 Regex 아닌 문자열로 처리). 반복 일정은 시리즈당 1건(기간 안 가장 가까운 회차). 결과: 전체 / 일정 / 메일 / 지출 탭 + 건수, 지출 2건 이상이면 합계 줄. 한글 IME 조합 중 Enter는 제출하지 않는다.

### 11.5 Quick Add (1-1-2) · Notification (1-1-3)
- Quick Add: Dropdown(≥768) / Sheet(≤767, Bottom Nav ＋). 일정 → 2-3(오늘 Prefill) · 지출 → 4-3(오늘·지출) · 메모 → 6-2 New. 최근 입력 = 최근 지출 중 (거래명·카테고리·금액)이 다른 상위 2건(없으면 "최근 항목 없음" 상태). 단축키 ⌘1/⌘2(Windows/Linux는 Ctrl). 다른 Form/Modal이 열려 있으면 무시.
- Notification: TD-D21/TD-A01. 뱃지 = 안 읽은 알림 수. `[모두 읽음]` = 현재 알림 ID 전부 읽음 처리. 결제 알림 `[지출로 기록]` = 4-3 Prefill(거래명·금액·카테고리·결제수단·예정일, 메모 제외) + 저장 성공 시 해당 회차 기록됨 → 알림 소멸. `[나중에]` = 결제 당일 08:00까지 숨김.

---

## 12. Responsive Architecture

| Tier | 폭 | Navigation | Overlay Presentation | Dashboard | 비고 |
|---|---|---|---|---|---|
| Desktop | ≥1024 | 전체 Sidebar(연동 박스 포함) | Modal / Drawer(352px, Non-modal) / Right Sheet | 4칸 Grid · KPI 4열 | |
| Tablet | 768–1023 | 아이콘 Rail(TD-A03) | Desktop과 동일(Drawer `min(352px, 80vw)`) | 4칸 Grid(Desktop Layout 사용) · KPI 2×2 | Filter Wrap 허용 |
| Mobile | ≤767 | Bottom Nav(대시보드·캘린더·＋·가계부·더보기) | Bottom/Full-height Sheet (+ Backdrop) · Modal류는 Sheet로 | 1열 · KPI 2×2 · Compact/Standard · Mobile Layout | `≤480`: 거래 Row 2줄, 카테고리 요약 상위 3·% 숨김, Period/Type 직접 노출 |

- 터치 타깃 ≥44px(Mobile). Month Cell은 Dot/개수(제목 없음). Mail 목록은 3행 구성(Table 축소 아님).
- 이 표가 `useBreakpoint()`의 유일한 근거 → 각 컴포넌트가 임의 Media Query를 만들지 않는다(예외: 순수 CSS 간격 조정).
- 브라우저 Resize/회전 시 Overlay 형태 전환(Drawer↔Sheet)은 내용을 잃지 않고 같은 State로 다시 그린다.

---

## 13. 공통 UX 패턴 · Error/Empty/Loading · Accessibility

### 13.1 State 처리
- Empty/Loading/Error는 화면이 아니라 State(IA5 §1). Page 구조(Header·Grid·Filter)는 어떤 State에서도 유지, "불러오는 중…" 전체 교체 금지 → 영역 Skeleton.
- 저장 실패 = Form을 닫지 않고 입력값 유지 + Form 상단/하단 Inline 문구 + [다시 시도](각 문구는 해당 Wireframe 원문).
- Success Toast 규칙은 모듈별 원문 준수(예: 거래 저장 Toast 없음, 일정 추가 Toast "일정을 추가했습니다", 메모 저장 Toast 없음).
- Toast는 전역 단일 Slot, Undo 5초(TD-D16). Context 이탈 시 정책대로 확정.
- 앱 전체 안전망: `ErrorBoundary`(예상 못한 렌더 오류) + NotFound. DB 사용 불가(IndexedDB 차단)는 "저장소를 사용할 수 없습니다" 한 줄 안내(Product 화면 아님, 기술 안전망).

### 13.2 Accessibility (WCAG 2.1 AA 목표)
- Modal/Sheet: Focus Trap · ESC 닫기 · 닫힌 뒤 호출 요소로 Focus 복귀 · `role="dialog"` + `aria-modal`. Non-modal Drawer(≥768): Focus 이동은 하되 Trap 없음 · ESC로 닫기.
- 키보드: 모든 Popover/Dropdown/Menu 방향키·ESC. Dashboard 드래그는 dnd-kit KeyboardSensor + ⋯ 메뉴 이동 명령 + `aria-live` 안내. Month Grid = `role="grid"` 화살표 이동.
- Color 단독 구분 금지(Product 규칙): 읽음/안읽음(●/○+Weight) · 수입/지출(+/− 기호) · 예산 경고(⚠ Text) · Gmail 상태(아이콘+Text) · 차트(채움/빗금+범례).
- Contrast 4.5:1(본문)/3:1(대형·UI). Mist(#a6bbd1)는 Disabled 전용(본문 문자색 금지, Design_1 기준).
- `prefers-reduced-motion` 존중(드래그 기울기·Toast 애니메이션 축소). Mobile 터치 타깃 ≥44px.
- Landmark(`header`/`nav`/`main`), 페이지 `<title>` 갱신, 숫자·금액은 `aria-label`로 의미 있게(예: "마이너스 5,500원").

### 13.3 Security / Privacy (로컬 앱 기준)
- 네트워크 호출 0(운영 빌드): `<meta CSP>` `default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'` — 폰트는 Self-host. 분석·Tracker 없음.
- `.env`/Secret 불필요(Mail Provider 선택자 `VITE_MAIL_PROVIDER`는 비밀 아님). 메일 본문은 Plain Text로만 렌더(XSS 방지 = 문자열로만 출력, `dangerouslySetInnerHTML` 금지 → Lint 규칙).
- 데이터는 평문으로 브라우저 저장소에 있음(암호화 없음). 백업 JSON도 평문 → FYI(§15).

---

## 14. Visual Token 방향 (Design_1.md 기반 · ERP 밀도 우선 · DB42)

### 14.1 원칙
- 출발점 = Design_1.md "Navy ink on cool marble": Cloud 캔버스 + White Card(Hairline Border + Blue-tinted 다층 Shadow) + Ink Navy 텍스트(순수 #000 금지) + Signal Blue 단일 Primary Action. 구조·UX·기능은 참고하지 않는다.
- 충돌 시 우선순위: Product(Policy Density Token · Color 단독 구분 금지 · Warning 표현 · WCAG AA) > Design_1.md 분위기. **적용 금지(Landing 전용)**: 50–80px Hero 제목, Trust Logo Strip, magenta/cyan 장식 Blob, Social Sign-in, Gradient 배경, 큰 Section Gap, Card Padding 24px. 제목·Padding은 ERP 밀도로 번역한다.
- 변경하지 않는 것: Screen ID · Navigation · 기능 · Widget · Layout · Grid · Density Token.

### 14.2 폰트 (Gilroy 대체) — L2 결정
| 역할 | Design_1 원본 | 구현 | 근거 |
|---|---|---|---|
| 전체 UI | Gilroy(유료, 한글 없음) | **Pretendard Variable**(OFL, 한글+Latin, npm `pretendard` 기존 Dependency, Dynamic Subset) | Design_1이 Manrope/Inter 대체를 권고. Pretendard의 Latin은 Inter 계열이라 권고를 충족하며 한글을 지원한다. 신규 Dependency 0, Self-host 유지 |
| 페이지 제목 | Gilroy 700 | Pretendard 600, 28px(기존 Layout 높이 유지) | Serif 제거 |
| 숫자·시각 | (없음) | Pretendard + `font-variant-numeric: tabular-nums` | Space Mono는 새 톤과 이질적 → 제거 |
- **제거 Dependency**: `@fontsource-variable/noto-serif-kr` · `@fontsource/space-mono`(`--font-serif` 제거, `--font-mono`는 Pretendard로 Alias하되 `.font-mono`에 tabular-nums 적용). 외부 CDN 요청 0 유지.
- Weights: 400 본문 · 500 보조/라벨 · 600 버튼·소제목·제목 · 700 KPI 수치 강조 시.

### 14.3 Color (CSS 변수 · `tokens.css`)
| Token | 값 | 용도 |
|---|---|---|
| `--color-canvas` | `#f8f9fb` (Cloud) | Page 배경 전용 |
| `--color-paper` | `#ffffff` | Card · Modal · Drawer · Popover · Sticky Footer 표면, Primary/Dark 버튼 글자 |
| `--color-ink` | `#0b3558` (Ink Navy) | 텍스트 · 제목 · Icon · Dark(Secondary) Button |
| `--color-ink-hover` | `#082a45` | Dark Button Hover |
| `--color-text` | `#0b3558` | 본문(= Ink). 순수 #000/#222 금지 |
| `--color-slate` | `#476788` (Slate Gray) | 보조 텍스트(기존 `text-text/70` 계열 대체, AA 4.5:1 이상) |
| `--color-mist` | `#a6bbd1` | Disabled·비활성 Icon 전용(본문 텍스트 금지) |
| `--color-primary` / `--color-primary-hover` | `#006bff` / `#0057d1` | Primary Action 채움(글자 White ≥4.5:1) · Focus Ring · Link |
| `--color-surface-1` | `#f0f3f8` (Pebble) | Input Fill · 칩 · Hover Wash · 보조 Panel |
| `--color-surface-2` | `#e3eaf4` | Hover (Pebble 위) |
| `--color-surface-3` | `#dbe8fb` | Selected(Segmented/필터) — 글자 Ink |
| `--color-border` | `#d4e0ed` (Hairline) | Card/구분선 Border |
| `--color-badge` / `--color-badge-ink` | `#e6f0ff` / `#004eba` (Deep Cobalt) | Badge · Active Nav(배경/글자) — Signal Blue 글자는 `#e6f0ff` 위에서 AA 미달이라 Cobalt 사용 |
| `--color-event` | `#004eba` | 시간 일정 좌측 4px Bar · 일정 Link(Wireframe 파랑 표기의 번역) |
| `--color-warning-ink` / `--color-warning-wash` | `#7a4b00` / `#fff3dc` | 예산 Warning·Over, 지난 결제 — 항상 ⚠ Text 병행(의미 보존) |
| `--color-destructive` | `#0b3558` (+ 확인 Modal 문구) | 파괴적 Action("검정 Destructive" 의미를 Dark Navy로 번역, Primary Blue와 구분) |
| `--color-now` | `#d92d4b` | 일 뷰 현재 시각선(기존 red-600 대체) |
| Backdrop | `ink/40` (Navy 틴트) | 중립 Black 금지 |
- 장식 Blob 색(Magenta/Cyan)·Carbon 은 정의하지 않는다. 모든 Hex는 `tokens.css` 한 곳에만 둔다(컴포넌트에 하드코딩 0).
- 파괴적 Action은 Dark Navy 채움이라 Primary(Blue)와 시각적으로 구분되며, 의미는 항상 Label/확인 Modal로 병행한다.

### 14.4 Shape / Shadow / Spacing / Density
- Radius: **Card/Modal/Drawer/Widget 16px**(L2: Design_1의 16~24 중 ERP Widget 밀도 기준 16) · **Control(Input·Select·Button) 8px** · Badge/Chip 9999px · Nav Item 8px · 소형 Bar 4px.
- Shadow(Blue-tinted, `rgba(71,103,136,…)`, `@theme --shadow-*`로 Tailwind 클래스를 재정의): 정지 상태 Widget/Card = `--shadow-card`(Design_1 "Link card" 3층, 밀집 Grid용으로 가장 약한 안) · Dropdown/Popover = `shadow-lg`(= Button 3층) · Modal/Drawer/Sheet/Drag Overlay = `shadow-xl`·`shadow-2xl`(= Elevated Product Card 3층). 중립 Black 그림자 금지. Primary/Dark Button은 Hover 시에만 Shadow.
- Spacing: Base 8px 계열. Card Padding은 기존 Layout 유지(Design_1 24px는 Landing용 → 미적용).
- **Density Token (Product 우선)**: `--row-min-h: 26px` · `--row-pad-y: 3px` · Row 간 추가 여백 0(점선 divider).
- Dashboard Grid: `--grid-cols: 4` · `--grid-gap: 16px` · `--grid-row: 112px`. 값은 Token 한 곳.
- Type Scale(ERP): caption 11 · body 13–14 · label 12(600) · subheading 16 · heading-sm 20 · page-title 28(Pretendard 600) · KPI 수치 24–28(tabular-nums). Design_1의 38–80px Display는 사용하지 않는다.

### 14.5 Component 시각 요약
- Primary Button = Signal Blue 채움 + White 글자(600) · Hover Primary-hover. Secondary(Dark) = Ink Navy 채움. Outline/Ghost = Hairline(또는 ink/30) + Ink 글자. Destructive = Ink Navy 채움. Disabled = Mist 글자 + Pebble 배경.
- Input/Select/Textarea = Pebble 채움 + 1px ink/30 Border + 8px · Focus = 2px Primary Ring.
- Card/Widget = Paper + 1px Hairline + `--shadow-card` + 16px. KPI 카드 동일. Warning Card = Warning-wash + Warning-ink + ⚠.
- Badge/Chip = Badge 배경 + Cobalt 글자 + 9999px. Segmented 선택 = Surface-3 + Ink(600).
- Nav Item(Sidebar/BottomNav) Active = Badge 배경 + Cobalt 글자 + 600. Hover = Surface-1.
- Drawer/Sheet/Modal/Popover = Paper + Hairline + Blue-tinted Shadow. Focus Ring 전역 = 2px Primary, offset 2px.
- 접근성: 텍스트 4.5:1 / UI 3:1 유지, axe e2e 통과가 Gate.

---

## 15. Risks, 제약, CEO 참고(FYI · Gate 아님)

### 15.1 Technical Risk
| # | Risk | 영향 | 대응 |
|---|---|---|---|
| R1 | 데이터가 브라우저 로컬 → 브라우저 데이터 삭제·기기 변경 시 소실 | 높음 | Product가 허용한 유일한 안전장치 = 5-3 JSON 백업. 일정 주기 백업 UI를 새로 만들지 않음(Product 범위). FYI 참고 |
| R2 | 대시보드 Layout Engine 규칙 복잡(연쇄 Reflow · Compact) | 높음 | 순수 함수 + 예제 기반 Unit Test를 먼저 작성(DEV-1-2 Gate), UI는 그 뒤 |
| R3 | 도구 Major 고정(Node 20.18.1) 때문에 최신 Library 일부를 못 씀 | 낮음 | TD-D03. 필요 시 `.nvmrc`/Node 업그레이드는 별도 결정(사용자 PC 변경이라 CEO 확인 후) |
| R4 | ⌘1 / ⌘2 단축키가 브라우저의 "탭 1/2 선택"과 충돌 가능 | 중간 | 앱은 `keydown`에서 `preventDefault`를 시도하되 브라우저가 가로채면 동작 못함. 드롭다운 항목 클릭이 기본 경로. QA는 Playwright(브라우저 단축키 미개입)로 검증하고 실제 브라우저 한계는 Known Issue로 보고 |
| R5 | 모바일 Safari의 IndexedDB 저장소 정리(7일 미사용 정책 등)로 데이터 소실 가능 | 중간 | `navigator.storage.persist()` 요청(조용히 시도, UI 없음) + 5-3 백업 안내(기존 Product 문구 범위) |
| R6 | Dashboard 1-1 Unit 중 일부 위젯이 아직 없는 시점의 임시 처리 | 낮음 | DEV-1-1에서 미구현 위젯은 WidgetPlaceholder(개발 전용, 사용자용 문구 없음)로 대체하고 DEV-1-1-W에서 제거 |
| R7 | 영수증 Blob 용량(큰 이미지) | 낮음 | IndexedDB 한도 내. 용량 경고 UI는 Product에 없으므로 만들지 않음 |
| R8 | 한글 IME 조합 중 Enter(검색·메모 한 줄 입력)가 의도치 않게 제출됨 | 중간 | `isComposing` 확인(Component Test) |

### 15.2 CEO FYI (Gate 아님 — 진행 보고에 한 줄로 전달 권장)
1. **데이터는 사용자의 브라우저 안에만 저장**됩니다(PC와 폰은 서로 다른 데이터). 기기 간 이동과 백업은 설정 › 데이터 관리의 JSON 내보내기/가져오기뿐입니다. Product 문서(Settings v1 DM4)가 이미 "서버 Sync·Cloud 백업 없음"으로 확정해 이 구조가 됐습니다. 나중에 서버/계정이 필요해지면 그때 Level 3 결정입니다.
2. 개발 PC Node가 v20.18.1이라 최신 도구 일부를 한 단계 낮춘 버전으로 고정했습니다(TD-D03). 기능 영향 없음.
3. Product 문서에 값이 없는 세부(알림 임계값, 검색 기간 옵션 등)는 §2 표(TD-A01~25)의 기본값으로 구현합니다. 바꾸고 싶으면 해당 ID만 알려주면 됩니다.

---

## 16. Build / Run / 검증 (Scaffold = DEV-G-01이 만들고 Environment를 확정)

| 항목 | 확인된 사실 (2026-10-16) | 계획 (DEV-G-01이 확정) |
|---|---|---|
| Runtime | Node v20.18.1 · npm 10.8.2 | 변경 없음 |
| Package Manager | npm (pnpm 미설치) | `package-lock.json` |
| Install | - | `npm install` |
| Dev | - | `npm run dev` (Vite, 포트 5173, `--strictPort`) → `http://localhost:5173` |
| Typecheck | - | `npm run typecheck` (`tsc -b --noEmit`) |
| Lint | - | `npm run lint` (ESLint 9 + typescript-eslint + react-hooks + jsx-a11y; `dangerouslySetInnerHTML` 금지) |
| Unit/Component Test | - | `npm run test` (Vitest run) |
| E2E | - | `npm run test:e2e` (Playwright; 최초 `npx playwright install chromium`) |
| Build | - | `npm run build` (`tsc -b && vite build`) → `dist/` |
| Preview | - | `npm run preview` |
| Full Check | - | `npm run check` (typecheck → lint → test → build) |
| Default Branch | `main` (원격 없음 · `origin/HEAD` 없음) | - |

Feature QA와 Final Regression은 `npm run dev`(또는 `build && preview`)로 띄운 앱에서 Playwright(MCP)로 수행하며, Test Hook(§TD-D10)으로 시계·Seed·장애를 통제한다.

---

## 17. Work Unit 개요 (상세 = `docs/development-checklist.md`)

Dependency 순서대로 22개. DEV ID = Screen ID 기반, 전역은 `DEV-G-nn`.

| 순서 | DEV ID | Scope | Screen IDs |
|---|---|---|---|
| 1 | DEV-G-01 | Scaffold · Token · App Shell · Overlay/Toast/Undo · DB Schema · Test Hook | Global Nav (IA5 §8) · 1-3-3 Token |
| 2 | DEV-2-1 | Calendar 월 뷰 · 일 뷰 · Picker · 반복 전개 | 2-1 · 2-2 |
| 3 | DEV-2-3 | 일정 추가/수정 · 반복 설정 · 상세 · 삭제 | 2-3 · 2-3-1 · 2-4 · 2-4-1 |
| 4 | DEV-4-1 | 가계부 거래 목록 · KPI · 요약 · 필터 · 상세 · 영수증 보기 · 삭제 Undo | 4-1 · 4-1-1 · 4-1-2 |
| 5 | DEV-4-3 | 거래 입력/수정 Form · 영수증 첨부 · Unsaved | 4-3 |
| 6 | DEV-4-1-3 | 카테고리 관리 | 4-1-3 |
| 7 | DEV-4-2 | 예산 현황 · 예산 설정 | 4-2 · 4-2-1 |
| 8 | DEV-4-5 | 예정·반복 결제 · 설정 Sheet · 지출로 기록 | 4-5 · 4-5-1 |
| 9 | DEV-4-4 | 리포트 | 4-4 |
| 10 | DEV-6-1 | 메모·할 일 목록 · 시트 CRUD | 6-1 · 6-2 |
| 11 | DEV-6-2 | 메모 ↔ 일정/거래 연결 · 연결 선택 · 역방향 | 6-2 · 6-2-1 (+2-4/4-1-1 연결 줄) |
| 12 | DEV-3-1 | 메일 받은편지함 · 상세 · Provider 경계 | 3-1 · 3-2 |
| 13 | DEV-5-1 | 설정 › 연동 · 해제 확인 · Sidebar 연동 박스 | 5-1 · 5-1-1 |
| 14 | DEV-5-2 | 설정 › 일반 | 5-2 |
| 15 | DEV-G-02 | 빠른 등록 | 1-1-2 |
| 16 | DEV-G-03 | 알림 패널 | 1-1-3 |
| 17 | DEV-G-04 | 통합 검색 | 1-1-4 |
| 18 | DEV-1-1 | 대시보드 홈: KPI · Grid 렌더 · 일정/메일 위젯 | 1-1 |
| 19 | DEV-1-1-W | 가계부·메모 위젯 | 1-1 |
| 20 | DEV-1-2 | 편집 모드: 드래그 · 리사이즈 · 메뉴 · 초기화 · 저장 · 모바일 | 1-2-1~1-2-5 · 1-3-3 |
| 21 | DEV-1-3 | 위젯 추가 Drawer · Size Preview · Drag/Click Add | 1-3-1 · 1-3-2 |
| 22 | DEV-5-3 | 데이터 관리: 내보내기 · 가져오기 | 5-3 |

**v1 제외(Work Unit 없음)**: Google Calendar · 2-1-1 Calendar Filter(Reserved) · Calendar Category · 예정 결제↔Calendar 표시 · Dashboard 1-1-1(Hold) · Gmail API/OAuth/Sync · Phase 2 Backlog 전부 · 주간 뷰/일정 검색·공유 · 메일 답장·삭제·검색 등(MAIL1 범위 밖) · 카테고리별 예산 · 자동 은행 연동 · OCR · 태그·우선순위·알림(메모) 등(MEMO1 범위 밖).

---

## 18. Source of Truth 충돌 점검 (Stage 6 입력 검토)
CURRENT끼리 충돌이 필요한 판단은 발견하지 못했다. 아래는 "표현 차이"로 Authority Order(Module Wireframe → IA)로 해결한 항목(Level 2, Product 변경 없음):
- KPI 안 읽은 메일 미연동 클릭: DASH3/POL2("연동 필요 표시 후 설정 › 연동") vs IA5 §6("3-1 · 미연동 시 연동 필요 State") → 소유 Wireframe(DASH3)을 따라 5-1로 이동하고, 3-1은 직접 진입 시 미연동 State를 보여 준다(TD-A19). 두 문서 모두 만족.
- Finance 화면 ID `FIN-4-x` ↔ IA `4-x` = 동일 화면(IA5 = Canonical).
- Dashboard 사이드바 "연동 예정" 표기 vs Settings "Phase 2 예정": 서로 다른 Context(연동 박스 vs 5-1 Card)이며 TD-A23으로 둘 다 유지.
- IA5 1-1 "로그인 직후" 표현: Login 화면/Screen ID가 어디에도 없음 → TD-D12.
