# Development Checklist
<!--
[Ownership] 구조(행 추가, DEV ID, Required, Scope, 정의 섹션): dev-lead
            실행 칸(Status, Branch, Retry, Validation, QA, Commit, Blocker): 해당 Unit의 fullstack-dev
[DEV Status] TODO → IN_PROGRESS → SELF_TEST → QA → DONE
             QA FAIL 시: QA → FIXING → RETEST → (PASS) DONE | (FAIL) FIXING
             막힘: BLOCKED (dev-lead 판단 필요)
[QA 연동]    DEV QA ↔ QA Case TESTING / DEV FIXING ↔ QA Case FIX_REQUESTED / DEV RETEST ↔ QA Case RETEST
             DEV DONE ⇔ 해당 DEV의 Required QA Case 전부 DONE + default branch Merge 완료
[DONE Gate]  구현 + Acceptance Criteria 충족 + Self Test PASS + Validation PASS + Feature QA PASS + Merge + Blocker 없음 (Evidence 필수)
[Retry]      Self Test Retry = Self Test 실패 횟수(최대 5). QA Retry = QA FAIL 후 수정 시도 횟수(FIXING 진입 시 +1, 최대 3).
             즉시 기록하며 세션이 바뀌어도 초기화하지 않는다.
             초과 → BLOCKED → dev-lead. 초기화는 dev-lead만, 새 원인일 때 근거를 Blocker/Evidence에 기록하고 한다.
[Required]   기본 Yes. 정말 선택 범위일 때만 dev-lead가 No(근거 기록). Completion Gate는 Required=Yes만 본다.
[ID]         기존 Screen/Feature ID 사용: 4-5-1 → DEV-4-5-1 → QA-4-5-1-01 → BUG-4-5-1-01. 없을 때만 DEV-01. 세션마다 바꾸지 않는다.
             이 프로젝트: Screen ID가 있으면 DEV-{Screen ID} (예: DEV-2-3). Screen에 귀속되지 않는 전역 Unit만 DEV-G-nn.
-->

- 작성: 2026-10-16 (dev-lead, Stage 6) · 기술 기준 = `docs/tech-design.md` (이하 TD-Dnn = Technical Decision, TD-Ann = Assumption/Spec Gap)
- Validation Command 표기: 아래 `npm run …`은 **DEV-G-01(scaffold)이 만들기 전에는 존재하지 않는다.** DEV-G-01 이후 Unit의 Dependencies에 `DEV-G-01`이 항상 포함되며, 그 시점부터 유효하다. DEV-G-01의 Validation은 scaffold 후 확정된 실제 Command로 Evidence를 남긴다.
- **Source 약칭**: `DASH3`=Dashboard v3 · `POL2`=Dashboard Policy v2 · `CAL2`=Calendar v2 · `FIN3`=Finance v3 · `MEMO1`=Memo v1 · `MAIL1`=Mail v1 · `SET1`=Settings v1 · `IA5`=IA v5 · `DL`=Decision Log v5(HISTORY, 근거 검색용).
- **AC 표기**: `ACnn [Tag]` — Tag = Happy · Empty · Loading · Error · Resp(Responsive) · Nav · Persist · Boundary · Interaction · A11y · Scope(제외 확인). 각 AC는 Given/When/Then 으로 PASS/FAIL 판정 가능하다. `(Src: …)`는 근거 Screen/Policy/Decision ID. `TD-Ann`이 근거인 항목은 Product 미정 세부를 TD 기본값으로 구현한 것이다.
- **QA 환경 공통**: 각 Unit의 QA는 Test Hook(`window.__myerp`: `setNow` · `seed` · `reset` · `fault` · `mail`)으로 시계·Seed·장애를 통제한다(TD-D10). Viewport 기준 — Desktop 1280×800 / Tablet 900×1000 / Mobile 390×844(필요 시 480 이하 360×740).

| DEV ID | Required | Scope | Status | Branch | Self Test Retry | QA Retry | Validation | QA | Commit | Blocker |
|---|---|---|---|---|---|---|---|---|---|---|
| DEV-G-01 | Yes | Scaffold · Token · App Shell · Overlay/Toast/Undo · DB Schema · Test Hook | DONE | feature/DEV-G-01-scaffold (merged, deleted) | 0/5 | 0/3 | PASS (check · e2e 30/30 · dist grep 0) | PASS 12/12 | bfe5ee4 (impl 3bebc25) | - |
| DEV-2-1 | Yes | Calendar 월 뷰 · 일 뷰 · Picker · 반복 전개 | DONE | feature/DEV-2-1-calendar (merged, deleted) | 3/5 | 0/3 | PASS (check · e2e @2-1 43 pass/2 skip · @G-01 30/30) | PASS 12/12 | 2c1bef0 (impl 50d8757) | - |
| DEV-2-3 | Yes | 일정 추가/수정 · 반복 설정 · 상세 · 삭제(범위·Undo) | DONE | feature/DEV-2-3-event-form (merged, deleted) | 0/5 (reset 1회, 이전 5/5) | 0/3 | PASS (check · vitest 44/44 · e2e 전체 131 pass/5 skip · @2-3 + @2-1 43/2skip) | PASS 14/14 | f82bc68 (impl 04614e1) | - |
| DEV-4-1 | Yes | 거래 목록 · KPI · 카테고리 요약 · 필터 · 상세 Drawer/Sheet · 영수증 미리보기 · 삭제/Undo | DONE | feature/DEV-4-1-finance-list (merged, deleted) | 1/5 | 1/3 | PASS (check · vitest 70/70 · @4-1 90 pass) | PASS 15/15 (BUG-4-1-01..03 RESOLVED) | 0eecb7e (impl 0583533, fix 8768d1e) | - |
| DEV-4-3 | Yes | 거래 입력/수정 Form · 영수증 첨부 · Unsaved · Prefill 계약 | DONE | feature/DEV-4-3-txn-form (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 87/87 · e2e 전체 274 pass/8 skip · @4-3 17×3) | PASS 11/11 | a9b1e83 (impl c7a6312) | - |
| DEV-4-1-3 | Yes | 카테고리 관리 | DONE | feature/DEV-4-1-3-category-manager (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 91/91 · e2e @4-1-3 17 pass/1 skip · @4-1+@4-3 회귀 pass) | PASS 9/9 (BUG-4-1-3-01 RESOLVED) | 00e1264 (impl 1b9ed90, fix 1910fff) | - |
| DEV-4-2 | Yes | 예산 현황 · 예산 설정 Sheet | DONE | feature/DEV-4-2-budget (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 96/96 · e2e @4-2 · @G-01 · @4-1+@4-3 회귀 pass) | PASS 7/7 (BUG-REG-01 RESOLVED) | 23de861 (impl c08bb4c, fix 02d9eea) | - |
| DEV-4-5 | Yes | 예정·반복 결제 · 설정 Sheet · 지출로 기록 | DONE | feature/DEV-4-5-recurring (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 111/111 · e2e @4-5 34 pass/2 skip · @G-01+@4-1+@4-3+@4-2+@4-1-3 회귀 pass) | PASS 9/9 | d6496b9 (impl 99a8a8f) | - |
| DEV-4-4 | Yes | 리포트(월별 추이 · 카테고리별) | DONE | feature/DEV-4-4-reports (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 116/116 · e2e @4-4 24 pass) | PASS 9/9 (BUG-4-4-01..03 RESOLVED) | 8de511f (impl b9623ff, fix 0aac9d4) | - |
| DEV-6-1 | Yes | 메모·할 일 목록 · 시트(New/Detail/Edit/삭제) | DONE | feature/DEV-6-1-memo (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 127/127 · e2e @6-1 65 pass/1 skip · @G-01 nav pass) | PASS 14/14 (BUG-6-1-01..03 RESOLVED) | f509dff (impl 6ddd2d4, fix 311e26e) | - |
| DEV-6-2 | Yes | 메모 ↔ 일정/거래 연결 · 연결 선택 · 역방향 표시 | DONE | feature/DEV-6-2-memo-links (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 133/133 · e2e @6-2 42 pass · 회귀 240 pass) | PASS 9/9 (BUG-6-2-01 RESOLVED) | dfc530b (impl 3377ead, fix a1ca1b7) | - |
| DEV-3-1 | Yes | 메일 받은편지함 · 상세 · MailProvider 경계 | DONE | feature/DEV-3-1-mail (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 146/146 · e2e @3-1 28 pass/2 skip · @G-01 30 pass · dist grep 0) | PASS 12/12 | 70d2e52 (impl c1b5cf9) | - |
| DEV-5-1 | Yes | 설정 › 연동 · 해제 확인 · Sidebar 연동 박스 | DONE | feature/DEV-5-1-integrations (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 148/148 · e2e @5-1 20 pass/4 skip · @G-01 30/30) | PASS 6/6 (BUG-5-1-01 RESOLVED) | 890a8d5 (impl 876779e, fix d28f14d) | - |
| DEV-5-2 | Yes | 설정 › 일반(주 시작일) | DONE | feature/DEV-5-2-general (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 148/148 · e2e @5-2 13 pass/2 skip) | PASS 5/5 | eb7bbf4 (impl 4e6877d) | - |
| DEV-G-02 | Yes | 빠른 등록(Dropdown/Sheet · 단축키 · 최근 입력) | DONE | feature/DEV-G-02-quickadd (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 151/151 · @G-02 40 pass/5 skip) | PASS 7/7 | d1db2a5 (impl c153f9a) | - |
| DEV-G-03 | Yes | 알림 패널 | DONE | feature/DEV-G-03-notifications (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 165/165 · @G-03 54 pass(2회) · @G-01 30/30 · @G-02+@5-1+@4-5+@2-3 회귀 pass; Fix 871be33: check PASS · @G-03+@G-01+@G-02 97 pass/5 skip · @4-1+@4-3+@6-1 222 pass(1 flaky, 단독 재실행 pass)) | PASS 8/8 (BUG-G-03-01~03·BUG-REG-02 RESOLVED) | 010824f (impl 0a1096d, fix 871be33) | - |
| DEV-G-04 | Yes | 통합 검색 | DONE | feature/DEV-G-04-search (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 174/174 · @G-04 27 pass(x3 반복 81 pass) · @G-01+@G-02+@G-03 97 pass/5 skip) | PASS 8/8 | 3806506 (impl c45076f) | - |
| DEV-1-1 | Yes | 대시보드 홈: KPI 4 · Grid 렌더 · 일정/메일 위젯 | DONE | feature/DEV-1-1-dashboard-home (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 197/197 · e2e @1-1 + @G-02/03/04 143 pass/16 skip · g01 보정) | PASS 15/15 (QA-1-1-15 = 4-2 AC06 재확인 추가) | f13532a (impl fffdee4, fix 2b7f127) | - |
| DEV-1-1-W | Yes | 대시보드 가계부·메모 위젯 4종 | DONE | feature/DEV-1-1-W-finance-memo-widgets (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 201/201 · e2e @1-1-W + @1-1 + @G-01 107 pass/25 skip) | PASS 8/8 | 0c8f5ee (impl 3c64a13) | - |
| DEV-1-2 | Yes | 대시보드 편집 모드(드래그·리사이즈·메뉴·초기화·저장·모바일) | DONE | feature/DEV-1-2-edit-mode (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 229/229 · e2e @1-2 21 pass/15 skip · 회귀 dash11/11w/g01 107 pass) | PASS 13/13 (BUG-1-2-01 RESOLVED) | 30abeb0 | - |
| DEV-1-3 | Yes | 위젯 추가 Drawer · Size Preview · Drag/Click Add | DONE | feature/DEV-1-3-widget-drawer (merged, deleted) | 0/5 | 1/3 | PASS (check · vitest 237/237 · e2e @1-3 23 pass/13 skip · 회귀 dash11/11w/12/g01 pass) | PASS 9/9 (BUG-1-3-01 RESOLVED) | dce79ae (impl 4a13d2a, fix 8c1862b) | - |
| DEV-5-3 | Yes | 설정 › 데이터 관리(JSON 내보내기·가져오기) | DONE | feature/DEV-5-3-data-backup (merged, deleted) | 0/5 | 0/3 | PASS (check · vitest 245/245 · e2e @5-3 25 pass/2 skip · g01/set51/set52 pass) | PASS 10/10 | ee51cbc (impl 7478f8e) | - |
| DEV-G-05 | Yes | Visual Re-skin (DB42): Design_1.md Token · Typography · 전 화면 색/Radius/Shadow 치환 (기능·Layout·Density 불변) | DONE | feature/DEV-G-05-reskin (merged d322ee9) + fix/BUG-G-05-visual-polish (PR #4, merged c8d47b2) | 0/5 | 1/3 | PASS (check · vitest 246/246 · e2e 867: 782 pass/84 skip/1 flaky cal23 단독 PASS · axe 0) | PASS 8/8 (BUG-G-05-01/02 RESOLVED) | c8d47b2 (impl 8775b94 · fix f024fd2) | - |

## 실행 순서 · 의존성 (요약)

`DEV-G-01` → `DEV-2-1` → `DEV-2-3` → `DEV-4-1` → `DEV-4-3` → (`DEV-4-1-3` · `DEV-4-2` · `DEV-4-5` · `DEV-4-4`) → `DEV-6-1` → `DEV-6-2` → `DEV-3-1` → `DEV-5-1` → `DEV-5-2` → `DEV-G-02` → `DEV-G-03` → `DEV-G-04` → `DEV-1-1` → `DEV-1-1-W` → `DEV-1-2` → `DEV-1-3` → `DEV-5-3` → Stage 8 PASS(2026-10-20) → **`DEV-G-05` Visual Re-skin(DB42, 2026-10-26)** → Stage 8 Final Regression 재실행.

Human Checkpoint(Preview 보고, 승인 Gate 아님): DEV-2-3(첫 대표 Vertical Slice) · DEV-4-3(가계부 입력~조회 Module 경계) · DEV-1-2(Dashboard 편집 Module 경계).

---

## Work Unit 정의

### DEV-G-01 — Scaffold · Design Token · App Shell · 공통 Primitive · DB Schema · Test Hook
- Scope: Vite+React+TS 프로젝트 생성, 도구(Lint/Typecheck/Vitest/Playwright) 구성, Visual Token과 폰트(Self-host), AppShell(Sidebar/Rail/BottomNav/Topbar/MoreSheet/연동 박스 정적 표시), Route 표 전체(미구현 Page는 RoutePlaceholder), Overlay 프레임워크(Modal · Drawer(Non-modal) · Sheet · Popover · Dropdown · ConfirmDialog · Stack/ReturnContext), 단일 Slot Toast + UndoManager, Skeleton/EmptyState/InlineError/DensityRow, Dexie Schema v1(전 Table) + Repository 기반(장애 주입 훅) + localStore, Clock, `useBreakpoint`, Test Hook, ErrorBoundary/NotFound. 기능 화면 구현은 하지 않는다.
- Related Screen IDs: Global Navigation(IA5 §8) · 1-3-3(Density/Footprint Token) · Route 전체(placeholder)
- Source: IA5 §2 Top-level Navigation · §3 Sitemap · §8 Global Navigation · §9 Context 유지 · §5 "Modal 중첩 예외"; FIN3 4-1-1 ①⑩(Drawer Non-modal) · FIN-4-1-3 "Layer" · Responsive Rule; POL2 C §4 Content Density; CAL2 D7; SET1 5-2 G2(기본 월요일); tech-design §3~§7, §12~§14, §16.
- Dependencies: none
- Files/Modules: `package.json` `vite.config.ts` `tsconfig*.json` `eslint.config.js` `vitest.config.ts` `playwright.config.ts` `index.html` `src/main.tsx` `src/app/**` `src/ui/**` `src/platform/**` `src/domain/dates.ts` `src/integrations/mail/MailProvider.ts`(타입만) `tests/**` `.gitignore`
- Acceptance Criteria:
  - [ ] AC01 [Nav] Given Desktop(≥1024)에서 `/` 접속 When 화면을 본다 Then Sidebar에 위에서부터 대시보드 · 캘린더 · 메일 · 가계부 · 메모·할 일 · (구분선) · 설정 순서로 6개 모듈만 보이고, 하단에 연동 상태 박스가 있다. 현재 Route의 항목이 Active로 표시된다. (Src: IA5 §2 · §8 Desktop · §3 Sitemap 순서 주석)
  - [ ] AC02 [Nav] Given Sidebar When 각 항목을 클릭한다 Then `/` · `/calendar` · `/mail` · `/finance` · `/memo` · `/settings`(→ `/settings/integrations`)로 이동하고 URL이 바뀐다. (Src: IA5 §2 · §8; TD §4)
  - [ ] AC03 [Nav] Given `/finance*` Route When 화면을 본다 Then 상단 탭 거래 · 예산 현황 · 예정 결제 · 리포트가 보이고 각각 `/finance` · `/finance/budget` · `/finance/recurring` · `/finance/reports`로 이동한다. 리포트는 Sidebar에 없다. (Src: IA5 §8 · §10 B)
  - [ ] AC04 [Nav] Given `/settings*` Route When 화면을 본다 Then 탭 연동 · 일반 · 데이터 관리가 보이고(Desktop 좌측 / Mobile 상단 전체 폭), `/settings`는 연동 탭으로 Redirect 된다. (Src: IA5 §8 · SET1 S2 · M1)
  - [ ] AC05 [Resp] Given Viewport ≤767 When 로드한다 Then Sidebar 대신 Bottom Nav 5개(대시보드 · 캘린더 · ＋ · 가계부 · 더보기)가 보이고, ≥768에서는 Bottom Nav가 숨겨진다. (Src: IA5 §8 Mobile)
  - [ ] AC06 [Nav] Given Mobile 더보기 탭 When 누른다 Then Sheet가 열리고 메모·할 일 / 메일 / 설정 / 연동 상태 항목이 있으며, 항목 선택 시 해당 Route로 이동하고 Sheet가 닫힌다. (Src: IA5 §8 Mobile 더보기)
  - [ ] AC07 [Resp] Given Viewport 768–1023 When 로드한다 Then Sidebar가 아이콘 Rail로 접히고(각 항목에 접근 가능한 이름 존재), ≥1024에서는 전체 Sidebar로 돌아온다. (Src: TD-A03 · FIN3 Tablet)
  - [ ] AC08 [Nav] Given 임의 Page When 본다 Then 상단바(≥768)에 통합 검색 입력 · 🔔 · [+ 빠른 등록] 자리가 있고, ≤767에서는 검색/알림 아이콘이 Page 헤더에, ＋는 Bottom Nav 중앙에 있다(동작 연결은 DEV-G-02~04). (Src: IA5 §8 상단바 · Mobile "검색·알림은 각 Page 헤더 아이콘으로")
  - [ ] AC09 [Nav] Given 존재하지 않는 URL When 접속한다 Then NotFound가 표시되고 대시보드로 가는 링크가 있다(앱이 흰 화면/예외로 죽지 않음). (Src: TD §13.1)
  - [ ] AC10 [Nav] Given TD §4의 모든 Page Route When 각각 접속한다 Then 해당 Page(구현 전 Unit은 RoutePlaceholder)가 렌더되고 Console Error가 없다. 2-1-1 Route/버튼은 존재하지 않는다. (Src: IA5 §5 · CAL2 D14–D16 · TD §4)
  - [ ] AC11 [Interaction] Given Modal(≥768) 열림 When ESC / Backdrop 클릭 / ✕ Then 닫히고 Focus가 호출 요소로 돌아간다. 열려 있는 동안 Tab 이동은 Modal 안에 갇힌다. (Src: IA5 §9 · FIN3 FIN-4-1-3 M1 Close · TD §13.2)
  - [ ] AC12 [Interaction] Given Drawer(≥768) 열림 When 뒤 Page의 목록/버튼을 조작한다 Then Backdrop이 없고 뒤 Page 조작이 가능하다(Non-modal). 폭은 352px(Tablet은 `min(352px, 80vw)`). ESC/✕로 닫힌다. (Src: FIN3 4-1-1 ⑩ Layer)
  - [ ] AC13 [Interaction] Given Sheet(≤767) 열림 When Backdrop 탭 / ✕ / ESC Then 닫힌다. Sheet 위에 ConfirmDialog를 띄우면 아래 Sheet는 Dimmed/비활성이고 Focus는 Dialog에 고정, 확인/취소 후 Sheet Context가 유지된다. (Src: IA5 §5 Modal 중첩 예외 · FIN3 4-5-1)
  - [ ] AC14 [Interaction] Given Toast 표시 중 When 새 Toast가 발생한다 Then 기존 Toast가 즉시 종료되고 새 Toast 하나만 남는다. Undo Toast는 [되돌리기]를 제공하고 5초 뒤 자동으로 사라지며 5초 후에는 되돌릴 수 없다. (Src: FIN3 D11 연속 삭제 · CAL2 D7)
  - [ ] AC15 [Happy] Given Token When `DensityRow`를 렌더한다 Then 높이는 최소 26px, 상하 패딩 3px이고 컨테이너 높이가 달라져도 Row 높이/간격이 변하지 않는다(`space-between`/`flex-grow` 분배 없음). (Src: POL2 C §4 Density Token)
  - [ ] AC16 [Happy] Given 폰트 When 앱을 로드한다 Then Pretendard Variable · Noto Serif KR(300) · Space Mono가 Self-host로 로드되고 외부 Font CDN으로의 네트워크 요청이 0건이다. (Src: TD-D19 · TD §14.2)
  - [ ] AC17 [Persist] Given Dexie Schema v1 When Test Hook으로 각 Table에 한 건씩 쓰고 새로고침한다 Then 데이터가 유지되고 Table 목록이 TD §7.1과 일치한다(events · memos · transactions · categories · budgets · recurringRules · receipts). (Src: TD §7.1)
  - [ ] AC18 [Boundary] Given 운영 빌드(`npm run build`) When `dist/`를 검색한다 Then `__myerp`(Test Hook) · MockProvider · Mock 샘플 데이터 문자열이 포함되지 않는다. Dev 모드에서는 `window.__myerp`가 존재한다. (Src: TD-D10 · TD-D09)
  - [ ] AC19 [Happy] Given `__myerp.setNow('2026-09-01T09:00')` When `now()`를 호출하는 코드(예: 오늘 판정)를 실행한다 Then 설정한 시각이 반환되고 `reset()` 후 실제 시각으로 돌아온다. (Src: TD-D10 · TD-D14)
  - [ ] AC20 [Error] Given `__myerp.fault.set({target:'transactions.write', mode:'fail'})` When Repository 쓰기를 호출한다 Then 쓰기가 거부되고 DB는 변하지 않는다. `mode:'delay'`면 지정 ms 후 완료된다(Loading 재현용). (Src: TD-D10)
  - [ ] AC21 [Happy] Given 기본 설정 When Settings Store를 읽는다 Then `weekStart`는 `'mon'`(월요일)이고, 변경 값은 localStorage에 저장되며 다른 탭에서도 반영된다. (Src: SET1 5-2 G2 기본값 · TD §7.2)
  - [ ] AC22 [Happy] Given Skeleton/EmptyState/InlineError Primitive When 렌더한다 Then 각각 `aria-busy` / 안내 문구+CTA 슬롯 / `role="alert"` 문구+[다시 시도] 슬롯을 제공한다. (Src: IA5 §1 State 원칙)
  - [ ] AC23 [A11y] Given Shell When axe를 실행한다 Then `header` · `nav` · `main` Landmark가 있고 Serious/Critical 위반이 0건이다(3 Viewport). (Src: TD §13.2)
  - [ ] AC24 [Boundary] Given 새 clone When `npm install`을 실행한다 Then Engine 경고 없이 설치되고 `npm run check`(typecheck → lint → test → build)가 PASS한다. (Src: TD-D03)
  - [ ] AC25 [Nav] Given Sidebar 연동 박스 When 클릭한다 Then `/settings/integrations`로 이동한다. 기본(Gmail 미연동) 표시는 "연동 예정 · Gmail · Google 캘린더". (Src: DASH3 사이드바 · IA5 §6 · TD-A23)
- Self Test: `npm run typecheck && npm run lint && npm run test && npm run build`; `npm run test:e2e -- --grep "G-01"`(3 Viewport smoke: 네비게이션 · Overlay 3종 · Toast · NotFound).
- Validation Commands: scaffold 후 확정 — `npm run check` · `npm run test:e2e -- --grep "@G-01"` · `npm run build` + `grep -r "__myerp" dist` (0건 확인)
- QA Handoff 조건: AC01–AC25 구현 · 위 Command PASS(Evidence) · Dev Server URL을 `docs/project-state.md` Environment에 기록 · `npx playwright install chromium` 완료 · 변경 파일과 실행 Command를 Handoff에 기재.
- Parallel Safe: No (모든 Unit의 기반)
- Human Checkpoint: No
- Technical Risk: 중간 — Overlay Stack/ReturnContext와 Non-modal Drawer의 Focus 규칙이 이후 모든 Unit의 기반. 도구 버전 호환(Node 20.18.1, TD-D03). Schema를 한 번에 확정해야 후속 Unit 충돌이 없다(Schema 변경 필요 시 dev-lead에 BLOCKED).
- Evidence: (Command → Result → Reference)
  - `npm install`(신규 clone) → EBADENGINE 0건 · `npm run check` PASS (typecheck · lint · vitest 19/19 · build) → 3bebc25
  - `npx playwright test --grep "@G-01"` → 30 passed (3 Viewport × 10: Nav · Rail/BottomNav · 더보기 · Overlay 3종+Confirm 중첩 · Toast 5s · Font/Token/외부요청 0 · Dexie 재로드 · setNow/fault · weekStart 탭 동기 · axe Serious/Critical 0) → tests/e2e/g01.spec.ts
  - `grep -r "__myerp\|MockProvider\|googleapis\|oauth\|installTestHooks" dist` → 0건 (AC18)
  - Decision(L1): Node 20.18.1 engine-clean 위해 jsdom 26 · typescript-eslint 8.55.0로 고정 / Reason: jsdom 27 · tseslint 8.7x가 Node ≥20.19 요구 / Affected: package.json · package-lock.json
  - Decision(L1): QA용 Test Hook에 overlay/toast/settings/writeTx/nowStr/dump 추가(DEV 전용) / Reason: 기능 화면 없는 Unit에서 Primitive 재현 / Affected: src/platform/testHooks.ts
  - Decision(L1): Tablet Rail에서 연동 박스 미표시(AC25는 Desktop 기준) / Reason: AC01 Sidebar 하단 박스 = ≥1024, TD-A03 Rail은 아이콘만
  - Known: `npm audit` dev 전용 vitest 3.x(tinypool) 취약 알림 3건 → Node 20.18.1에서 vitest 4 불가(TD-D03), 운영 번들 무관
  - Environment: Install `npm install` · Dev `npm run dev` (http://localhost:5173, strictPort) · Test `npm run test` · E2E `npm run test:e2e`(최초 `npx playwright install chromium`) · Typecheck `npm run typecheck` · Lint `npm run lint` · Build `npm run build` · Preview `npm run preview` (4173) · Check `npm run check` · Required Local Service 없음

### DEV-2-1 — Calendar 월 뷰 · 일 뷰
- Scope: `/calendar`(월 뷰) · `/calendar/day/:date`(일 뷰) 읽기 전용 화면과 Navigation, Year/Month Picker, Date Picker, 반복 일정 전개 엔진(`recurrence.ts`), Empty/Loading State, Mobile(Dot) 변형, 주 시작일 반영. 일정 생성/수정/삭제 UI는 DEV-2-3(이 Unit의 QA는 Seed로 데이터를 넣는다).
- Related Screen IDs: 2-1 · 2-2 (2-1-1 = 제외)
- Source: CAL2 0·2-1·2-2·State·M·Navigation Flow·D1 D3 D8 D9 D10 D11 D12 D13 D14 D17; IA5 §5 2-1/2-2; SET1 5-2 G1; TD §8.
- Dependencies: DEV-G-01
- Files/Modules: `src/modules/calendar/**` · `src/domain/recurrence.ts` · `src/platform/storage/repositories/events.ts` · `src/ui/DatePicker` 사용
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 오늘=2026-09-16 When `/calendar`를 연다 Then "2026년 9월 ▾" Date Selector · ‹ · › · [오늘] · [+ 일정] 헤더와 7열 월 Grid가 보이고, [필터] 버튼과 View Toggle은 없다. (Src: CAL2 2-1 · D14 · IA5 2-1-1 Reserved)
  - [ ] AC02 [Happy] Given 주 시작일 설정이 월요일(기본) When 요일 헤더를 본다 Then 월 화 수 목 금 토 일 순서이고 토/일만 색으로 구분된다. 설정이 일요일이면 일요일부터 시작한다. (Src: CAL2 요일 헤더 · SET1 G1)
  - [ ] AC03 [Happy] Given 오늘이 포함된 달 When 본다 Then 오늘 Cell은 2px 실선 + 포인트 배경으로 구분되고, 다른 달로 이동해도 오늘 Cell 규칙은 동일하게 적용된다(그 달에 오늘이 없으면 표시 없음). (Src: CAL2 오늘 Cell)
  - [ ] AC04 [Nav] Given 월 뷰 When ‹ 또는 › 를 누른다 Then 인접 월 Grid로만 교체되고 Route는 `/calendar`를 유지하며 `month` Query가 갱신된다. (Src: CAL2 ‹ 이전 월)
  - [ ] AC05 [Interaction] Given Date Selector When 클릭한다 Then Selector 바로 아래 Popover(Year/Month Picker)가 열리고 Selector는 Active(▴)이다. 연도 ‹ ›는 Picker 안 연도만 바꾸고 월 뷰는 바뀌지 않는다. 1–12월 중 하나를 고르면 Picker가 닫히고 그 연/월 뷰로 바뀐다. ESC·바깥 클릭으로 닫힌다. 오늘이 속한 월에는 점 표식이 있다. (Src: CAL2 2-1 StatePicker · D11 · D13)
  - [ ] AC06 [Nav] Given 다른 달을 보는 중 When [오늘]을 누른다 Then 오늘이 속한 월로 이동하고 오늘 Cell이 Highlight 된다. (Src: CAL2 [오늘])
  - [ ] AC07 [Happy] Given 한 날짜에 일정 5건 When 월 뷰를 본다 Then Cell에는 시간+제목 한 줄 Preview가 최대 3건 표시되고 나머지는 "+ 2개 더"로 접힌다. 일정이 많아도 Cell/Grid 높이는 변하지 않는다. (Src: CAL2 2-1 설명 "최대 3건")
  - [ ] AC08 [Happy] Given 종일 일정과 시간 일정 When 월 뷰를 본다 Then 종일은 "종일 ·" 접두 + 검정 바, 시간 일정은 시간+제목 + 좌측 강조 바로 표기가 분리된다. 긴 제목은 한 줄 말줄임. (Src: CAL2 종일 일정 · 일정 Preview)
  - [ ] AC09 [Nav] Given Cell 본문 / "+ n개 더" When 클릭한다 Then `/calendar/day/YYYY-MM-DD`(해당 날짜 일 뷰)로 이동한다. Cell 우상단 ＋는 Hover(Desktop)에서만 나타나며 본문 클릭은 ＋ 동작을 일으키지 않는다. (＋의 Form 연결은 DEV-2-3) (Src: CAL2 D9 · Cell ＋)
  - [ ] AC10 [Interaction] Given 날짜를 선택해 Day View로 갔다 돌아옴 When 월 뷰로 복귀한다 Then 그 날짜 Cell이 점선 테두리+배경 선택 상태로 유지되고, 월을 이동하면 선택이 해제된다. 이전/다음 달 회색 날짜를 클릭하면 그 달로 이동한 뒤 그 날짜가 선택된다. (Src: CAL2 선택 날짜 Cell · 이전/다음 달 날짜)
  - [ ] AC11 [Happy] Given 월 뷰 하단 When 본다 Then "9월 일정 N건"(반복 회차 포함) 합계와 범례(시간 일정 · 종일)가 보인다. (Src: CAL2 2-1 하단)
  - [ ] AC12 [Empty] Given 등록된 일정이 0건 When 월 뷰를 본다 Then Grid/헤더는 그대로이고 "아직 등록된 일정이 없습니다" 안내와 [+ 첫 일정 추가] CTA가 겹쳐 표시된다. (CTA의 Form 동작은 DEV-2-3) (Src: CAL2 State ①)
  - [ ] AC13 [Loading] Given `fault.delay`로 일정 조회 지연 When 월 이동/Picker 선택 직후 Then 헤더·Grid·Navigation은 계속 조작 가능하고 일정 영역만 회색 Skeleton이 표시된다("불러오는 중…" 전체 교체 없음). (Src: CAL2 State ③)
  - [ ] AC14 [Happy] Given 반복 일정(매일 / 매주 월·목 / 매월 같은 날짜 / 매년, 종료일 지정·없음, 제외 날짜 포함) When 표시 범위를 계산한다 Then `expand()`가 규칙대로 회차를 생성하고 종료일 이후와 제외 날짜는 제외한다. 월 뷰/일 뷰/건수에 동일하게 반영된다. (Src: CAL2 2-3-1 · 2-4-1)
  - [ ] AC15 [Boundary] Given 매월 31일 반복 · 2월 윤년/평년 · 매년 2/29 · 연말→연초 이동 When 전개/이동한다 Then 지정일이 없는 달은 말일, 평년 2/29는 2/28로 표시되고 12월→1월 이동 시 연도가 바뀐다. (Src: TD-A09 · TD §8)
  - [ ] AC16 [Resp] Given Mobile(≤767) 월 뷰 When 본다 Then Cell에 제목 대신 Dot(최대 3), 종일은 ▪, 4건 이상은 개수 숫자가 표시되고, Date Selector는 "2026. 9 ▾" 형태이며 탭하면 Picker가 Sheet로 열려 월 선택 즉시 닫힌다. 터치 타깃은 44px 이상. (Src: CAL2 M · D10)
  - [ ] AC17 [Happy] Given `/calendar/day/2026-09-05` When 본다 Then 헤더 ‹ · [9월 5일 금요일 ▾] · › · [오늘] · [+ 일정]과 "‹ 월간 보기", "일정 N건", 종일 영역(시간축 위 고정), 시간 라벨(Space Mono, 좌측 정렬)이 있고 시간축은 06:00부터 보이며 00:00–06:00은 스크롤로 도달한다. (Src: CAL2 2-2 · D8)
  - [ ] AC18 [Nav] Given 일 뷰 When ‹ › 를 누른다 Then 전날/다음날 일 뷰로 바뀐다(Route `/calendar/day/:date`). Date Selector를 누르면 Date Picker Popover(월 달력, 현재 날짜 강조, [오늘로])가 열리고 날짜를 고르면 즉시 닫히며 그 날짜의 일 뷰가 된다. (Src: CAL2 2-2 State Picker · D12)
  - [ ] AC19 [Happy] Given 오늘 날짜의 일 뷰 When [오늘]을 누르거나 진입한다 Then 현재 시각에 빨간 라인이 표시되고 그 위치로 스크롤된다. 오늘이 아닌 날짜에는 라인이 없다. (Src: CAL2 현재 시각 라인)
  - [ ] AC20 [Happy] Given 같은 시간대에 겹치는 일정 When Desktop 일 뷰를 본다 Then 2열까지 나란히 표시되고 3건 이상이면 2열 + "+n"으로 접힌다. Mobile에서는 같은 시간 블록 안에 Stack 된다. (Src: CAL2 D3)
  - [ ] AC21 [Happy] Given 빈 시간대 When 본다 Then 점선 + "비어 있음 — 클릭해 추가"(Mobile "탭해 추가")가 있다(클릭 시 Form 연결은 DEV-2-3). (Src: CAL2 빈 시간대)
  - [ ] AC22 [Empty] Given 일정이 없는 날짜 When 일 뷰를 본다 Then 시간축은 유지되고 "이 날에는 예정된 일정이 없습니다 · + 일정 추가" 안내가 보인다. (Src: CAL2 State ②)
  - [ ] AC23 [Nav] Given 일 뷰 When "‹ 월간 보기"를 누른다 Then 월 뷰로 복귀하고 그 날짜가 선택 상태이다. (Src: CAL2 [‹ 월간 보기])
  - [ ] AC24 [Persist] Given `/calendar?month=2026-11` When 새로고침한다 Then 같은 월이 유지된다. 잘못된 `month`/`:date`(예: `2026-13`, `abc`)는 오늘 기준으로 Fallback 되고 오류 화면이 나오지 않는다. (Src: IA5 §9 · TD §4)
  - [ ] AC25 [A11y] Given 월 Grid When 키보드로 이동한다 Then 화살표로 날짜 Cell 이동, Enter로 일 뷰 진입이 가능하고 Cell은 날짜+일정 수를 접근 가능한 이름으로 가진다. Date Selector는 Default/Hover/Pressed/Active/Focus 상태가 구분된다(Focus Ring). (Src: CAL2 Date Selector 상태 정의 · TD §13.2)
- Self Test: `npm run test -- recurrence calendar` · `npm run test:e2e -- --grep "@2-1"`(Seed: 반복·종일·겹침 Fixture, 3 Viewport)
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC25 구현 · 위 Command PASS · Seed Fixture 이름(`calendar-basic`, `calendar-recurring`, `calendar-dense`) 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — 반복 전개/월 경계/말일 처리 버그, Day View 겹침 레이아웃. Domain Unit Test 우선.
- Evidence: (Command → Result → Reference)
  - `npm run check` → typecheck · lint · vitest 39/39(recurrence 단위 + calendar component 포함) · build PASS
  - `npm run test:e2e -- --grep "@2-1"` → 43 passed / 2 skipped(Mobile 제외 항목: Preview·키보드) (3 Viewport) → tests/e2e/cal21.spec.ts
  - `npm run test:e2e -- --grep "@G-01"` → 30 passed (calendar 라우트가 placeholder 아님으로 g01.spec 갱신)
  - `grep -rl "__myerp\|calendar-basic\|seedFixture" dist` → 0건 (Fixture도 운영 번들 미포함)
  - Self Test 실패 3회(원인: e2e 시계 초기화 순서 · 텍스트 중복 매칭 · gridcell role · 회색 날짜 대비 · Tailwind oklch) 모두 수정 후 PASS
  - Seed Fixture(QA용): `await __myerp.seedFixture('calendar-basic' | 'calendar-recurring' | 'calendar-dense')` 후 `setNow('2026-09-16T09:30')`. 새로고침하면 시계가 초기화되므로 setNow 후에는 앱 내 이동(링크/pushState)으로 Route 이동
  - Decision(L1): 일정 Preview/카드 클릭(→2-4), ＋/[+ 일정]/빈 시간대 클릭(→2-3)은 `src/modules/calendar/entry.ts requestAddEvent`(no-op)까지만 연결 / Reason: Form·Detail은 DEV-2-3 범위 / Affected: MonthView · DayView · entry.ts
  - Decision(L1): Date Selector 열림 상태 Picker는 Desktop Popover · Mobile Sheet(overlay store 재사용), 일 뷰 Date Picker는 `src/ui/DatePicker.tsx` / Reason: CAL2 2-1·2-2 State, M
  - Decision(L1): Day View 빈 시간대 = 06:00–24:00 사이 일정 없는 60분 이상 구간에 점선 블록, 종료 시간 없는 일정은 60분 높이, 최소 30분 / Reason: CAL2 빈 시간대·D2 / Affected: dayLayout.ts
  - Decision(L1): Mobile 겹침 Stack은 클러스터 안에서 카드를 세로로 쌓음(최소 28px) / Reason: D3 / Affected: DayView.tsx
  - Decision(L1): 주 시작일은 Settings Store(`weekStart`) 직접 구독 / Reason: SET1 G1, TD-A21
  - Changed: domain/{dates,recurrence}.ts · platform/storage/repositories/events.ts · platform/{testFixtures,testHooks}.ts · modules/calendar/** · ui/DatePicker.tsx · app/router.tsx · tests/{unit/recurrence,component/calendar}.test.ts(x) · tests/e2e/{cal21,g01}.spec.ts

### DEV-2-3 — 일정 추가/수정 · 반복 설정 · 상세 · 삭제
- Scope: 2-3 공용 Form(Modal ≥768 / Full-height Sheet ≤767), 2-3-1 반복 설정(Popover / Sheet), 2-4 상세, 2-4-1 삭제 확인(일반/반복 범위), Toast+Undo, Save Error. 월·일 뷰의 진입점(＋ · [+ 일정] · 빈 시간대 · 빈 월 CTA · Preview/카드 클릭) 연결. `openEventForm()` 공개 함수(Memo/QuickAdd/Dashboard가 사용).
- Related Screen IDs: 2-3 · 2-3-1 · 2-4 · 2-4-1
- Source: CAL2 2-3·2-3-1·2-4·2-4-1·State ④·M·D1 D2 D4 D6 D7 D17·Navigation Flow; IA5 §5 2-3/2-4; MEMO1 6-2(연결은 DEV-6-2); TD-A07 TD-A08 TD-A09.
- Dependencies: DEV-G-01, DEV-2-1
- Files/Modules: `src/modules/calendar/forms/**` · `src/modules/calendar/detail/**` · `events` Repository(create/update/delete/restore) · `src/modules/calendar/index.ts`(openEventForm/openEventDetail)
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 월 뷰 When [+ 일정]을 누른다 Then ≥768은 Modal, ≤767은 Full-height Sheet가 열리고 타이틀 "일정 추가", 필드 순서 제목* · 날짜* · 종일 · 시작 · 종료(선택) · 반복 · 메모(선택), [취소] [저장]이 있다. (Src: CAL2 2-3)
  - [ ] AC02 [Error] Given 제목이 비어 있음 When [저장]을 누른다 Then 제목 필드 아래 Inline으로 "제목을 입력해 주세요"가 표시되고 Form은 닫히지 않으며 입력값이 유지된다. 필수는 제목·날짜 둘뿐이다. (Src: CAL2 2-3 필수 · ⑩)
  - [ ] AC03 [Happy] Given 시간을 비우고 저장 When 일정이 만들어진다 Then 종일로 저장되어 Cell/일 뷰 종일 영역에 표시된다. 종일 토글 ON이면 시작·종료는 Disabled, OFF면 시간 필드가 보인다. (Src: CAL2 D1 · 종일 토글)
  - [ ] AC04 [Happy] Given 시작 시간 14:00 입력 When 종료 필드를 본다 Then 15:00이 점선(제안값)으로 보이되 자동 확정되지 않으며 지우거나 바꿔도 되고 종료 없이 저장할 수 있다. (Src: CAL2 D2)
  - [ ] AC05 [Interaction] Given 진입 경로별 When Form을 연다 Then 날짜 Prefill이 다음과 같다 — Month [+ 일정]: 선택 날짜 → 없고 오늘이 속한 월이면 오늘 → 없고 다른 월이면 그 달 1일(날짜 필드 Focus) / Cell ＋: 그 날짜 / Day [+ 일정]: 그 날짜(시간 비움) / Day 빈 시간대 클릭: 그 날짜 + 클릭한 시작 시각. (Src: CAL2 D17 · 2-3 날짜 · Navigation Flow)
  - [ ] AC06 [Happy] Given 유효한 입력 When [저장]한다 Then Form이 닫히고 호출한 화면으로 복귀하며 Toast "일정을 추가했습니다"가 표시되고 월/일 뷰에 즉시 나타난다. (Src: CAL2 [저장] Add)
  - [ ] AC07 [Error] Given `fault`로 쓰기 실패 When [저장]한다 Then Form 상단 인라인에 "일정을 저장하지 못했습니다 · 입력한 내용은 그대로 있습니다"와 [다시 시도]가 보이고 Form은 열린 채 입력값이 유지된다. 장애 해제 후 [다시 시도]가 성공한다. (Src: CAL2 State ④)
  - [ ] AC08 [Interaction] Given Form When ✕ / [취소] / ESC Then 변경이 폐기되고 호출한 화면(2-1/2-2/2-4)으로 복귀한다. (Src: CAL2 [취소])
  - [ ] AC09 [Interaction] Given 반복 필드 When 누른다 Then 2-3-1이 Desktop Popover / Mobile Sheet로 열리고 옵션 반복 안 함(기본) · 매일 · 매주 · 매월(같은 날짜) · 매년이 단일 선택으로 있다. 매주 선택 시에만 요일 선택이 나타나며 기본값은 일정 날짜의 요일. 반복 종료 기본 "없음"/날짜 지정. 횟수 지정은 없다. (Src: CAL2 2-3-1)
  - [ ] AC10 [Happy] Given 반복 설정 When [적용]한다 Then Form 반복 필드에 요약 텍스트("매주 월·목, 12/31까지")가 반영되고 2-3으로 복귀한다. [취소]는 변경 없이 복귀. 저장 후 월/일 뷰에 회차가 표시된다. (Src: CAL2 [적용])
  - [ ] AC11 [Happy] Given 월 Preview / 일 뷰 카드 / 종일 영역 클릭 When 상세를 연다 Then 2-4가 Modal/Sheet로 열리고 제목, 날짜(예: 2026년 9월 5일 (금)), 시간(15:00 – 16:00 또는 "종일"), 반복(반복 일정일 때만), 메모(비어 있으면 줄 숨김), [수정] [삭제]가 있으며 Source 라벨은 없다. ✕로 닫으면 호출 화면으로 돌아간다. (Src: CAL2 2-4)
  - [ ] AC12 [Happy] Given 상세 When [수정]을 누른다 Then 같은 Form이 타이틀 "일정 수정"과 기존 값 Prefill로 열리고, [저장] 후 2-4 상세로 복귀하며 변경 값이 보인다. 반복 일정 수정은 시리즈 전체에 적용된다. (Src: CAL2 D4 · TD-A07)
  - [ ] AC13 [Happy] Given 단일 일정 상세 When [삭제]를 누른다 Then 2-4-1이 "이 일정을 삭제할까요?"와 제목·날짜·시간을 보여 준다. [취소]는 상세로 복귀(상세는 닫히지 않음), [삭제]는 삭제 후 상세/확인을 닫고 호출 화면으로 복귀하며 Toast "일정을 삭제했습니다."와 [되돌리기]가 5초간 표시된다. (Src: CAL2 2-4-1 · D7)
  - [ ] AC14 [Happy] Given 반복 일정 When [삭제]를 누른다 Then 범위 선택 "이 일정만"(기본) / "이 일정 및 이후 일정"이 있고 "모든 반복 일정"은 없다. 이 일정만 → 해당 회차만 제거, 이후 모두 → 선택 회차 이후 제거하고 지난 회차는 남는다. (Src: CAL2 2-4-1 · D6)
  - [ ] AC15 [Happy] Given 삭제 직후 Toast When [되돌리기]를 5초 안에 누른다 Then 일정(반복 범위 포함)이 원래대로 복원된다. 5초가 지나면 되돌릴 수 없다. (Src: CAL2 D7)
  - [ ] AC16 [Error] Given 삭제 중 쓰기 실패 When 삭제를 확정한다 Then 일정은 삭제되지 않고 Toast로 실패와 재시도가 제공된다. (Src: CAL2 "삭제 실패도 같은 방식으로 Toast + 재시도")
  - [ ] AC17 [Nav] Given Day View에서 연 Form/상세 When 닫거나 저장한다 Then Day View가 유지되고(Context 유지), Month에서 연 경우 Month가 유지된다. (Src: IA5 §9 · CAL2 Navigation)
  - [ ] AC18 [Empty] Given 월 Empty CTA [+ 첫 일정 추가] / Day Empty [+ 일정 추가] When 누른다 Then 2-3 Add가 열린다(Day는 그 날짜 Prefill). (Src: CAL2 State ① ②)
  - [ ] AC19 [Resp] Given Mobile When 추가/상세/반복을 연다 Then Form은 Full-height Sheet, 상세는 Sheet, 반복은 Sheet이며 [저장]·[취소] 높이가 44px 이상이다. (Src: CAL2 M)
  - [ ] AC20 [Persist] Given 일정을 추가·수정·삭제 When 새로고침한다 Then 결과가 유지된다. (Src: TD-D05)
  - [ ] AC21 [Boundary] Given 종료 시간이 시작보다 빠름 When 저장한다 Then 종료 필드 아래 "종료 시간은 시작 시간 이후여야 합니다."가 표시되고 저장되지 않는다. 200자 제목은 Preview에서 말줄임, 상세에서는 줄바꿈 표시. (Src: TD-A08)
  - [ ] AC22 [Boundary] Given 반복 일정의 첫 회차에서 "이 일정 및 이후 일정" 삭제 When 확정한다 Then 일정 전체가 삭제된다. 매월 31일/윤년 2/29 반복에서 Edit→저장해도 회차가 유지된다. (Src: TD §8 · TD-A09)
  - [ ] AC23 [A11y] Given Modal/Sheet When 열린다 Then Focus가 제목 필드(또는 첫 입력)로 이동, 닫으면 호출 요소로 복귀하고 Tab이 Modal 안에 갇힌다. 오류 문구는 `aria-describedby`로 필드에 연결된다. (Src: TD §13.2)
  - [ ] AC24 [Scope] Given v1 When 일정 UI를 본다 Then Google Calendar Source 라벨/Filter/카테고리/예정 결제 표시가 어디에도 없다. (Src: CAL2 D14–D16 · IA5 §14)
- Self Test: `npm run test -- recurrence events-repo` · `npm run test:e2e -- --grep "@2-3"`(Add/Edit/Delete/Undo/Repeat, Error 주입, 3 Viewport)
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC24 구현 · Command PASS · `openEventForm` 공개 API 시그니처와 Seed Fixture 기재 · Preview 정보(URL/Journey/확인 포인트/Known Issue)를 Handoff에 포함(Human Checkpoint).
- Parallel Safe: No
- Human Checkpoint: Yes — 첫 대표 Vertical Slice(일정 생성 → 월/일 뷰 → 상세 → 수정/삭제 → Undo, Desktop Modal / Mobile Sheet). Preview 보고만 하고 멈추지 않는다.
- Technical Risk: 중간 — 반복 일정의 삭제 범위(exdates/until)와 Undo Snapshot 일관성, Prefill 규칙 4경로.
- Evidence: (Command → Result → Reference)
  - `npm run check` → typecheck · lint · vitest 44/44(events-repo 5 신규) · build PASS
  - `npx playwright test` (전체 3 Viewport) → 131 passed / 5 skipped(Mobile 제외 Case) / 0 failed; `@2-3` = tests/e2e/cal23.spec.ts (Add·검증·저장 실패·닫기·Prefill 4경로·Empty CTA·반복·상세·수정·삭제 범위·Undo·삭제 실패·말일·200자·Scope·axe·Mobile Sheet)
  - `grep -rl "__myerp\|calendar-basic\|seedFixture" dist` → 0건
  - Self Test 실패 5회(원인): (1) liveQuery 추적 끊김 — `await applyFault()` 뒤 Dexie 호출(제품 버그, snapshotUntil 순서 수정) · 테스트 locator 중복 (2) 테스트 시나리오 오류(9/5 '+3개 더'로 가려짐·Sidebar '연동 예정' 박스 오검출·반복 end 라디오 수) (3) 반복 Popover 열릴 때 Focus가 트리거에 남아 ESC가 Form까지 닫음(제품 버그, RepeatEditor 열릴 때 Focus 이동 + 닫을 때 복귀) (4) Mobile 월 뷰는 Dot라 제목 텍스트 단언 불가(테스트) (5) Preview가 클릭 가능해져 @2-1 AC10 테스트가 Cell 중앙 클릭으로 상세를 열음(의도된 변경, 테스트에서 Cell 좌상단 클릭으로 수정)
  - 추가 수정: `endBefore`는 date 이전 회차가 하나도 없으면(시작일이 반복 요일이 아닌 경우 포함) 전체 삭제 (AC22)
  - Decision(L1): `openEventForm`/`openEventDetail`/`requestAddEvent`는 `forms/`·`detail/`에 두고 `modules/calendar/index.ts`에서 공개 / Reason: Memo·QuickAdd·Dashboard 재사용
  - Decision(L2): 반복 설정 Popover(Desktop)는 Form 안 인라인 패널(role=dialog "반복 설정"), Mobile은 Sheet Overlay / Decision: 인라인 패널 / Reason: Modal(overflow-auto) 안 absolute Popover는 잘림 + Focus Trap 유지 / Evidence: e2e @2-3 repeat / Affected: forms/EventForm.tsx · forms/RepeatEditor.tsx
  - Decision(L2): 종료 제안값은 시작+1h를 점선 Chip(클릭 시 적용)으로 표시, 입력값은 비워 둠(자동 확정 없음). 23시 이후 시작은 제안 없음 / Reason: CAL2 D2 / Affected: EventForm.tsx
  - Decision(L2): 반복 일정 수정 Form의 날짜 필드 = 시리즈 시작일(TD-A07 시리즈 전체 수정) + 안내 문구 / Affected: EventForm.tsx
  - Decision(L1): Sheet에 `tall`(Mobile Form 전체 높이), ConfirmDialog에 `children`(삭제 범위 라디오) 추가 / Affected: ui/Layers.tsx · platform/overlay/{store,OverlayHost}.tsx
  - Decision(L1): Month Preview/Day 카드·종일 칩을 `<button>`으로 바꿔 상세 연결(Month Preview는 tabIndex -1, 키보드는 Cell→Day View 카드로) / Affected: MonthView.tsx · DayView.tsx
  - Changed: modules/calendar/{entry,index}.ts · forms/{EventForm,RepeatEditor,openEventForm,repeat} · detail/{EventDetail,deleteEvent,openEventDetail} · MonthView · DayView · platform/storage/repositories/events.ts · ui/Layers.tsx · platform/overlay/{store,OverlayHost} · tests/{unit/events-repo.test.ts,e2e/cal23.spec.ts,e2e/cal21.spec.ts(1줄)}
  - API: `openEventForm(req?: { event?: EventRecord; date?: 'YYYY-MM-DD'; time?: 'HH:mm'; focusDate?: boolean; onSaved?: (e: EventRecord) => void }): string`(Overlay id; event 있으면 수정) · `openEventDetail({ eventId: string; date: string }): string` — `import { openEventForm, openEventDetail } from 'src/modules/calendar'`
  - Seed Fixture(QA용): `await __myerp.seedFixture('calendar-basic' | 'calendar-recurring' | 'calendar-dense')` + `__myerp.setNow('2026-09-16T09:30')`(이후 새로고침 금지, 앱 내 이동). 쓰기 장애: `__myerp.fault.set({target:'events.write', mode:'fail'})`, 데이터 확인: `__myerp.dump('events')`

### DEV-4-1 — 가계부 거래 목록 · KPI · 요약 · 필터 · 상세 · 영수증 미리보기
- Scope: `/finance` 거래 목록 Page 전체(Header · KPI 4 · 카테고리 요약 · 기간/유형/카테고리/방식 Filter · 검색 · Date Group List · 상태별 Empty), 4-1-1 상세 Drawer/Sheet(Non-modal Drawer), 삭제(확인 + Undo), 4-1-2 영수증 미리보기, Budget State 계산(읽기), Category Master(기본 13 상수) 읽기. 거래 입력/수정 Form은 DEV-4-3(이 Unit의 QA는 Seed). 가계부 상단 탭 Route는 DEV-G-01.
- Related Screen IDs: 4-1 · 4-1-1 · 4-1-2
- Source: FIN3 FIN-4-1(①~⑨·State A–D·Combination)·FIN-4-1-1(D1–D13, State A–E)·Responsive Rule·Component TransactionRow; IA5 §5 4-1/4-1-1/4-1-2; TD §7.3 §11.1; TD-A14.
- Dependencies: DEV-G-01
- Files/Modules: `src/modules/finance/list/**` · `src/modules/finance/detail/**` · `src/domain/budget.ts` · `src/domain/categories.ts` · `transactions`/`receipts` Repository(read/delete/restore)
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/finance` When 본다 Then 타이틀 "가계부" · 서브 "수입과 지출을 한곳에서 관리하세요." · Primary [+ 거래 입력]이 보이고, ≥768에서는 Secondary [카테고리 관리]가 같은 Action Group에 있다. ≤767에서는 Header ⋯ 더보기 안에 카테고리 관리가 있고 [+ 입력]은 상단 접근 가능하다. (Form/Manager 열림은 DEV-4-3/4-1-3) (Src: FIN3 ① · 4-1-3 진입)
  - [ ] AC02 [Happy] Given 거래 데이터 When KPI를 본다 Then 이번 달 수입 · 예산 · 이번 달 지출 · 남은 예산(+사용률 Bar, "62% 사용") 4개가 고정이며 기간 Filter와 무관하게 항상 당월 기준이다. (Src: FIN3 ② · ⑤)
  - [ ] AC03 [Boundary] Given 예산 2,000,000 When 지출이 각각 1,000,000(50%) / 1,800,000(90%) / 1,840,000(92%) / 2,000,000(100%) / 2,200,000(110%)이다 Then 50% = Normal · 90%·92% = Warning("92% 사용"+⚠ Text) · 100% = 라벨 "남은 예산" 값 ₩0 보조 "100% 사용" · 110% = 라벨 "예산 초과" 값 "₩200,000 초과" 보조 "110% 사용". Bar는 100%에서 멈춘다. (Src: FIN3 ② Budget State 경계값)
  - [ ] AC04 [Empty] Given 예산 미설정 When KPI를 본다 Then 예산 KPI는 "예산 미설정"(TD-A14)이고 남은 예산은 계산 불가로 "-" 표시이며 NaN/Infinity가 표시되지 않는다. (Src: TD-A14 · FIN3 FIN-4-2 State A)
  - [ ] AC05 [Happy] Given 이번 달 지출 데이터 When 카테고리 요약을 본다 Then 상위 4개(Desktop)가 카테고리명 · Bar · 금액 · %로 금액 큰 순 표시되고 Bar와 %의 분모는 이번 달 전체 지출(상위 N 합계 아님)이다. 기간 Filter를 바꿔도 변하지 않는다. "리포트에서 자세히 보기 →"는 `/finance/reports`로 이동. 수입은 포함되지 않는다. (Src: FIN3 ③)
  - [ ] AC06 [Happy] Given 거래내역 Section When 본다 Then 보조 텍스트에 현재 결과 "N건 · YYYY.MM.DD ~ YYYY.MM.DD"가 표시되고, 상단 Summary(당월)와 목록(선택 기간)의 기간 Scope가 각각 텍스트로 노출된다. (Src: FIN3 ④)
  - [ ] AC07 [Interaction] Given Period Filter When 이번 달(기본) / 최근 30일 / 기간 직접 선택을 고른다 Then 최근 30일 = 오늘 포함 30 Calendar Days(today−29d ~ today). 직접 선택은 Date Range Picker(시작일·종료일·적용)로 적용되고 적용 기간이 Control 옆에 텍스트로 보인다. KPI/요약은 변하지 않는다. (Src: FIN3 ⑤)
  - [ ] AC08 [Interaction] Given 유형 Filter(전체/수입/지출) · 카테고리 Select(전체 + 기본 13 + 내 카테고리) · 방식 Select When 사용한다 Then 모든 조건은 AND이고, 방식 라벨은 유형에 따라 전체=결제/입금 방식 · 지출=결제수단(신용카드/체크카드/현금/계좌이체/기타) · 수입=입금 방식(계좌이체/현금/기타)으로 바뀌며, 유형 변경 시 카테고리는 유지되고 방식은 전체로 초기화된다. (Src: FIN3 ⑥)
  - [ ] AC09 [Interaction] Given 검색어 When 입력한다 Then 거래명 또는 메모 부분 일치로 필터된다. [필터 초기화]는 유형·카테고리·방식만 전체로 되돌리고 검색어와 기간은 유지, 검색어 지우기는 검색어만 초기화. (Src: FIN3 ⑦)
  - [ ] AC10 [Happy] Given 날짜별 거래 When 목록을 본다 Then 최신 날짜부터 Group Header "M월 D일"(오늘/어제 상대 표기)와 그날 지출 합계(수입 제외)가 표시되고, 지출 합계가 0원이면 금액을 숨긴다(₩0/−₩0 없음). Row에는 날짜·시간이 없고 거래명·카테고리·결제수단(수입은 입금 방식)·금액이 있으며 금액은 Mono, 수입 +₩ / 지출 −₩ 기호가 병행된다. (Src: FIN3 ⑧ ⑨)
  - [ ] AC11 [Interaction] Given 거래 Row When 클릭한다 Then ≥768은 오른쪽 Drawer(352px, Backdrop 없음, 목록 조작 가능)가, ≤767은 Bottom Sheet(Backdrop)가 열리고 Row는 selected(배경+Border 강조)이다. Drawer가 열린 채 다른 Row를 클릭하면 같은 Drawer 내용이 그 거래로 바뀌고 selected가 이동한다. ✕/ESC/(≤767 Backdrop)로 닫으면 selected가 해제되고 기간·Filter·검색 상태는 유지된다. (Src: FIN3 ⑨ · D1 · D9)
  - [ ] AC12 [Happy] Given 상세 When 본다 Then 순서가 거래 유형 Badge(텍스트) → 거래명+금액 → 카테고리 → 날짜(YYYY.MM.DD) → 결제수단/입금 방식 → 메모("메모 없음") → 영수증(썸네일 또는 "첨부된 영수증 없음") → 연결된 메모(연결된 경우만, DEV-6-2) → [수정] [삭제]이다. Field는 숨기지 않는다. (Src: FIN3 D1–D6 · State C)
  - [ ] AC13 [Happy] Given 영수증이 있는 거래 When 썸네일을 클릭한다 Then 4-1-2 Modal이 실제 이미지를 확대 표시하고 Close만 제공(원본 열기·Zoom 없음)하며 닫아도 상세 Drawer/Sheet는 열린 채 유지된다. (Src: FIN3 D10 · IA5 4-1-2)
  - [ ] AC14 [Happy] Given 상세 When [삭제]를 누른다 Then "이 거래를 삭제할까요?" / "삭제한 거래는 거래 목록에서 제거됩니다."가 [취소] [삭제](검정 Destructive)와 표시된다. [취소]는 상세 유지, [삭제] 확정 시 Drawer가 닫히고 Row가 사라지며 selected가 해제되고 기간·Filter·검색은 유지된다. (Src: FIN3 D8 · D11)
  - [ ] AC15 [Happy] Given 삭제 직후 When 보면 Then Toast "거래가 삭제되었습니다." + [되돌리기]가 5초 표시된다. 되돌리기 → 거래·영수증·연결관계가 원래 날짜 Group 위치로 복원되고 상세는 자동으로 다시 열리지 않는다. 5초 경과/다른 거래 삭제(이전 삭제 확정, Toast는 항상 1개)/다른 Page 이동 시 삭제가 확정된다. (Src: FIN3 D11 Undo·연속 삭제·유지 범위)
  - [ ] AC16 [Happy] Given 삭제/Undo When 발생한다 Then 해당 날짜 Daily Spending · KPI(당월 거래면) · 카테고리 요약이 즉시 재계산된다. (Src: FIN3 D11 재계산)
  - [ ] AC17 [Empty] Given 상태별 조건 When 결과가 0건이다 Then 기간 내 0건 → "이 기간에 등록된 거래가 없습니다." + "기간을 바꾸거나 새 거래를 입력해 보세요." + [+ 거래 입력] / Filter만 0건 → "조건에 맞는 거래가 없습니다." + [필터 초기화] / 검색만 0건 → "검색 결과가 없습니다." + 검색어 포함 보조 문구 + [검색어 지우기] / 검색+Filter 동시 0건 → "현재 검색어와 필터 조건에 맞는 거래가 없습니다." + 두 Action. 판단 순서는 기간 → Filter → Search → 동시. 마지막 거래 삭제 후에도 같은 State로 전환. (Src: FIN3 State B C D Combination · D11 Empty)
  - [ ] AC18 [Loading] Given 조회 지연 When 로드한다 Then Header·Filter는 조작 가능하고 KPI/요약/목록 영역만 Skeleton이다. (Src: IA5 States "로딩" · FIN3 구조 유지 원칙)
  - [ ] AC19 [Resp] Given Viewport 별 When 본다 Then ≥1024: KPI 4열 · Row 4 Column · Drawer 352px · 요약 전체 항목 / 768–1023: KPI 2×2 · Filter Wrap · Drawer `min(352px,80vw)` Non-modal / 481–767: Detail=Bottom Sheet · 목록 Responsive 축소(날짜 그룹 유지) / ≤480: Row 2줄(거래명+금액 / 카테고리·결제수단), 요약 상위 3·% 숨김(Bar 기준 동일), Period와 유형 Filter 직접 노출(그룹 시각 구분), 카테고리·방식은 Select/Sheet. (Src: FIN3 Responsive Rule · Mobile)
  - [ ] AC20 [Persist] Given Filter/기간/검색 When 새로고침한다 Then URL Query(`period,from,to,type,category,method,q`)로 복원된다. `?tx=<id>`는 해당 거래 상세를 selected 상태로 열고, 존재하지 않는 id는 무시된다. (Src: IA5 §9 · DASH3 1-1-4 지출 결과→4-1-1)
  - [ ] AC21 [Boundary] Given 이번 달 지출 0 / 큰 금액(₩999,999,999) / 월말·월초 경계 날짜 거래 When 본다 Then 0% 카테고리·NaN 없이 표시되고 금액 천 단위 구분이 유지되며 `?period=custom&from>to`는 거부(적용 불가)된다. (Src: FIN3 ② ⑤)
  - [ ] AC22 [Nav] Given Dashboard 진입 Query `?period=month&type=all`, `?period=month&category=<id>` When 연다 Then 해당 Filter가 선택된 Control/칩으로 보이고 브라우저 뒤로가기는 이전 Page로 돌아간다. (Src: IA5 §9 · §6 KPI 이번 달 지출 · 카테고리 막대)
  - [ ] AC23 [A11y] Given 목록 When 스크린리더/키보드 Then Row는 Button 역할로 Enter/Space 선택, 금액은 "마이너스 5,500원"처럼 읽히고, 수입/지출·예산 경고는 색이 아니라 텍스트/기호로도 구분된다. (Src: FIN3 Color 단독 구분 금지)
- Self Test: `npm run test -- budget categories finance-list` · `npm run test:e2e -- --grep "@4-1"`(Seed 3종: 기본 · 빈 · 대량, 3 Viewport)
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC23 구현 · Command PASS · Seed Fixture 이름(`finance-basic`, `finance-budget-states`, `finance-empty`, `finance-dense`) 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — Non-modal Drawer와 목록 Interaction 공존, Filter×Option Domain 상호작용, 삭제 Undo의 영수증 Snapshot.
- Evidence:
  - ST Retry 1: 전체 e2e에서 @G-01 2건 FAIL(원인: /finance 가 더 이상 placeholder 아님 — 구 Test 가정, DEV-2-1 때와 동일 처리) → g01.spec 2곳 수정 → g01 30/30 PASS
  - `npm run check` → typecheck/lint/vitest 70/70(신규 budget·categories·finance-list·transactions-repo 31)/build PASS · `npx playwright test` → 208 pass/5 skip(Mobile 제외 Case 포함) · `grep finance-basic dist/assets/*.js` → 0(Fixture 운영 빌드 미포함)
  - Decision(L1): Filter 상태 = URL Query 단일 원천(period=month|30d|custom · from · to · type · category · method · q · tx), `update()`는 최신 Query ref를 직접 들고 연속 조작 시 직전 변경 보존(RR 갱신 지연) / Affected: list/FinancePage.tsx · filters.ts
  - Decision(L1): 상세 Drawer = Overlay(kind drawer, Non-modal) + `useSelectedTx` store, Row 클릭 시 store id 교체(닫지 않음), ?tx= 로 복원 / Affected: detail/selection.ts · FinancePage.tsx
  - Decision(L1): 삭제 = 거래 즉시 삭제 + 연결 메모 해제를 한 Dexie Transaction, 영수증 Blob은 확정(5초·다른 삭제·Page 이탈·orphan sweep) 때 삭제 / Affected: repositories/transactions.ts · detail/deleteTransaction.tsx
  - Decision(L2): 기본 카테고리 13 id = cat_food·cat_transport·cat_shopping·cat_living·cat_housing·cat_subscription·cat_health·cat_leisure·cat_salary·cat_side·cat_allowance·cat_refund·cat_etc / Reason: FIN3 M2 구성, TD §7.1 고정 id / Evidence: FIN3 M2 / Affected: domain/categories.ts
  - Decision(L2): 예산 = effectiveMonth<=당월 중 최근 레코드(0 이하 = 미설정), 사용률 표시 = 내림(상태 경계는 원 비율 기준) / Reason: 89.9%가 "90%"로 보이며 Normal로 표시되는 불일치 방지 / Affected: domain/budget.ts
  - Decision(L2): 요약 상위 N = >480 4개, ≤480 3개(% 숨김), 기간 직접 선택 = 시작일·종료일 date input + 적용(from>to 비활성+안내), 카테고리/방식 = native Select / Reason: FIN3 Responsive Rule, 신규 Library 금지 / Affected: CategorySummary.tsx · FilterBar.tsx
  - Decision(L1): 금액 표기 부호 U+2212(−)/+ (AC10), Row aria-label "마이너스 5,500원"(AC23)
  - 범위 밖 연결: [+ 거래 입력] · [수정] · [카테고리 관리]는 자리만(No-op) — DEV-4-3 · DEV-4-1-3 에서 연결. 연결된 메모 표시(DEV-6-2) · "반복 결제에서 생성됨"(DEV-4-5) 미구현
  - Changed: src/modules/finance/{list,detail}/** · domain/{budget,categories,money}.ts · platform/storage/repositories/transactions.ts · platform/{testFinanceFixtures,testHooks,breakpoint}.ts · app/router.tsx · tests/{unit/{budget,categories,finance-list,transactions-repo}.test.ts,e2e/fin41.spec.ts,e2e/g01.spec.ts(2곳)}
  - API: 내부 `useSelectedTx` 외 공개 API 없음. `transactionsRepo.{snapshot,remove,restore,finalize,sweepOrphanReceipts}`
  - Seed Fixture(QA용): `await __myerp.seedFixture('finance-basic' | 'finance-budget-states' | 'finance-empty' | 'finance-dense')` + `__myerp.setNow('2026-09-16T09:30')`(이후 새로고침 금지, 앱 내 이동). finance-basic = 9월 수입 3,500,000 · 예산 2,000,000 · 지출 1,240,000(62%) · 16건(9/16 3건, 스타벅스 영수증 SVG) · 내 카테고리 데이트/반려동물. finance-budget-states = 예산 2,000,000(2026-01~): 2025-12 예산 없음 · 2026-01 50% · 02 90% · 03 92% · 04 100% · 05 110% · 06 지출 0 · 07 ₩999,999,999 (setNow 로 월 변경). finance-empty = 거래 0 + 예산. finance-dense = 220건+9/16 13건+긴 제목+₩999,999,999. 장애: `fault.set({target:'transactions.read'|'transactions.write', mode:'fail'|'delay', ms})`, 확인: `__myerp.dump('transactions'|'receipts')`

### DEV-4-3 — 거래 입력/수정 Form
- Scope: 4-3 공용 Form(Drawer ≥768 / Sheet ≤767), 4-1-1 Container 내 Detail↔Edit 교체, 영수증 첨부/교체/제거, Validation, 저장 중/실패, Unsaved Changes, `openTransactionForm()` Prefill 계약.
- Related Screen IDs: 4-3
- Source: FIN3 FIN-4-3(T1–T14, State A–F, 진입·복귀); FIN3 D7 D12; IA5 §5 4-3; TD-A17; TD-D15.
- Dependencies: DEV-G-01, DEV-4-1
- Files/Modules: `src/modules/finance/forms/**` · `src/modules/finance/index.ts`(openTransactionForm) · `transactions`/`receipts` Repository(create/update)
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 4-1 [+ 거래 입력] When 연다 Then 타이틀 "거래 입력", 유형 Segmented [지출][수입]은 지출 기본, 필드 순서 거래 유형 → 거래명* → 금액* → 카테고리* → 날짜*(기본 오늘) → 결제수단*/입금 방식* → 메모 → 영수증 → [취소] [저장]이다(Desktop·Mobile 동일). (Src: FIN3 FIN-4-3 T1–T11)
  - [ ] AC02 [Interaction] Given 지출 입력 중 When 수입으로 전환한다 Then 카테고리는 유지, 결제수단은 입금 방식(계좌이체/현금/기타) 라벨·옵션으로 바뀌며 미선택으로 초기화, 거래명·금액·날짜·메모·영수증은 유지된다. 수입 Form에 "결제수단" 라벨이 나오지 않는다. (Src: FIN3 T2 · T7)
  - [ ] AC03 [Error] Given 금액 입력 When 숫자 외 문자·±를 입력/붙여넣는다 Then 숫자만 남고 천 단위 구분이 자동 적용(5,500 / 3,200,000)된다. 미입력 저장 → "금액을 입력해주세요.", 0 → "0보다 큰 금액을 입력해주세요."이며 음수·0원 거래는 저장되지 않는다. (Src: FIN3 T4 · T13)
  - [ ] AC04 [Error] Given 필수값 누락 When [저장]한다 Then 해당 필드 바로 아래에 "거래명을 입력해주세요." / "카테고리를 선택해주세요." / "결제수단을 선택해주세요." / "입금 방식을 선택해주세요."가 표시되고 상단 Error Summary는 없으며 저장되지 않는다. 공백만 입력한 거래명은 누락으로 본다. (Src: FIN3 T3 T5 T7 T13)
  - [ ] AC05 [Happy] Given 카테고리 Select When 연다 Then [기본 카테고리] 13개(식비 교통 쇼핑 생활 주거 구독·고정비 건강 여가 급여 부수입 용돈 환급 기타)와 [내 카테고리](가나다순) Section이 있고, 내 카테고리 0개면 해당 Section 자체가 숨겨진다. 검색·관리·추가 CTA는 없다. (Src: FIN3 T5)
  - [ ] AC06 [Happy] Given 날짜 필드 When 본다 Then YYYY.MM.DD 표기 + Date Picker 제공, 시간 입력은 없으며 오늘/과거/미래 날짜 모두 선택 가능하다. 결제수단 옵션은 지출 5종·수입 3종. (Src: FIN3 T6 T7)
  - [ ] AC07 [Happy] Given 유효한 New 입력 When [저장]한다 Then 저장 중에는 [저장 중...]+버튼 Disabled(중복 방지), 성공 시 거래가 생성되고 호출 Context(4-1 등)로 복귀하며 목록·KPI·요약이 갱신된다. Success Toast는 없다. (Src: FIN3 T11 New 성공)
  - [ ] AC08 [Error] Given 쓰기 실패 주입 When [저장]한다 Then Form이 닫히지 않고 입력값 유지, 버튼 영역 위에 "거래를 저장하지 못했습니다. 다시 시도해주세요." + [다시 시도]가 표시된다. (Src: FIN3 T14)
  - [ ] AC09 [Happy] Given 상세 Drawer/Sheet When [수정]을 누른다 Then 닫았다 열지 않고 같은 Container에서 내용만 "거래 수정" Form(기존 값 Prefill)으로 바뀌고 selected Row가 유지된다. [취소]/저장은 Detail로 복귀(저장 시 변경 값 반영, Toast 없음). (Src: FIN3 D7 D12 · State C)
  - [ ] AC10 [Happy] Given 영수증 영역 When 이미지를 첨부한다 Then 거래당 1개, 썸네일+파일명+[교체][제거]가 보이고 [교체]는 제거 없이 새 이미지로 대체된다. 저장 후 상세 썸네일과 4-1-2 미리보기에 나타난다. 이미지가 아닌 파일은 선택되지 않는다. (Src: FIN3 T9 · State F · TD-A17)
  - [ ] AC11 [Interaction] Given 영수증 제거/교체 후 저장 전 When [취소]한다 Then 기존 영수증 상태로 복귀하고, 제거·교체는 변경(Dirty)으로 계산된다. [저장]하면 확정된다. (Src: FIN3 T9 제거)
  - [ ] AC12 [Interaction] Given 값을 변경한 Form When ✕ / ESC / Backdrop(≤767) / [취소] / 다른 거래 선택 / [카테고리 관리] 진입 / 다른 Page 이동을 시도한다 Then "변경사항이 저장되지 않았습니다." / "수정한 내용을 저장하지 않고 나갈까요?" + [계속 수정](Form·입력값 유지) / [저장하지 않고 나가기](폐기 후 New=호출 Context, Edit=Detail 복귀, Page 이동은 원래 목적지)가 표시된다. 변경이 없으면 확인 없이 닫힌다. 저장 성공 후에는 같은 경고가 다시 나오지 않는다. (Src: FIN3 T12)
  - [ ] AC13 [Interaction] Given Prefill로 연 New Form(예: 월세 ₩700,000·주거·계좌이체·예정일) When 수정 없이 닫는다 Then 경고가 없다(Prefill이 Dirty 기준). 하나라도 수정하면 경고가 나온다. (Src: FIN3 T12 예시)
  - [ ] AC14 [Happy] Given `openTransactionForm({mode:'new', prefill, lockType, returnContext, onSaved})` 공개 함수 When 호출한다 Then Prefill 값이 채워지고 `lockType:'expense'`면 유형 전환이 고정되며, 저장 성공 시에만 `onSaved(transaction)`이 호출되고 취소 시 호출되지 않는다. Unit Test로 계약이 고정된다. (Src: FIN3 진입·복귀 표 · IA5 §4-3 Prefill)
  - [ ] AC15 [Resp] Given Mobile(≤767) When 연다 Then Bottom/Full-height Sheet이고 필드 순서 동일, [취소] [저장]은 Sheet 하단 Action 영역이다. 열려 있는 동안 Backdrop 탭은 Unsaved 판단을 따른다. (Src: FIN3 Mobile · T1 Close)
  - [ ] AC16 [Persist] Given 거래를 저장·수정 When 새로고침한다 Then 금액(정수 원)·카테고리 ID·날짜·방식·메모·영수증이 유지된다. 카테고리 이름이 바뀌면 거래 화면에 새 이름이 보인다(ID 참조). (Src: TD §7.1)
  - [ ] AC17 [Boundary] Given 금액 1 / 999,999,999 / `1,234원` 붙여넣기 / 거래명 앞뒤 공백 When 저장한다 Then 정상 저장·정수 변환·공백 Trim된다. 금액이 안전 정수 범위를 넘으면 저장되지 않는다. (Src: FIN3 T4)
  - [ ] AC18 [A11y] Given Drawer/Sheet When 열린다 Then Drawer(Non-modal)는 첫 필드로 Focus 이동·ESC 닫기, Sheet는 Focus Trap. 각 오류 문구는 필드와 연결(`aria-describedby`)된다. (Src: TD §13.2)
- Self Test: `npm run test -- transaction-form finance-prefill` · `npm run test:e2e -- --grep "@4-3"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC18 구현 · Command PASS · `openTransactionForm` 시그니처 기재 · Preview 정보 포함(Human Checkpoint).
- Parallel Safe: No
- Human Checkpoint: Yes — 가계부 입력→목록 반영→수정→삭제/Undo의 Module 경계 확인.
- Technical Risk: 중간 — 영수증 Blob 저장/교체/제거 Dirty 계산, Detail↔Edit Container 교체와 selected 유지, Prefill Dirty 기준.
- Evidence: (Command → Result → Reference)
  - (참고: 이 칸에 DEV-2-3 Evidence 사본이 잘못 들어 있어 DEV-4-3 실제 Evidence로 교체함)
  - `npm run check` → typecheck · lint · vitest 87/87(신규 transaction-form 12 · finance-prefill 5)/build PASS · `npx playwright test`(전체 3 Viewport) → 274 pass/8 skip/0 fail; `@4-3` = tests/e2e/fin43.spec.ts(17 Case × 3 Viewport) · `grep -rn "__myerp\|finance-basic\|seedFixture" dist` → 0건
  - Decision(L1): Unsaved 관문 = `forms/formSession.ts`(열린 Form 1개의 dirty/exit 등록 + `guardLeave`/`confirmDiscard`) — Row 선택·카테고리 관리·새 Form·Overlay 닫기·Page 이동(`useBlocker`)이 같은 확인(T12)을 공유 / Affected: forms/formSession.ts · TransactionForm.tsx · FinancePage.tsx
  - Decision(L1): Overlay Store에 `beforeClose`(false 면 닫지 않음) · `setTitle` · `close(id,{force})` 추가, `closeAll`은 force(Page 이동 확정 후 정리), openConfirm에 `cancelLabel`·`onDismiss` 추가 / Affected: platform/overlay/{store,OverlayHost}
  - Decision(L1): 파일명 `txFormModel.ts`(값·검증·Dirty 순수 함수) — `TransactionForm.tsx`와 대소문자만 다른 `transactionForm.ts`는 macOS TS에서 충돌 / Affected: forms/
  - Decision(L1): `transactionsRepo.save({tx,newReceipt,dropReceiptId})` = 거래+영수증 추가/교체/제거를 한 Dexie Transaction(쓰기 장애 `transactions.write` 시 전부 롤백) / Affected: repositories/transactions.ts
  - Decision(L2): 금액·날짜 입력은 text input + 자동 서식(숫자만 → 5,500 / YYYY.MM.DD), 달력은 Form 내 인라인 Panel(📅, ESC는 달력만 닫음), 카테고리·방식은 native Select(optgroup) / Reason: FIN3 T4·T5·T6, 신규 Library 금지, Modal 안 Popover 잘림 회피(DEV-2-3 동일 패턴) / Affected: TransactionForm.tsx
  - Decision(L2): New Form은 Drawer(Non-modal ≥768) / Mobile 은 비전체높이 Bottom Sheet(상단 Backdrop 띠를 남겨 "Backdrop Tap = Unsaved 판단"을 성립) / Reason: FIN3 T1 "Bottom/Full-height Sheet" 중 Backdrop Tap 가능한 쪽 / Affected: openTransactionForm.tsx
  - Decision(L2): Edit에서 ✕/ESC — 변경 없음 = 상세 Drawer 닫힘, 변경 있음 = T12 확인 후 [나가기] = Detail 복귀. [취소] = 항상 Detail 복귀 / Reason: FIN3 T10·T12 / Affected: FinancePage.tsx(beforeClose)
  - Decision(L2): 첫 Focus = 거래 유형(첫 필드)의 선택된 Radio, Segmented 는 radiogroup(방향키) / Reason: AC18 literal / Affected: TransactionForm.tsx
  - Decision(L2): 브라우저 뒤로가기로 `?tx=`가 사라지면 수정 중이어도 force 로 닫음(같은 Page 내 History 이동·새로고침 beforeunload 는 T12 트리거 목록에 없어 확인 대상 아님) / Affected: FinancePage.tsx
  - 범위 밖 연결: [카테고리 관리] Modal 은 DEV-4-1-3(지금은 Unsaved 확인만 연결, 열림 No-op) · 연결 메모/반복 결제 Prefill 호출자는 DEV-6-2/4-5/G-02
  - Changed: modules/finance/{index.ts,forms/{TransactionForm,TransactionFormLoader,openTransactionForm,formSession,txFormModel},detail/{TransactionDetail,selection},list/FinancePage} · platform/overlay/{store,OverlayHost} · platform/storage/repositories/transactions.ts · tests/{unit/transaction-form.test.ts,component/finance-prefill.test.tsx,e2e/fin43.spec.ts}
  - API: `openTransactionForm(req: { mode: 'new'; prefill?: TxPrefill; lockType?: 'expense'|'income'; returnContext?: { label?: 'finance'|'dashboard'|'recurring'; returnTo?: HTMLElement | null }; onSaved?: (tx: TransactionRecord) => void }): string`(Overlay id) · `TxPrefill = { type?; title?; amount?: number; categoryId?; date?: 'YYYY-MM-DD'; method?: PayMethod; memo? }` — `import { openTransactionForm } from 'src/modules/finance'`. 수정은 4-1-1 Detail [수정]
  - Seed Fixture(QA용): `finance-basic`(영수증 포함 스타벅스 등 20건·내 카테고리 데이트/반려동물) · `finance-empty` · `finance-dense`; `__myerp.setNow('2026-09-16T09:30')`. 쓰기 장애: `fault.set({target:'transactions.write', mode:'fail'|'delay', ms})`, 확인: `__myerp.dump('transactions'|'receipts')`
  - Preview(Human Checkpoint): `npm run dev` → http://localhost:5173/finance. Journey: [+ 거래 입력] → 지출/수입 입력(영수증 첨부) → 저장 → 목록·KPI 갱신 → 행 클릭 → [수정] → 저장 → [삭제] → [되돌리기]

### DEV-4-1-3 — 카테고리 관리
- Scope: 4-1-3 Modal(≥768)/Bottom Sheet(≤767) 내 Inline 추가·이름 변경(확인)·삭제(확인/불가)·Unsaved·Empty, 즉시 반영, 진입 정리.
- Related Screen IDs: 4-1-3
- Source: FIN3 FIN-4-1-3(M1–M12, 공통 규칙); IA5 §5 4-1-3; FIN3 ⑥ 삭제 시 Filter 초기화.
- Dependencies: DEV-4-1, DEV-4-3
- Files/Modules: `src/modules/finance/category-manager/**` · `categories` Repository
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 4-1 [카테고리 관리](≥768) / Header ⋯ → 카테고리 관리(≤767) When 연다 Then 중앙 Modal / Bottom Sheet가 열리고 기본 카테고리 13개(읽기 전용, Row Action 없음)와 내 카테고리(가나다순, 각 [수정][삭제]), [+ 새 카테고리 추가]가 있다. 수입/지출 Tab·검색·저장 버튼은 없다. (Src: FIN3 M1–M6)
  - [ ] AC02 [Error] Given [+ 새 카테고리 추가] When 빈 값/기본 또는 기존 내 카테고리와 같은 이름(공백 Trim 후)을 [추가]한다 Then "카테고리명을 입력해주세요." / "이미 존재하는 카테고리입니다."가 Inline으로 표시되고 입력값이 유지된다. 유효하면 가나다순 위치에 즉시 추가되고 Toast는 없다. [취소]는 Form을 닫는다. (Src: FIN3 M7)
  - [ ] AC03 [Interaction] Given [수정] When 이름을 원래와 같게 둔다 Then [저장]은 Disabled(종료는 [취소]). 사용 거래 0건인 이름 변경은 Confirmation 없이 바로 반영. (Src: FIN3 M8)
  - [ ] AC04 [Interaction] Given 사용 거래 ≥1건인 카테고리 이름 변경 When [저장]한다 Then 같은 Modal 안에 "A → B로 변경하면 / 과거 거래 내역의 카테고리도 함께 변경됩니다." + [취소][변경]이 Inline 표시된다. [취소]는 수정 상태로 복귀(입력한 새 이름 유지), [변경]은 이름이 바뀌고 과거 거래의 표시 이름이 즉시 새 이름이 된다. (Src: FIN3 M8)
  - [ ] AC05 [Interaction] Given 사용 거래 0건 카테고리 When [삭제]한다 Then "[이름] 카테고리를 삭제할까요?" / "삭제한 카테고리는 복구할 수 없습니다."가 Inline으로 나오고 [삭제](검정)로 즉시 제거(Toast·Undo 없음), [취소]는 목록 상태로 복귀한다. (Src: FIN3 M9)
  - [ ] AC06 [Boundary] Given 사용 거래 ≥1건 카테고리 When [삭제]한다 Then "이 카테고리를 사용 중인 거래가 있습니다." / "다른 카테고리로 변경한 후 삭제해주세요." + [확인]이 표시되고 삭제·자동 재분류는 일어나지 않는다. [삭제] 버튼은 사용 여부와 무관하게 모든 내 카테고리 Row에 표시된다. (Src: FIN3 M5 M10)
  - [ ] AC07 [Interaction] Given 추가/수정/이름 변경 확인/삭제 확인 중 When 본다 Then 나머지 [+ 새 카테고리 추가]·[수정]·[삭제]는 Disabled이고 작업 완료/취소 시 활성화된다. Popup 위 Popup 없이 모든 확인·오류·경고가 Modal/Sheet 안에서 Inline이다. (Src: FIN3 공통 규칙 Layer·단일 작업)
  - [ ] AC08 [Interaction] Given 추가 중 입력값 있음 / 수정 중 이름 변경됨 When ✕ / ESC / 외부 클릭으로 닫는다 Then "저장하지 않은 변경사항이 있습니다." / "변경사항을 버리고 닫을까요?" + [계속 수정][저장하지 않고 닫기]가 Inline이다. 변경이 없으면 즉시 닫힌다. (Src: FIN3 M11)
  - [ ] AC09 [Happy] Given 닫았다 다시 연다 When 본다 Then 항상 Initial State(Scroll Top, Add Form 닫힘, Edit·확인·경고 없음)이다. (Src: FIN3 재진입)
  - [ ] AC10 [Empty] Given 내 카테고리 0개 When 연다 Then 기본 카테고리는 그대로 표시되고 내 카테고리 영역에 "아직 추가한 카테고리가 없습니다." + [+ 새 카테고리 추가]가 있다. (Src: FIN3 M12)
  - [ ] AC11 [Happy] Given 추가·수정·삭제 완료 When 즉시 확인한다 Then 새로고침 없이 4-1 카테고리 Filter 옵션 · 거래 Row · 4-1-1 상세 · 4-3 Select(새 항목 즉시 선택 가능)에 반영된다. 4-1에서 선택 중이던 카테고리가 삭제되면 카테고리 Filter만 전체로 초기화되고 기간·유형·방식·검색어는 유지된다. (Src: FIN3 즉시 반영 · ⑥ · M9)
  - [ ] AC12 [Interaction] Given ≥768에서 Detail Drawer가 열림 / 4-3 Form이 열림 When [카테고리 관리]를 누른다 Then Modal을 Drawer 위에 중첩하지 않고 Detail은 닫고 Manager를 열며, Form이 변경 없음이면 경고 없이 닫고, Dirty면 4-3 Unsaved 확인이 먼저 나온다([계속 수정] = Manager 열지 않음 / [저장하지 않고 나가기] = Form 닫고 Manager 열림). (Src: FIN3 진입 정리)
  - [ ] AC13 [Resp] Given Mobile When 연다 Then 동일 구성의 Bottom Sheet이고 Sheet 위 추가 Sheet는 없다. Backdrop Tap/✕/ESC는 AC08 규칙을 따른다. (Src: FIN3 ≤767 Manager)
- Self Test: `npm run test -- categories` · `npm run test:e2e -- --grep "@4-1-3"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC13 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음~중간 — 단일 작업 상태 머신(Inline 5단계)과 Filter 연동.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck · lint · vitest 91/91 · build) · `npx playwright test --grep "@4-1-3|@4-1 |@4-3"` → 158 pass/4 skip (신규 @4-1-3 17 pass/1 skip: Mobile 은 AC12 Drawer 정리 해당 없음) → tests/e2e/fin413.spec.ts · tests/unit/categories-repo.test.ts
  - L2 Decision: 4-1 [카테고리 관리] 진입 = guardLeave(Form Unsaved 관문) → ?tx= 제거로 Detail 닫기 → Manager 열기. Reason: AC12 중첩 금지. Evidence: fin413 AC12. Affected: list/FinancePage.tsx
  - L2 Decision: Detail Drawer 가 [카테고리 관리] 버튼을 가리는 폭(Desktop/Tablet)에서는 Keyboard 활성화로 AC12 를 검증(Pointer 불가, 기존 4-1 레이아웃). Affected: tests/e2e/fin413.spec.ts
  - L1: 사용 수 = 거래 + 반복 결제(recurringRules) 합산. 테스트 보조 `__myerp.clearCategories()` 추가(Empty 재현). 쓰기 Fault target `categories.write`.
  - Changed: category-manager/{CategoryManager,managerSession,openCategoryManager} · repositories/categories.ts · list/FinancePage.tsx · testHooks.ts · tests

### DEV-4-2 — 예산 현황 · 예산 설정
- Scope: `/finance/budget` View, State A–E, 4-2-1 Sheet(Edit/New), Budget 월 적용 모델(`effectiveMonth`), 연동(4-1 KPI).
- Related Screen IDs: 4-2 · 4-2-1
- Source: FIN3 FIN-4-2(B1–B5, State A–E)·FIN-4-2-1(BS1–BS4, State A–B)·Mobile M1; IA5 §5 4-2/4-2-1; TD §7.1 BudgetRecord.
- Dependencies: DEV-4-1
- Files/Modules: `src/modules/finance/budget/**` · `budgets` Repository · `src/domain/budget.ts`
- Acceptance Criteria:
  - [x] AC01 [Happy] Given `/finance/budget` When 본다 Then "‹ 가계부", 타이틀 "예산", 서브 "이번 달 전체 예산 사용 현황", [예산 수정], 기준 월 "YYYY년 M월 · 월 전체 예산 1개 · 당월 기준", 이번 달 예산 · 이번 달 지출 · 남은 예산 · 사용률 Bar("n% 사용"), 안내 "설정한 예산은 다음 달에도 그대로 적용됩니다. 카테고리별 예산은 없습니다."가 있다. (Src: FIN3 B1–B5)
  - [x] AC02 [Boundary] Given 예산 2,000,000 When 지출 62% / 92% / 100% / 110% Then 4-1 KPI와 같은 값·State: Warning은 "92% 사용"+"⚠ 예산 경고", 100%는 남은 예산 ₩0 + "100% 사용"+"⚠ 예산 모두 사용"("예산 초과 ₩0" 아님), 110%는 라벨 "예산 초과" 값 "₩200,000 초과" + "110% 사용"+"⚠ 예산 초과", Bar는 100%에서 멈춘다. (Src: FIN3 State B C D · F2)
  - [x] AC03 [Empty] Given 예산 미설정 When 본다 Then "예산이 설정되지 않았습니다." / "월 예산을 설정하면 이번 달 지출과 남은 예산을 확인할 수 있습니다." + [예산 설정]이 보이고 Page 구조는 유지된다. (Src: FIN3 State A)
  - [x] AC04 [Happy] Given [예산 수정]/[예산 설정] When 누른다 Then 4-2-1이 ≥768 오른쪽 Sheet / ≤767 하단 Sheet로 열리고 타이틀 "예산 수정"(현재 금액 Prefill) / "예산 설정"(빈 값), 입력 ₩ 숫자·천 단위 자동, 안내 "설정한 예산은 다음 달에도 그대로 적용됩니다."가 있다. (Src: FIN3 BS1–BS3)
  - [x] AC05 [Error] Given 금액이 비었거나 0 When 본다 Then "⚠ 0보다 큰 금액을 입력하세요."가 Field 아래 표시되고 [저장]은 비활성이다. (Src: FIN3 State B)
  - [x] AC06 [Happy] Given 유효 금액 When [저장]한다 Then 4-2로 복귀하고 Summary, 4-1 예산 KPI(그리고 대시보드 KPI)가 갱신된다. ✕/ESC/[취소]는 저장 없이 호출 Context로 복귀한다. 삭제 Action은 없다. (Src: FIN3 BS4)
  - [x] AC07 [Boundary] Given 9월에 예산을 수정 When 지난달(8월) 값과 다음 달(10월) 값을 계산한다 Then 수정은 현재 월부터 적용되어 8월 값은 이전 값이 유지(소급 없음)되고 10월은 수정된 값을 이어받는다(`effectiveMonth` 모델 Unit Test, Clock 이동 Test). (Src: FIN3 B5 · BS3 수정 시)
  - [x] AC08 [Loading] Given 조회 지연 When 본다 Then Header·기준 월은 유지되고 Summary 영역만 Skeleton이다. (Src: FIN3 State E)
  - [x] AC09 [Resp] Given Mobile When 본다 Then 남은 예산이 가장 크게, 예산/지출 2칸으로 세로 재구성되고 [예산 수정]은 Header 우측, Sheet는 Bottom이다. (Src: FIN3 Mobile M1)
  - [x] AC10 [Persist] Given 예산 설정 When 새로고침/월 변경(Clock) Then 값이 유지되고 카테고리별 예산·주간/연간·이월 UI는 존재하지 않는다. (Src: FIN3 B5 없음)
- Self Test: `npm run test -- budget` · `npm run test:e2e -- --grep "@4-2"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC10 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음 — 월 경계 적용 규칙.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck · lint · vitest 95/95 · build) · `npx playwright test --grep "@4-2|@G-01"` → 55 pass/2 skip (신규 @4-2 22 pass/2 skip: Mobile 전용 AC09 는 Desktop/Tablet skip) · `--grep "@4-1 |@4-3|@G-01"` 165 pass/3 skip → tests/e2e/fin42.spec.ts · tests/unit/budgets-repo.test.ts · impl c08bb4c
  - L2 Decision: Sheet = Overlay kind 'drawer'(≥768 오른쪽 / ≤767 하단). Reason: 4-3 과 동일한 Presentation. Affected: budget/openBudgetSheet.tsx
  - L2 Decision: 0 · 빈 값 오류는 입력을 건드린 뒤에만 표시(State A 신규 빈 값은 오류 없이 [저장] 비활성). Reason: FIN3 BS State A/B 구분. Affected: budget/BudgetSheet.tsx
  - L1: `budgetsRepo.setFrom(month, amount)` = `effectiveMonth` put(소급 없음). 쓰기 Fault target `budgets.write`. g01.spec 의 /finance/budget Placeholder 기대를 BudgetPage 로 갱신. 4-2 데이터는 useFinanceData(4-1 과 동일 Snapshot) 재사용.
  - QA FAIL BUG-REG-01 (Minor, 사용률 28% vs 29%) → fix 02d9eea: domain/budget.ts 정수 연산 `floor(spent*100/budget)` + vitest 1,000원 단위 전수. check PASS vitest 96/96.
  - Changed: modules/finance/budget/{BudgetPage,BudgetSheet,openBudgetSheet} · repositories/budgets.ts · app/router.tsx · tests

### DEV-4-5 — 예정 · 반복 결제
- Scope: `/finance/recurring` Page, 4-5-1 Sheet(신규/수정/삭제 확인 Modal 중첩), 다음 예정일 계산(말일 처리), 지난 결제 미기록, `[지출로 기록]` → 4-3 Prefill, 거래 상세 "반복 결제에서 생성됨", `getUpcomingPayments()` 선택자(알림/Dashboard 소비).
- Related Screen IDs: 4-5 · 4-5-1
- Source: FIN3 FIN-4-5(P1–P6, State A–C)·FIN-4-5-1(RS1–RS8, State A–B)·Mobile M3; IA5 §5 4-5/4-5-1 · "Modal 중첩 예외"; TD-A10.
- Dependencies: DEV-4-3
- Files/Modules: `src/modules/finance/recurring/**` · `src/domain/recurringPayments.ts` · `recurringRules` Repository
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/finance/recurring` When 본다 Then "‹ 가계부", 타이틀 "예정 · 반복 결제", 서브 "직접 등록한 반복 결제의 다음 예정일을 확인하세요.", [+ 반복 결제], 열(거래명 · 금액 · 다음 예정일 · 주기 · 카테고리·결제수단)과 각 Row의 [지출로 기록]이 있다. 정렬은 다음 예정일 가까운 순이며 지난 미기록이 가장 위. 안내문 "예정 결제는 자동으로 거래가 되지 않습니다. …"가 보인다. (Src: FIN3 P1–P3 P6)
  - [ ] AC02 [Boundary] Given 규칙(매주/매월/매년, 시작일) When 다음 예정일을 계산한다 Then 매주=시작일 요일 · 매월=시작일 일자 · 매년=시작일 월·일, 지정일이 없는 달은 말일(매월 31일 → 4/30, 평년 2/28, 윤년 2/29)이고 다음 달은 원래 지정일 기준이며 Rule 기준일은 변하지 않는다. 표기는 올해면 MM.DD (요일), 아니면 YYYY.MM.DD. (Unit Test) (Src: FIN3 P5 · RS7)
  - [ ] AC03 [Happy] Given 예정일이 지났고 기록하지 않은 회차 When 본다 Then "⚠ 지난 결제 · 미기록" 텍스트+굵은 날짜, [지출로 기록] 강조(색 단독 아님). 추적 시작은 max(시작일, 등록일)이고 한 Row에는 가장 이른 미기록 회차 1건만 나온다. (Src: FIN3 P3 · TD-A10)
  - [ ] AC04 [Happy] Given [지출로 기록] When 누른다 Then 4-3 New가 유형=지출 고정으로 열리고 거래명·금액·카테고리·결제수단·날짜(해당 회차 예정일)가 Prefill, 메모는 비어 있다. 저장 전까지 거래가 아니다. 취소하면 거래 생성 없음/회차 그대로. (Src: FIN3 P4 · State B)
  - [ ] AC05 [Happy] Given [지출로 기록] 저장 성공 When 4-5로 복귀한다 Then 해당 회차가 기록 완료되어 Row가 다음 예정일로 갱신되고, 생성된 거래 상세(4-1-1)에 "반복 결제에서 생성됨" 표시가 있다. 자동 거래 생성은 어떤 경우에도 일어나지 않는다. (Src: FIN3 P4 저장 후 · P6 · IA5 4-1-1 States)
  - [ ] AC06 [Happy] Given Row 클릭 / [+ 반복 결제] When 4-5-1을 연다 Then ≥768 오른쪽 Sheet / ≤767 하단 Sheet, 타이틀 "반복 결제 추가"(빈 값)/"반복 결제 수정"(Prefill), 필드 거래명* · 금액* · 카테고리* · 결제수단* · 반복 주기*(매주/매월/매년) · 시작일*, 선택 즉시 보조 텍스트("매월 1일마다 예정")가 있다. 매일·격주·Custom 주기 옵션은 없다. (Src: FIN3 RS1–RS7)
  - [ ] AC07 [Error] Given 필수 누락/금액 0 When [저장]한다 Then 4-3과 동일 규칙의 Inline 오류가 표시되고 저장되지 않는다. 성공하면 4-5로 복귀해 목록·다음 예정일이 갱신된다. (Src: FIN3 RS2–RS5 · RS8)
  - [ ] AC08 [Interaction] Given 수정 Mode When [삭제]를 누른다 Then Sheet 위에 확인 Modal("반복 결제를 삭제할까요?" / "'월세' 반복 규칙이 삭제되어 이후 예정 결제가 더 이상 표시되지 않습니다. 이미 기록한 거래는 유지됩니다.")이 뜨고 아래 Sheet는 Dimmed/비활성, Focus는 Modal 고정이다. [취소]는 Sheet 유지, [삭제]는 Rule 삭제 후 4-5로 복귀(Undo 없음), 이미 기록된 실제 거래는 남는다. 신규 Mode에는 [삭제]가 없다. (Src: FIN3 State B · RS8 · IA5 Modal 중첩 예외)
  - [ ] AC09 [Empty] Given 규칙 0개 When 본다 Then "등록된 반복 결제가 없습니다." / "월세 · 구독료처럼 반복되는 지출을 등록해 두면 예정일을 확인할 수 있습니다." + [+ 반복 결제]가 있고 구조는 유지된다. (Src: FIN3 State A)
  - [ ] AC10 [Loading] Given 조회 지연 When 본다 Then Header 유지, 목록 영역만 Skeleton. (Src: FIN3 State C)
  - [ ] AC11 [Resp] Given Mobile When 본다 Then Row는 2~3줄(거래명+금액 / 예정일·주기·카테고리 / [지출로 기록]), 4-5-1과 4-3은 Bottom Sheet이다. (Src: FIN3 Mobile M3)
  - [ ] AC12 [Boundary] Given 과거 시작일로 등록 / 매년 2/29 / 월 31일 규칙 When 계산한다 Then 등록일 이전 회차는 미기록 목록에 쌓이지 않고, 2/29는 평년 2/28로 처리된다. `getUpcomingPayments(today)`는 Rule당 1건과 합계를 반환한다(Unit Test). (Src: TD-A10 TD-A11)
  - [ ] AC13 [Persist] Given 규칙 추가·수정·삭제·기록 When 새로고침한다 Then 상태(다음 예정일 포함)가 유지된다. (Src: TD-D05)
- Self Test: `npm run test -- recurring-payments` · `npm run test:e2e -- --grep "@4-5"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC13 구현 · Command PASS · `getUpcomingPayments` 시그니처 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — 회차 추적(TD-A10)과 말일 규칙의 경계.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck · lint · vitest 111/111 · build) · `npx playwright test tests/e2e/fin45.spec.ts` → 34 pass/2 skip(Mobile 전용 skip) · `--grep "@4-1 |@4-3|@G-01|@4-2|@4-1-3"` 회귀 pass(g01 4-5 Placeholder 기대 → RecurringPage 로 갱신) → tests/unit/recurring-payments.test.ts · tests/e2e/fin45.spec.ts · impl 99a8a8f
  - `getUpcomingPayments(today?: string): Promise<{ items: ScheduledPayment[]; count: number; total: number }>` (src/platform/storage/repositories/recurringRules.ts) · 순수형 `upcomingPayments(rules, txs, today)` (src/domain/recurringPayments.ts). items = Rule당 1건(지난 미기록 + 오늘 이후 이번 달 말일까지, TD-A11), ScheduledPayment = {ruleId,title,amount,categoryId,method,freq,date,overdue}
  - L2 Decision: 회차 기록 판정 = Transaction.recurringRuleId+recurringOccurrence. [지출로 기록]은 openTransactionForm 에 `recurring:{ruleId,occurrence}` 옵션을 추가해 저장 거래에 남김(날짜를 바꿔 저장해도 해당 회차로 기록). Reason: TD §반복 결제 판정 기준 + 4-3 Prefill 계약 유지. Affected: forms/openTransactionForm.tsx · TransactionForm.tsx
  - L2 Decision: 반복 주기 초기 상태 = 미선택(필수 오류 "반복 주기를 선택해주세요."), 매월 29~31일 · 2/29 시작일은 보조 Text에 말일/평년 안내 추가. Reason: FIN3 RS6 State A는 선택 없음, RS7 말일 처리 안내. Affected: recurring/RecurringSheet.tsx · domain/recurringPayments.ts
  - L2 Decision: 거래 상세 "반복 결제에서 생성됨"은 '출처' 행으로 표시(규칙이 삭제돼도 유지). Affected: detail/TransactionDetail.tsx
  - L1: Sheet = Overlay 'drawer'(4-2와 동일), Desktop 표/Mobile 목록 분기, 삭제 확인 = openConfirm(alertdialog) 중첩, 'finance-recurring' Seed Fixture 추가(기준 2026-09-29), 읽기 Fault target `recurringRules.read`.
  - Changed: domain/recurringPayments · repositories/recurringRules · modules/finance/recurring/** · router · forms(recurring 옵션) · TransactionDetail · testFinanceFixtures · tests

### DEV-4-4 — 리포트
- Scope: `/finance/reports` View 전환, 기간(6/12개월), 월별 추이 SVG 막대 + 수치 표, 카테고리별 비중, State A–D, 항목 클릭 → 4-1 Filter.
- Related Screen IDs: 4-4
- Source: FIN3 FIN-4-4(R1–R7, State A–D)·Mobile M2; IA5 §5 4-4; TD-D13.
- Dependencies: DEV-4-1
- Files/Modules: `src/modules/finance/reports/**` · `src/ui/charts/**` · `src/domain/reports.ts`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/finance/reports` When 본다 Then "‹ 가계부", 타이틀 "리포트", 서브 "월별 수입 · 지출 흐름과 카테고리별 지출 비중", View [월별 추이](기본)/[카테고리별], 기간 [최근 6개월](기본)/[최근 12개월], "YYYY.MM ~ YYYY.MM · 이번 달 포함" 텍스트가 있고 기간은 두 View에 함께 적용된다. 직접 날짜 지정은 없다. (Src: FIN3 R1–R3)
  - [ ] AC02 [Happy] Given 월별 데이터 2개월 이상 When 월별 추이를 본다 Then 월마다 막대 2개(수입 = 채움 / 지출 = 빗금) + 범례 텍스트, 이번 달은 `*` 표시+점선+"* 9월 = 진행 중" 주석이 있다. 차트와 같은 값이 월별 수치(Mono)로 함께 제공된다. (Src: FIN3 R4 R5)
  - [ ] AC03 [Empty] Given 월별 데이터가 2개월 미만 / 기간 내 거래 0건 / 카테고리 View에서 수입만 있고 지출 0건 When 본다 Then 각각 "추이를 표시할 데이터가 부족합니다." + "거래가 쌓이면 월별 흐름을 확인할 수 있습니다." / "선택한 기간에 거래가 없습니다." + "최근 6개월 / 최근 12개월 중 다른 기간을 선택해 보세요." / "선택한 기간에 지출 내역이 없습니다." + "지출을 기록하면 카테고리별 비중을 확인할 수 있습니다."가 표시되고 Page 구조는 유지된다. (Src: FIN3 State A B D)
  - [ ] AC04 [Loading] Given 조회 지연 When 본다 Then Header·View·기간은 유지, Chart/목록만 Skeleton. (Src: FIN3 State C)
  - [ ] AC05 [Happy] Given 카테고리별 View When 본다 Then 선택 기간 내 지출만 금액 큰 순으로 카테고리·금액·비중(=카테고리 지출 ÷ 기간 총 지출)이 표시되고 "기간 내 총 지출 ₩…"이 있다. 수입은 포함되지 않는다. (Src: FIN3 R6)
  - [ ] AC06 [Nav] Given 카테고리 항목 When 클릭한다 Then `/finance`로 이동하며 카테고리 Filter=선택 항목 · 유형=지출 · 기간=리포트 기간(기간 직접 선택 Range)으로 필터되어 있다. (Src: FIN3 R7)
  - [ ] AC07 [Resp] Given Mobile When 본다 Then View/기간 Segmented가 전체 폭, Chart는 폭에 맞게 축소되고 월별 값 List(최근 월 위: `09월*  +3.5M  -1.24M`)가 함께 보이며 카테고리별은 1열 List(카테고리·금액·%)이다. (Src: FIN3 Mobile M2)
  - [ ] AC08 [Boundary] Given 12개월 / 연도 걸침 / 지출 0인 달 / 큰 값 When 본다 Then 월 라벨이 연도를 가로질러 올바르고 0인 달은 막대 없이 0으로 표시되며 금액 압축 표기(520k · 1.24M)가 올바르다. (Src: FIN3 R5 값 표기)
  - [ ] AC09 [A11y] Given 차트 When 스크린리더/색약 Then 수입/지출은 채움/빗금+범례 텍스트로 구분되고 수치 표로 동일 정보를 읽을 수 있다. AI 분석·추천·예측 UI는 없다. (Src: FIN3 R4 R6 "없음")
- Self Test: `npm run test -- reports` · `npm run test:e2e -- --grep "@4-4"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC09 구현 · Command PASS.
- Parallel Safe: No (package/공유 `ui/charts` 신설)
- Human Checkpoint: No
- Technical Risk: 낮음 — 월 경계, 빗금 패턴 접근성.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck·lint·vitest 116/116·build) · `npx playwright test --grep "@4-4"` → 24 pass (3 Viewport) · Ref: tests/e2e/fin44.spec.ts · tests/unit/reports.test.ts
  - L2 Decision: "월별 데이터 2개월 이상" = 거래가 있는 달 2개 이상(1개월 → State A, 0건 → State B). 기간 끝 = 이번 달 말일(4-1 Range to). 월 라벨 = "MM월", 기간 첫 달/1월만 "YYYY.MM월"로 연도 경계 표시. Reason: FIN3 R4 State A/B, R5 연도 걸침. Affected: domain/reports.ts · reports/ReportsPage.tsx
  - L1: 차트 = 자체 SVG(ui/charts/TrendChart, TD-D13) · View/기간 = URL query(view=category, range=12) · Fixture 추가 `finance-reports`(기준 2026-09-16) · `finance-reports-12`(기준 2026-02-10) · `finance-reports-income-only`
  - Changed: domain/reports · ui/charts/TrendChart · modules/finance/reports/ReportsPage · router · testFinanceFixtures · tests

### DEV-6-1 — 메모 · 할 일 목록 · 시트
- Scope: `/memo` Page(한 줄 입력 · 기간/상태 Filter · 정렬 · 카드 · 완료 영역 · State A–H), 6-2 Sheet(New/Detail/Edit/삭제/Dirty/저장 상태, 연결 Action 제외), Return Context, 오늘 할 일 선택자. 연결(일정/지출) 기능은 DEV-6-2.
- Related Screen IDs: 6-1 · 6-2
- Source: MEMO1 6-1(①~⑨, State A–H, Mobile)·6-2(S1–S12, State A–F)·진입/복귀 표; IA5 §5 6-1/6-2 · §11; DASH3 1-1-6/1-1-7; TD-A21.
- Dependencies: DEV-G-01
- Files/Modules: `src/modules/memo/**` · `src/domain/memoRules.ts` · `memos` Repository
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/memo` When 본다 Then 타이틀 "메모 · 할 일", 서브 "기록과 할 일을 한 목록에서 관리하세요.", [+ 길게 쓰기](→ 6-2 New), 한 줄 입력(placeholder "메모를 입력하고 Enter"), 기간(전체·오늘·이번 주)·상태(전체·미완료·완료) Filter, [필터 초기화]가 있다. memo/task Type Filter는 없다. (Src: MEMO1 ① ③ ④)
  - [ ] AC02 [Happy] Given 한 줄 입력 When 텍스트+Enter Then 순수 메모(할 일로 표시 OFF)로 저장되고 입력창이 비워지며 "저장됨 ✓"가 1~2초 표시된다(Toast 없음). 빈 값은 저장되지 않는다. (Src: MEMO1 ② )
  - [ ] AC03 [Boundary] Given 기간 Filter When 오늘/이번 주를 고른다 Then 기준일은 순수 메모=작성일 · 할 일(기한 있음)=기한 · 할 일(기한 없음)=작성일이고 이번 주는 설정 주 시작일을 따른다. 상태 Filter와 AND이며 미완료/완료 선택 시 순수 메모는 결과에서 빠진다. (Src: MEMO1 ③ ④ · TD-A21)
  - [ ] AC04 [Happy] Given Active List When 본다 Then 미완료 할 일 → 순수 메모 순으로, 각 그룹 안은 최신 작성순이며 완료 할 일은 Active에서 빠져 "▸ 완료 n개 보기" 접힘 영역(Desktop·Mobile 기본 접힘)으로 간다. 펼치면 "▾ 완료 n개 접기"와 ✓ 완료일 목록이 보인다. (Src: MEMO1 ⑤ ⑨ State D)
  - [ ] AC05 [Happy] Given 카드 When 본다 Then 할 일에만 Checkbox가 있고 본문 / 둘째 줄(설명 — 연결 정보는 DEV-6-2) / 셋째 줄(기한 "기한 오늘" · "기한 9/30 (화)")로 구성되며 정보가 없는 줄은 숨겨진다(Placeholder 없음). (Src: MEMO1 ⑥ ⑦ · TD-A15)
  - [ ] AC06 [Interaction] Given 할 일 카드 When Checkbox를 체크/해제한다 Then 완료/복원되고 완료일이 저장/해제되며 완료 영역으로/Active로 재배치된다. `오늘 할 일` 선택자(미완료 ∧ 기한=오늘)가 즉시 재계산된다. 카드 본문 클릭 → 6-2 Detail(체크는 클릭이 아님). (Src: MEMO1 ⑥ ⑨ · 오늘 할 일 KPI)
  - [ ] AC07 [Empty] Given 상태별 When 0건이다 Then 전체 0건 → "아직 작성한 메모가 없습니다." + 한 줄 입력 유지 + [+ 길게 쓰기] / 기간=오늘·이번 주 0건 → "오늘의 메모나 할 일이 없습니다." / "이번 주 메모나 할 일이 없습니다." / 상태 Filter 적용 후 0건 → "조건에 맞는 메모나 할 일이 없습니다." + [필터 초기화](기간·상태 모두 전체). 판단 순서는 전체 0건 → 기간 → 상태. (Src: MEMO1 State E F G)
  - [ ] AC08 [Nav] Given `/memo?ctx=due-today` When 연다 Then 상단에 조건 칩("오늘 기한 할 일 · n")과 [해제]가 있고 목록은 기한=오늘인 미완료 할 일만 보이며 n은 `오늘 할 일` 선택자 값과 같다. [해제]하면 일반 목록이 된다. (Src: MEMO1 State A · IA5 §6)
  - [ ] AC09 [Happy] Given 6-2 New When 연다 Then 타이틀 "메모 작성", 필드 순서 본문* → 설명 → 할 일로 표시(기본 OFF) → 기한(ON일 때만, 선택, 날짜만) → 연결된 항목 → [취소] [저장]이다. 한 줄 입력에서 열면 본문 Prefill. (Src: MEMO1 S1–S5 · State A B)
  - [ ] AC10 [Error] Given 본문 비움 When [저장]한다 Then 본문 아래 "내용을 입력해주세요."가 표시된다. 저장 중 [저장 중...]+Disabled, 실패 시 Sheet·입력값 유지 + 버튼 위 "메모를 저장하지 못했습니다. 다시 시도해주세요." + [다시 시도]. (Src: MEMO1 State E · S10)
  - [ ] AC11 [Happy] Given 저장 성공 When 끝난다 Then New는 호출 Context로, Edit는 6-2 Detail로 복귀하고 Success Toast는 없다. 목록·카드·KPI가 갱신된다. Return Context: 6-1 [+ 길게 쓰기]/카드 → 6-1 · Dashboard/빠른 등록 → 호출 Page. (Src: MEMO1 S10 · 진입·복귀 표)
  - [ ] AC12 [Happy] Given Detail When 본다 Then 보기 전용이며 본문 · 설명("설명 없음") · 할 일로 표시(ON·미완료 / OFF·순수 메모) · 기한(할 일만) · 연결된 항목("연결된 항목 없음")과 [수정][삭제]가 있다. [수정]은 같은 Sheet에서 Edit(타이틀 "메모 수정"). (Src: MEMO1 6-2 Detail · State C)
  - [ ] AC13 [Boundary] Given 할 일 ON→OFF 후 저장 / OFF→ON When 확인한다 Then ON→OFF는 완료 상태·완료일·기한이 해제되고(저장 시 확정), 다시 ON이면 미완료·기한 없음으로 시작한다. (Src: MEMO1 S4 · State F)
  - [ ] AC14 [Interaction] Given New/Edit에서 변경이 있음 When ✕ / ESC / Backdrop / [취소] / 다른 Page 이동 Then "변경사항이 저장되지 않았습니다." / "수정한 내용을 저장하지 않고 나갈까요?" + [계속 수정][저장하지 않고 나가기]가 나오고 변경이 없으면 즉시 닫힌다(Dirty = 초기값과 비교). (Src: MEMO1 S11)
  - [ ] AC15 [Interaction] Given Detail [삭제] When 누른다 Then "이 메모를 삭제할까요?" / "연결된 일정과 거래는 삭제되지 않습니다." [취소][삭제]가 나오고, 삭제하면 Sheet가 닫히며 호출 Context로 복귀해 Toast "메모가 삭제되었습니다." + [되돌리기]가 5초 표시된다. 되돌리기로 복원된다. (Src: MEMO1 S12 · State H)
  - [ ] AC16 [Resp] Given Mobile(≤480) When 본다 Then 기간·상태 Filter가 모두 노출되고 카드 순서는 본문 → 설명/연결 → 기한, Checkbox는 할 일에만, 완료 영역은 기본 접힘이다. 6-2는 Sheet로 열린다. (Src: MEMO1 Mobile)
  - [ ] AC17 [Persist] Given 메모/체크/삭제 When 새로고침한다 Then 상태가 유지된다. Filter는 URL Query(`period,status,ctx`)로 복원된다. (Src: IA5 §9)
  - [ ] AC18 [Boundary] Given 자정 경계(Clock 23:59→00:00) · 과거 기한 · 매우 긴 본문 · 한글 IME 조합 중 Enter When 사용한다 Then 오늘 판정이 바뀌고(KPI 선택자 재계산), 긴 본문은 카드에서 말줄임, IME 조합 중 Enter는 저장하지 않는다. (Src: MEMO1 오늘 할 일 KPI · TD R8)
  - [ ] AC19 [Scope] Given v1 When 화면을 본다 Then 시간 입력·반복 할 일·알림·우선순위·태그·휴지통·Archive·첨부·공유 UI는 없다. (Src: MEMO1 범위 밖)
- Self Test: `npm run test -- memo-rules memo` · `npm run test:e2e -- --grep "@6-1"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC19 구현 · Command PASS · `openMemoSheet()` 공개 API와 `countDueTodayOpenTasks` 선택자 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — 기간 기준일 규칙, Dirty/Return Context 조합.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck·lint·vitest 127/127·build) · `npx playwright test --grep "@6-1"` → 63 pass (3 Viewport × 21) · `--grep "@G-01"` → pass · Ref: tests/e2e/memo61.spec.ts · tests/unit/memo-rules.test.ts
  - 공개 API: `openMemoSheet({mode:'new',body?,onSaved?,returnTo?} | {mode:'detail',memoId})` · `countDueTodayOpenTasks(memos, today)` (`modules/memo/index.ts`, 구현 `domain/memoRules.ts`)
  - L2 Decision: 6-2 = `modal` kind(Desktop Modal+Backdrop / Mobile 전체높이 Sheet), Detail↔Edit는 같은 Overlay 내 전환. Reason: AC14 Backdrop 닫기·MEMO1 S1 "하나의 Sheet". Affected: modules/memo/openMemoSheet · MemoSheet
  - L2 Decision: `ctx=due-today`는 기간·상태 Filter를 대체(칩 n = 선택자 값), 기간/상태를 고르면 ctx 해제. 완료 영역은 Status=완료에서도 기본 접힘 유지(AC04). 한 줄 입력 Prefill = [+ 길게 쓰기]가 입력창 텍스트를 본문으로 전달, 저장 성공 시 입력 비움. Edit에서 Discard(✕/ESC 포함) = Detail 복귀, 변경 없는 ✕ = 완전 닫기. Affected: MemoPage · MemoSheet
  - L1: createdAt/doneAt = 로컬 시각 문자열(`YYYY-MM-DDTHH:mm:ss.SSS`, Z 없음 → 기간 판정이 TimeZone 무관) · 연결(일정/거래) 표시는 "연결됨" 텍스트 최소 표기(Row·열기는 DEV-6-2) · Fixture `memo-basic`(기준 2026-09-16)/`memo-notes-only` · `memos.read/write` fault target · g01.spec의 /memo, /finance/reports 라우트 기대값 갱신(기존 4-4 누락분 보정)
  - 다른 Page 이동 Unsaved: Modal Backdrop이 Sidebar/Nav를 가려 Sheet가 열린 동안 이동 불가(브라우저 뒤로가기는 Sheet 유지)
  - Fix (311e26e): BUG-6-1-01 [필터 초기화] 항상 노출 · BUG-6-1-02 완료일 "완료 9/15" · BUG-6-1-03 `useBlocker`로 Unsaved New/Edit 시 Page 이동·브라우저 Back에 S11 확인(위 "다른 Page 이동" 기록 정정). e2e Back 케이스는 Mobile skip(하단 Nav에 메모 링크 없음)
  - Changed: domain/memoRules · repositories/memos · modules/memo/** · router · testHooks/testMemoFixtures · tests

### DEV-6-2 — 메모 ↔ 일정/거래 연결
- Scope: `[일정으로]` `[지출로]` `[지출 열기]` 카드 바로가기, 6-2 Edit의 만들기·연결 해제·기존 항목 연결(6-2-1 Modal/Sheet), 연결 한도·삭제된 원본·역방향 표시(2-4 · 4-1-1의 "연결된 메모"), Memo 삭제/Undo 시 Link 처리.
- Related Screen IDs: 6-2 · 6-2-1 (+ 2-4 · 4-1-1의 연결 줄)
- Source: MEMO1 6-1 ⑥⑦⑧·6-2(S6 S8 S9, State D)·6-2-1(C1–C5, State A–D)·진입·복귀; CAL2 2-4 ⑥; FIN3 D13; IA5 §7 §9; TD §11.2.
- Dependencies: DEV-6-1, DEV-2-3, DEV-4-3, DEV-4-1
- Files/Modules: `src/modules/memo/links/**` · `memos` Repository(link 필드) · `calendar/detail` `finance/detail`의 연결 줄 컴포넌트
- Acceptance Criteria:
  - [x] AC01 [Happy] Given 6-1 카드 [일정으로] When 누른다 Then 2-3 Add가 제목=메모 본문 Prefill, 날짜는 비어 있음(사용자 선택), "메모에서 만든 일정입니다 — 저장 후 메모(6-2)로 돌아갑니다" 안내와 함께 열린다. 저장 성공 시에만 메모↔일정 Link가 생기고 6-1(또는 호출한 6-2)로 복귀해 "연결됨"이 보인다. 취소하면 일정도 Link도 생기지 않는다. (Src: MEMO1 ⑥ S8 · CAL2 2-3 ⑨)
  - [x] AC02 [Happy] Given 카드/Edit [지출로] When 누른다 Then 4-3 New가 유형=지출, 메모 필드=본문 Prefill로 열린다. 저장 성공 시에만 거래↔메모 Link가 확정되어 호출 메모 Context로 복귀하고 "거래 연결 · 이름 −₩금액"이 보인다. 취소 시 생성·연결 없음. (Src: MEMO1 ⑥ S8 · FIN3 진입·복귀)
  - [x] AC03 [Boundary] Given 이미 일정 1 / 거래 1 연결 When 본다 Then 해당 종류의 [일정으로]/[지출로]·만들기 버튼은 비활성이다(연결 한도 1). 저장된 적 없는 New 메모에서는 [일정으로 만들기]·[지출로 만들기]가 비활성(먼저 저장). (Src: MEMO1 ⑥ S8 비활성)
  - [x] AC04 [Interaction] Given Edit에 Dirty 변경이 있음 When 만들기 Action을 누른다 Then Unsaved 확인(S11)이 먼저 나온다. [저장하지 않고 나가기] → 변경 폐기 후 만들기 Flow, 이때 Prefill은 마지막 저장값이다. (Src: MEMO1 S8 Dirty · S11)
  - [x] AC05 [Happy] Given Edit [기존 항목 연결] When 누른다 Then 6-2-1이 ≥768 중앙 Modal / ≤767 Bottom Sheet로 열리고 6-2는 숨겨진다(입력값 유지, Popup 중첩 없음). 탭 [일정][거래], 검색(일정 제목 / 거래명 부분 일치), 일정 Row=제목+날짜·시간, 거래 Row=거래명+금액+날짜, "현재 연결: …" 안내가 있다. (Src: MEMO1 6-2-1 C1–C5)
  - [x] AC06 [Interaction] Given 6-2-1 Row When 선택한다 Then 6-2로 복귀하며 연결 항목이 즉시 표시되고(Dirty) [저장] 시 확정된다. ✕/ESC/Backdrop은 선택 없이 6-2로 복귀. (Src: MEMO1 C4 · 진입·복귀)
  - [x] AC07 [Boundary] Given 이미 연결된 항목 / 종류 한도 도달 / 검색 결과 없음 When 6-2-1을 본다 Then 이미 이 메모에 연결된 Row는 "연결됨" 비활성, 한도 도달 시 "현재 연결: 9/18 치과 진료" + "일정은 1개만 연결할 수 있습니다. 기존 연결을 해제한 후 선택해주세요." + 다른 Row 선택 제한(다른 종류 탭은 계속 선택 가능), 결과 없음 → "검색 결과가 없습니다."(검색어 유지, 다른 Tab 영향 없음). (Src: MEMO1 State B C D)
  - [x] AC08 [Happy] Given Detail 연결된 항목 When 본다 Then 일정 Row(제목 · 날짜 · [열기]→2-4)와 거래 Row(거래명 · −₩금액 · 날짜 · [열기]→4-1-1)가 구분되어 있고 연결 Action은 Edit에서만 가능하다. [열기]로 간 뒤 닫으면 6-2 Detail로 복귀한다. (Src: MEMO1 S6 · 진입·복귀)
  - [x] AC09 [Interaction] Given Edit [연결 해제] When 누른다 Then 화면에서 즉시 해제되고(Dirty) [저장] 시 Link만 제거되며 일정·거래·메모 원본은 유지된다(별도 확인·Undo 없음). (Src: MEMO1 S9)
  - [x] AC10 [Boundary] Given 연결 원본이 삭제됨 When 메모를 본다 Then Row는 Disabled "삭제된 일정"/"삭제된 거래"로 유지되고 [열기]가 없으며 Edit에서 [연결 해제]만 가능하다(조용히 숨기지 않음). 원본 삭제를 Undo하면 정상 Row로 돌아온다. (Src: MEMO1 S6 S9 State D)
  - [x] AC11 [Happy] Given 일정 상세(2-4) / 거래 상세(4-1-1)에 연결된 메모가 있음 When 본다 Then "연결된 메모 · “제목” 열기 →" 줄이 있고 [열기]는 6-2 Detail을 연다(닫으면 2-4/4-1-1 복귀). 메모가 삭제되었으면 "삭제된 메모"로 비활성이며 연결 메모가 없으면 줄 자체가 없다. (Src: CAL2 2-4 ⑥ · FIN3 D13 · MEMO1 진입·복귀)
  - [x] AC12 [Happy] Given 연결 있는 카드 When 6-1을 본다 Then 둘째 줄은 설명이 있으면 설명, 없으면 "일정 연결 · 9/18 (목) 치과 진료" / "거래 연결 · 스타벅스 −₩5,500"이고, 거래 연결이 있으면 [지출 열기](→ `/finance?tx=<id>` 4-1-1 selected)가 표시된다. (Src: MEMO1 ⑥ ⑧ · TD-A15)
  - [x] AC13 [Interaction] Given 메모 삭제 When 확정/Undo한다 Then Link가 함께 삭제 상태가 되고 일정·거래 원본은 유지되며, 5초 Undo 시 메모와 연결관계가 함께 복원된다. (Src: MEMO1 State H S12)
  - [x] AC14 [Resp] Given Mobile When 사용한다 Then 6-2-1은 Bottom Sheet이고 만들기 흐름은 Sheet 간 복귀 규칙(6-2 숨김→복귀)을 따른다. (Src: MEMO1 ≤767)
- Self Test: `npm run test -- memo-links` · `npm run test:e2e -- --grep "@6-2"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC14 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 높음 — Unit 간 Return Context(6-2 ↔ 2-3/4-3/2-4/4-1-1)와 Dirty/Prefill, 원본 삭제 후 참조.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck·lint·vitest 133/133·build) · `npx playwright test --grep "@6-2"` → 39 pass (3 Viewport × 13) · 회귀 `@6-1|@G-01|@4-1|@2-3|@4-3|@4-2|@4-5|@2-1` → 240 pass/14 skip(기존) · Ref: tests/e2e/memo62.spec.ts · tests/unit/memo-links.test.ts
  - 공개 API(추가): `LinkedMemoLines({kind,id})`(modules/memo/links, 2-4/4-1-1 연결 줄) · `createLinked(kind,memo,onDone)` · `openEventForm/openTransactionForm`의 `onClosed` · `openEventForm`의 `title/emptyDate/notice` · `openEventDetail`의 `onClosed` · `platform/returnContext`(6-2 [열기]→4-1-1 복귀)
  - L2 Decision: 거래 삭제 시 메모 Link 유지 (DEV-4-1 `transactionsRepo.remove`의 Link 해제 제거). Reason: MEMO1 State D / AC10 "삭제된 거래 Row 유지·Undo 시 정상 복귀"와 TD §11.2 "원본 삭제 시 Link는 남긴다"가 TD-D16 구 문구(Undo Snapshot에 연결 포함)보다 우선. Affected: platform/storage/repositories/transactions · tests/unit/transactions-repo.test.ts
  - L2 Decision: AC11 "삭제된 메모" 비활성 줄은 도달 불가(메모 삭제 = 레코드 삭제 = Link 소멸, 역방향 조회 결과 없음 → 줄 없음). Undo 시 줄이 복원된다. Reason: TD §11.2 "Memo 삭제 = Link 제거". Affected: modules/memo/links/LinkedMemoLines
  - L2 Decision: 카드 둘째 줄은 설명 우선, 설명이 없고 일정+거래 모두 연결이면 두 줄로 모두 표시(정보 숨김 방지). 완료 영역 행에는 바로가기 버튼 없음(Wireframe ⑨). Affected: MemoCard
  - Fix (a1ca1b7): BUG-6-2-01 메모 삭제 후 5초 Undo 동안 2-4/4-1-1 연결 줄에 비활성 "삭제된 메모"(modules/memo/links/deletedMemos) · L2 Decision 정정: 이전 "도달 불가" 기록 대체 · e2e 42 pass · check PASS(133)
  - L1: 6-2 ↔ 2-4/4-1-1는 `hidesBelow`로 아래 상세를 숨기고 닫으면 그대로 복귀 · 6-2 Detail [열기]→2-4는 닫으면 6-2 복귀(`onClosed`), →4-1-1은 `/finance?tx=` 이동 + returnContext · 만들기 후 복귀는 6-2 Detail(연결됨 확인) · 6-2-1 정렬 = 날짜 최신순 · Fixture `memo-links`

### DEV-3-1 — 메일 받은편지함 · 상세 · Provider 경계
- Scope: `/mail` + 3-2 Modal/Sheet, `MailProvider` 인터페이스/NullProvider/MockProvider, 표시 범위 규칙(`mailVisibility`), Gmail 상태 Chip, 모든 State(A–I), Mobile, `VITE_MAIL_PROVIDER`/Test Hook. Gmail API/OAuth/Sync 구현 금지.
- Related Screen IDs: 3-1 · 3-2
- Source: MAIL1 3-1(1~11, State A–I)·3-2(D1–D7, State A–D)·Mobile·R; IA5 §5 3-1/3-2 · §1 외부 연동; TD-D09 TD §10; TD-A06 TD-A18.
- Dependencies: DEV-G-01
- Files/Modules: `src/integrations/mail/**` · `src/domain/mailVisibility.ts` · `src/modules/mail/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/mail` (Mock 연결됨) When 본다 Then 타이틀 "메일", 설명 "안 읽은 메일과 최근 7일 동안 읽은 메일이 표시됩니다.", Gmail 상태 Chip, Filter [전체](기본)[안 읽음][읽음], 건수 "N건 · 안 읽음 n"(전체), 하단 범위 안내 "7일이 지난 읽은 메일은 이 목록에서만 제외됩니다. Gmail 원본은 삭제되지 않습니다."가 있다. 메일 전용 검색은 없다. (Src: MAIL1 ① ③ ⑪)
  - [ ] AC02 [Boundary] Given 오늘=2026-09-30 When 가시성 규칙을 적용한다 Then 안 읽음은 기간 제한 없이 표시(20일 전 안 읽음 = 표시), 읽음은 수신일 기준 최근 7일만(20일 전 읽음 = 표시 안 함, 3일 전 읽음 = 표시), 전체 = 안 읽음 전체 ∪ 최근 7일 읽음, 읽음 Filter = 최근 7일 읽음만이다. 정렬은 수신 최신순이고 안 읽음을 상단으로 고정하지 않는다. (Unit Test, 7일 경계 포함) (Src: MAIL1 표시 범위·④·예시 표)
  - [ ] AC03 [Happy] Given Row When 본다 Then 상태(안 읽음 ● + Bold / 읽음 ○ + 일반·회색, 색 단독 구분 아님), 발신자(1줄 말줄임), 제목(1줄 말줄임), 첨부 있을 때만 📎, 수신 시각(오늘 "오늘 HH:MM", 그 외 "MM.DD")이 있다. (Src: MAIL1 ④–⑩)
  - [ ] AC04 [Happy] Given Row When 클릭한다 Then 3-2가 ≥768 중앙 Modal / ≤767 Full-height Sheet로 열리고 배경 3-1(Filter·스크롤)이 유지된다. 제목(줄바꿈 허용) · 상태(● 안 읽음 / ○ 읽음 텍스트) · 발신자명+주소 · "YYYY.MM.DD (요일) HH:MM" · 첨부 있으면 "첨부파일 있음 · Gmail에서 확인"(없으면 줄 숨김) · 본문(긴 본문은 Modal 내부 Scroll) · [닫기] · [Gmail에서 열기 ↗]. 답장·전달·삭제·보관·별표·Label·첨부 다운로드는 없다. (Src: MAIL1 3-2 D1–D7)
  - [ ] AC05 [Interaction] Given 3-2 When 상세를 열고 닫는다 Then 읽음/안 읽음 상태는 바뀌지 않는다([읽음으로 표시] Action 없음). ✕/ESC/Backdrop/[닫기]는 호출 Context(Filter 유지)로 복귀. [Gmail에서 열기 ↗]는 새 탭(`target=_blank`, `rel="noopener noreferrer"`)이며 URL은 `provider.buildOpenUrl(id)`가 만든다. (Src: MAIL1 D1 D7)
  - [ ] AC06 [Empty] Given 미연동 When 3-1을 본다 Then Filter는 보이되 목록 대신 "Gmail이 연결되어 있지 않습니다" / "Gmail을 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다." + [Gmail 연결](→ `/settings/integrations`)이 표시되고 새 연결 전용 Page는 없다. 기본(운영) 빌드는 NullProvider라 이 State다. (Src: MAIL1 State C · TD-D09)
  - [ ] AC07 [Empty] Given 연결됨이지만 목록이 비어 있음 When 본다 Then 전체 → "표시할 메일이 없습니다." + 설명, 안 읽음 → "안 읽은 메일이 없습니다.", 읽음 → "최근 7일 동안 읽은 메일이 없습니다."가 Filter별로 표시된다. (Src: MAIL1 State D E F)
  - [ ] AC08 [Loading] Given 로딩 When 본다 Then Page Header·Filter는 유지되고 목록 영역만 Skeleton이다. 3-2 본문 로딩은 Modal·Header·메타 유지, 본문 영역만 Skeleton. 전체 화면 Loading/Error Page는 없다. (Src: MAIL1 State G · 3-2 C)
  - [ ] AC09 [Error] Given Mock 오류 When 본다 Then 목록에 "⚠ 메일을 불러오지 못했습니다." + [다시 시도]가 표시되고 Page 구조는 유지된다. 3-2 본문 오류는 "⚠ 메일 본문을 불러오지 못했습니다." + [다시 시도]이고 [Gmail에서 열기 ↗]는 계속 제공된다. (Src: MAIL1 State H · 3-2 D)
  - [ ] AC10 [Happy] Given Gmail 상태 4종 When Chip을 본다 Then ○ Gmail · 미연동 / ● Gmail · 연결됨 / ↻ Gmail · 동기화 중 / ⚠ Gmail · 연동 오류가 아이콘 모양+텍스트로 표시되고(색 단독 X) 클릭하면 `/settings/integrations`로 이동한다. 동기화 중은 목록 Loading과, 오류는 Error State와 함께 쓸 수 있다. (Src: MAIL1 State I)
  - [ ] AC11 [Boundary] Given 코드/번들 When 검사한다 Then UI는 `MailProvider` 인터페이스만 import하고 Gmail API · OAuth · googleapis · historyId · Webhook 코드와 외부 네트워크 호출이 0건이며(운영 빌드 grep), MockProvider는 `VITE_MAIL_PROVIDER=mock` 또는 Test Hook일 때만 활성이다. Provider 계약 Test(상태 전이·오류 전파)가 PASS한다. (Src: IA5 §1 · MAIL1 기술 설계(이후) · TD-D09)
  - [ ] AC12 [Boundary] Given 본문에 `<script>`/HTML 태그가 포함된 메일 When 상세를 연다 Then 태그는 해석되지 않고 문자 그대로 표시되며 스크립트가 실행되지 않는다(Plain Text 렌더). (Src: MAIL1 D6 HTML Mail = Integration 단계 · TD §13.3)
  - [ ] AC13 [Resp] Given Mobile When 본다 Then Row는 1행(상태+발신자+시각) · 2행(제목 최대 2줄) · 3행(📎 있을 때만), Filter는 전체 폭 Segmented, Header에 "메일"+Chip이다. 메일 진입은 더보기/Dashboard. (Src: MAIL1 Mobile M1)
  - [ ] AC14 [Nav] Given `/mail?filter=unread` / `all` / `read` When 연다 Then 해당 Filter가 선택되어 열리고 새로고침해도 유지된다. 잘못된 값은 전체로 Fallback. (Src: IA5 §6 · MAIL1 State A)
  - [ ] AC15 [Boundary] Given 자정 직전/직후 수신 · 긴 제목/발신자 · 첨부 없음 · 7일 경계(정확히 7일 전) When 표시한다 Then "오늘 HH:MM" vs "MM.DD" 전환이 Clock 기준으로 정확하고 7일 경계 규칙이 AC02와 일치한다. (Src: MAIL1 ⑧ 수신 시각)
- Self Test: `npm run test -- mailVisibility mail-provider mail` · `npm run test:e2e -- --grep "@3-1"`(`VITE_MAIL_PROVIDER=mock` 또는 `__myerp.mail.setState`)
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build` + `grep -rE "googleapis|oauth2|historyId" dist` (0건)
- QA Handoff 조건: AC01–AC15 구현 · Command PASS · Mock 상태 전환 방법(`__myerp.mail`)과 Fixture 이름 기재.
- Parallel Safe: Yes — `src/modules/mail/**`·`src/integrations/mail/**`만 수정, 공유 Component/Data Model/Dependency/State 변경 없음(Provider 싱글톤은 신규 파일). 단 현재 dev-lead 실행은 Unit당 동기 순차 호출이므로 순차 실행해도 무방.
- Human Checkpoint: No
- Technical Risk: 중간 — "연동 없는 연동 UI" 경계 유지(Mock이 운영에 새지 않게). 7일 경계/시간 표기.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck·lint·vitest 146/146·build) · `npx playwright test --grep "@3-1"` → 28 pass/2 skip(Mobile 전용 1 × Desktop/Tablet) · `@G-01` 30 pass · `grep -rE "googleapis|oauth2|historyId" dist` → 0건, dist에 Mock/Test Hook chunk 없음 · Ref: tests/e2e/mail31.spec.ts · tests/unit/mailVisibility.test.ts · tests/unit/mail-provider.test.ts
  - QA Handoff: Mock 제어 = `__myerp.mail.setState({connection:'disconnected'|'connected'|'syncing'|'error', fixture:'mail-basic'|'mail-empty'|'mail-unread-only'|'mail-read-only', listError, bodyError, delayMs})` · `__myerp.mail.reset()`(NullProvider 복귀) · 기준 시각 `setNow('2026-09-30T12:00')` · 기본(Hook 없음) = NullProvider(AC06) · Mock 상태는 localStorage `myerp.dev.mailMock.v1`로 새로고침 유지
  - 공개 API: `getMailProvider()/setMailProvider()/subscribeMailChanges()/initMailProvider()`(integrations/mail) · `visibleMails/formatListTime/formatDetailTime/parseMailFilter`(domain/mailVisibility) · `openMailDetail(mail, returnTo)`(modules/mail) · `useMailState()/useMailList()`
  - L2 Decision: 읽음 7일 경계 = 수신 날짜(로컬) >= 오늘-7일 → 정확히 7일 전 표시, 8일 전 제외. Reason: Wireframe에 경계 포함 여부 명시 없음, AC02/AC15가 경계 일치만 요구 · 사용자 데이터를 덜 숨기는 쪽. Affected: domain/mailVisibility
  - L1: 3-2 Overlay는 `tall`(Mobile Full-height Sheet) · 상세 진입 시 목록 요약으로 Header/메타를 즉시 표시하고 본문·발신자 주소만 Skeleton · 전체 Filter에서만 "N건 · 안 읽음 n", 그 외 "N건" · 동기화 중(connection=syncing)은 목록 Loading, 연동 오류는 목록 Error
  - 기존 e2e 보정: tests/e2e/g01.spec.ts `/mail`은 더 이상 Placeholder가 아님

### DEV-5-1 — 설정 › 연동 · 해제 확인 · Sidebar 연동 박스
- Scope: `/settings/integrations` Page(Gmail Card 4 State, Google Calendar Phase 2 Card), 5-1-1 해제 확인 Modal/Sheet, Sidebar 연동 박스 State 반영, Provider 구독 연동.
- Related Screen IDs: 5-1 · 5-1-1
- Source: SET1 5-1(S1–S6, State A–C)·5-1-1(X1–X3)·Mobile M1 M2; IA5 §5 5-1/5-1-1; DASH3 사이드바; TD-A06 TD-A23.
- Dependencies: DEV-3-1
- Files/Modules: `src/modules/settings/integrations/**` · `src/app/shell/IntegrationBox`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/settings/integrations` When 본다 Then 타이틀 "설정", 서브 "연동 상태와 공통 환경, 데이터 백업을 관리합니다.", 탭 [연동](기본)[일반][데이터 관리], Gmail Card(상태 Chip 포함)와 Google Calendar Card가 있다. (Src: SET1 S1–S3)
  - [ ] AC02 [Happy] Given Gmail 상태별 When Card를 본다 Then 미연동 = ○ "Gmail · 미연동" + "Gmail을 연결하면 최근 메일과 안 읽은 메일을 메일(3-1)에서 확인할 수 있습니다." + [연결](강조) / 연결됨 = ● + 계정 문구 + [메일 보기 →](→ `/mail`) + [연결 해제] / 동기화 중 = ↻ + "메일을 불러오는 중입니다." + [연결 해제] 비활성 / 연동 오류 = ⚠ + "인증이 만료되었거나 오류가 발생했습니다. 다시 인증해 주세요." + [재인증](강조). 상태 Chip은 3-1 Header와 같은 체계(아이콘+텍스트)다. (Src: SET1 S4 S5 State A–C)
  - [ ] AC03 [Happy] Given Google Calendar Card When 본다 Then "◇ Phase 2 예정"과 "Google Calendar 연동은 이후 단계에서 제공됩니다. 현재 캘린더는 MY.ERP 일정만 표시합니다."만 있고 [연결] 버튼 등 연결 가능한 것처럼 보이는 요소가 없다. (Src: SET1 S6 · CAL2 D16)
  - [ ] AC04 [Interaction] Given 연결됨 When [연결 해제]를 누른다 Then 5-1-1이 ≥768 중앙 Modal / ≤767 Bottom Sheet로 열리고 "Gmail 연결을 해제할까요?" / "해제하면 MY.ERP에서 메일을 더 이상 불러오지 않습니다." / "Gmail의 원본 메일은 삭제되지 않습니다. 다시 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다." + [취소][연결 해제]가 있다. 원본이 삭제되는 것처럼 표현하지 않는다. (Src: SET1 X1–X3)
  - [ ] AC05 [Happy] Given 5-1-1 When [취소] / [연결 해제] Then 취소 = 변경 없이 5-1 복귀, 확정 = `provider.disconnect()` 후 5-1이 "미연동"이 되고 3-1이 미연동 State, (Dashboard KPI "연동 필요"는 DEV-1-1에서 확인)로 바뀐다. (Src: SET1 X3)
  - [ ] AC06 [Interaction] Given [연결] / [재인증] When 누른다 Then `provider.connect()` / `reauthenticate()`가 호출된다. NullProvider(운영 기본)에서는 상태가 변하지 않고 새로운 안내 문구를 만들지 않는다. MockProvider에서는 State가 전이되어 Card·3-1 Chip·Sidebar 박스가 실시간 갱신된다. (Src: SET1 S5 · TD-A06)
  - [ ] AC07 [Happy] Given Sidebar 연동 박스 When Gmail 상태가 바뀐다 Then 박스가 상태 문구(연결됨/동기화 중/연동 오류, 미연동은 "연동 예정")를 반영하고 Google 캘린더 줄은 항상 "Phase 2 예정"(버튼 아님)이며 클릭 시 `/settings/integrations`로 이동한다. (Src: DASH3 사이드바 · TD-A23)
  - [ ] AC08 [Resp] Given Mobile When 본다 Then 서비스별 Card가 세로 배치, Chip 우측, Action 전체 폭 버튼, 설정 탭은 상단 전체 폭이다. 진입은 더보기 › 설정(연동 상태 항목 포함). (Src: SET1 M1 M2)
  - [ ] AC09 [Boundary] Given 상태 전이 Matrix(미연동→연결됨→동기화 중→오류→미연동) When Provider를 구동한다 Then 각 State의 Action 활성/비활성 조합이 AC02와 일치하고 동기화 중에는 [연결 해제]가 눌리지 않는다. (Src: SET1 S5)
- Self Test: `npm run test -- integrations` · `npm run test:e2e -- --grep "@5-1"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC09 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음 — Provider 구독/상태 매트릭스.
- Evidence: `npm run check` -> exit 0 (vitest 148/148, build OK) · `test:e2e --grep @5-1` 20 pass/4 skip · `@G-01` 30/30 · Level1: IntegrationBox를 shell/로 분리, CHIP export 재사용, 설정 헤더(타이틀/서브)를 SettingsLayout에 배치, pages.tsx는 포맷터가 따옴표를 바꿈(기능 무관)

### DEV-5-2 — 설정 › 일반 (주 시작일)
- Scope: `/settings/general`의 주 시작일 1개 설정, 즉시 저장, Calendar 요일 순서/이번 주 반영.
- Related Screen IDs: 5-2
- Source: SET1 5-2(G1–G3); IA5 §5 5-2 · IA07 · ST3 ST4; CAL2 요일 헤더.
- Dependencies: DEV-2-1
- Files/Modules: `src/modules/settings/general/**` · settings store
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/settings/general` When 본다 Then "주 시작일" 설명 "캘린더 월 보기의 요일 순서에 적용됩니다."와 [월요일](기본)/[일요일] 단일 선택이 있다. (Src: SET1 G1 G2)
  - [ ] AC02 [Interaction] Given 값 변경 When 선택한다 Then 즉시 저장되고 "저장됨 ✓"가 1~2초 표시되며 저장 버튼은 없다. (Src: SET1 G3)
  - [ ] AC03 [Happy] Given 일요일로 변경 When `/calendar`를 본다 Then 월 Grid 첫 열이 일요일이고(헤더·날짜 배치 일치) 월요일로 되돌리면 복귀한다. 6-1 "이번 주" 기준도 따른다. (Src: CAL2 요일 헤더 · TD-A21)
  - [ ] AC04 [Scope] Given 화면 When 본다 Then 통화·표시·Theme·알림·기본 카테고리·언어·시간대 설정이 없고(KRW 고정) Dashboard/Calendar 설정 중복도 없다. (Src: SET1 5-2 없음 · ST4)
  - [ ] AC05 [Persist] Given 값 변경 When 새로고침/다른 탭 Then 유지·반영된다. (Src: TD §7.2)
  - [ ] AC06 [Resp] Given Mobile When 본다 Then 1행 + 전체 폭 Segmented이다. (Src: SET1 M3)
- Self Test: `npm run test:e2e -- --grep "@5-2"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC06 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음.
- Evidence: `npm run check` -> exit 0 · `test:e2e --grep @5-2` 13 pass/2 skip(데스크톱/태블릿 mobile-only skip) · Level1: store/Calendar/Memo 주 시작일 반영은 기존 구현 재사용, GeneralPage 신규 · 인라인 '저장됨 ✓' 1.5s

### DEV-G-02 — 빠른 등록
- Scope: 상단바 `[+ 빠른 등록]` Dropdown(≥768)/Bottom Nav ＋ Sheet(≤767), 일정/지출/메모 진입, 최근 입력, 단축키 ⌘1/⌘2.
- Related Screen IDs: 1-1-2
- Source: DASH3 1-1-2; IA5 §5 1-1-2 · §7 · §8; TD §11.5; TD R4.
- Dependencies: DEV-2-3, DEV-4-3, DEV-6-1
- Files/Modules: `src/modules/quickadd/**` · `src/app/shell/Topbar` 연결
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 임의 Page(대시보드·캘린더·메일·가계부·메모·설정) When [+ 빠른 등록]을 누른다 Then Dropdown이 열리고 항목 "일정 추가 ⌘1", "지출 입력 ⌘2", "메모", "최근 입력"이 있다. (Src: DASH3 1-1-2 · IA5 §7 "모든 Page 상단바에서 동일")
  - [ ] AC02 [Nav] Given 각 항목 When 선택한다 Then 일정 추가 → 2-3 Add(오늘 날짜, 시간 비움) / 지출 입력 → 4-3 New(오늘·지출) / 메모 → 6-2 New. 저장·취소하면 호출한 Page 그 자리로 돌아온다. (Src: DASH3 1-1-2 설명 · IA5 §9)
  - [ ] AC03 [Happy] Given 최근 지출 거래가 있음 When "최근 입력"을 본다 Then (거래명·카테고리·금액이 서로 다른) 최근 지출 상위 2건이 "식비 · 김밥천국 12,000" 형태로 나오고 클릭하면 4-3 New가 같은 값(거래명·카테고리·금액·결제수단), 날짜=오늘로 채워져 열린다. (Src: DASH3 1-1-2 최근 입력)
  - [ ] AC04 [Empty] Given 지출 거래가 없음 When 본다 Then "최근 항목 없음" 상태가 표시된다. (Src: IA5 1-1-2 States)
  - [ ] AC05 [Interaction] Given 단축키 When ⌘1(Windows/Linux는 Ctrl+1) / ⌘2를 누른다 Then Dropdown 없이 일정 추가 / 지출 입력 Form이 바로 열린다. 다른 Form·Modal이 열려 있으면 무시된다. 브라우저가 키를 가로채는 경우는 Known Issue로 기록한다. (Src: DASH3 ⌘1/⌘2 · TD R4)
  - [ ] AC06 [Resp] Given Mobile(≤767) When Bottom Nav 중앙 ＋를 누른다 Then 같은 항목이 Sheet로 열린다(일정/지출/메모/최근 입력). (Src: IA5 §8 Mobile)
  - [ ] AC07 [A11y] Given Dropdown When 키보드로 조작한다 Then 방향키 이동·Enter 선택·ESC 닫기·닫힌 뒤 Focus가 버튼으로 복귀하고 `role="menu"`이다. (Src: TD §13.2)
  - [ ] AC08 [Boundary] Given 메모 입력과 대시보드 메모 위젯 한 줄 입력 When 비교한다 Then 빠른 등록의 "메모"는 6-2 New 시트를 열고 위젯의 한 줄 입력(즉시 저장)과 별개이다. (Src: DASH3 1-1-2 설명)
- Self Test: `npm run test:e2e -- --grep "@G-02"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC08 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음 — 브라우저 단축키 충돌(R4).
- Evidence: `npm run check` -> exit 0 (vitest 151/151, build OK) · `test:e2e --grep @G-02` 3 viewport 40 pass/5 skip(키보드·모바일 전용 skip), repeat 2회 80 pass · @G-01 회귀: mobile 2건 fail은 DEV-5-2 이후 stale(`/settings/general`·route-placeholder 가정) main에서도 동일 재현 = 본 Unit 무관 · Level1: 단축키는 window keydown(AppShell, Overlay stack 비어 있을 때만) · 기존 ui/Dropdown 대신 최근 입력 섹션이 있는 전용 menu 구현 · 최근 입력 정렬 = 거래일→등록시각 내림차순 · Known Issue(R4): 브라우저가 ⌘1/⌘2(탭 전환)를 가로채는 환경은 동작 불가, Dropdown 클릭이 기본 경로

### DEV-G-03 — 알림 패널
- Scope: 상단바 🔔 Panel(≥768) / Page 헤더 🔔 Sheet(≤767), 파생 알림(일정·결제·예산), 읽음/모두 읽음, [지출로 기록], [나중에], 규칙 상수·Unit Test.
- Related Screen IDs: 1-1-3
- Source: DASH3 1-1-3; IA5 §5 1-1-3 · §7; FIN3 FIN-4-5 P4; TD-D21 TD-A01.
- Dependencies: DEV-2-3, DEV-4-3, DEV-4-2, DEV-4-5
- Files/Modules: `src/domain/notifications.ts` · `src/modules/notifications/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 알림이 있음 When 🔔을 본다 Then 안 읽은 알림 수 배지가 보이고 누르면 Panel이 열려 타이틀 "알림"과 [모두 읽음]이 있다. 항목은 시간순이다. (Src: DASH3 1-1-3)
  - [ ] AC02 [Interaction] Given [모두 읽음] When 누른다 Then 배지 숫자가 0이 된다(항목은 목록에 남고 읽음 처리). 읽음 상태는 새로고침 후에도 유지된다. (Src: DASH3 "모두 읽음 = 배지 숫자를 0으로")
  - [ ] AC03 [Nav] Given 일정 알림("10분 뒤 · 병원 예약" 형태) When 줄을 클릭한다 Then 해당 일정 2-4 상세가 열리고 닫으면 알림 패널을 연 Page로 돌아간다. (Src: DASH3 파란 줄 · IA5 §7)
  - [ ] AC04 [Interaction] Given 결제 알림("3일 뒤 · 카드 대금 ₩560,320") When [지출로 기록]을 누른다 Then 4-3 New가 거래명·금액·카테고리·결제수단·거래일자(예정일)로 Prefill(메모 제외, 지출)되어 열리고, 저장 성공 시 해당 회차가 기록되어 알림이 사라진다. 취소하면 알림은 그대로. (Src: DASH3 "지출로 기록" · IA5 §7)
  - [ ] AC05 [Interaction] Given [나중에] When 누른다 Then 그 결제 알림이 숨겨지고 결제 당일 08:00(로컬)에 다시 나타난다(Clock 이동 Test). (Src: DASH3 "결제 당일 아침에 다시 알림" · TD-A01)
  - [ ] AC06 [Nav] Given 예산 경고 줄 When 클릭한다 Then `/finance/budget`으로 이동한다. (Src: DASH3 · IA5 §7)
  - [ ] AC07 [Boundary] Given `NOTIFICATION_RULES` 기본값 When 규칙을 평가한다 Then 일정 = 시작 24시간 이내(미래)·종료 후 24시간 이내(종료), 결제 = 예정일까지 7일 이내 및 지난 미기록, 예산 = 사용률 ≥ 90%이고 경계(정확히 24h/7일/90%)가 규칙표와 일치한다(Unit Test). 데이터가 바뀌면(일정 삭제·결제 기록) 알림이 자동으로 사라진다. (Src: TD-A01 TD-D21)
  - [ ] AC08 [Empty] Given 알림이 없음 When 패널을 연다 Then "알림 없음" 상태가 표시된다. (Src: IA5 1-1-3 States)
  - [ ] AC09 [Happy] Given 상대 시간 표기 When 본다 Then "10분 뒤" · "3일 뒤" · "어제" 형식이 Clock 기준으로 올바르다. (Src: DASH3 1-1-3 샘플 형식)
  - [ ] AC10 [Resp] Given Mobile When 🔔을 누른다 Then Page 헤더 아이콘으로 열린 Sheet에서 동일 기능이 동작한다. ESC/바깥 클릭/✕로 닫힌다. (Src: IA5 §8 Mobile)
  - [ ] AC11 [A11y] Given 패널 When 열린다 Then Focus가 패널로 이동·닫으면 🔔로 복귀하고 배지 수는 `aria-label`("안 읽은 알림 3건")로 읽힌다. (Src: TD §13.2)
- Self Test: `npm run test -- notifications` · `npm run test:e2e -- --grep "@G-03"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC11 구현 · Command PASS · `NOTIFICATION_RULES` 위치 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — Product 임계값 미정(TD-A01) → 상수 한 곳 관리, 시간 경계.
- Evidence: `npm run check` -> exit 0 (vitest 165/165, build OK) · `test:e2e --grep @G-03` 3 viewport 27 pass, repeat 54 pass · @G-01 30/30(stale mobile 2건 수정: g01.spec.ts /settings/general=general-page, placeholder 잔존 route = `/` `/search` `/settings/data`) · 회귀 e2e g01+g02+set51+fin45+cal23 211 pass/14 skip · `NOTIFICATION_RULES` = `src/domain/notifications.ts` (상수 한 곳) · Unit = tests/unit/notifications.test.ts(14, 경계 24h/7일/90%/Snooze 08:00) · 읽음/나중에 = localStorage `myerp.notifications.v1`(platform/storage/localStore.ts useNotifState)
  - Level1: 정렬 = 다가오는 일정·결제(가까운 순) → 예산 → 지난 항목(최근 순) (DASH3 샘플 순서) · 줄 클릭 시 해당 알림 개별 읽음 처리 · 결제 줄 클릭 → /finance/recurring · Snooze가 이미 지난 결제일이면 다음 날 08:00 · 시각은 30초마다 재계산 + 패널 열 때 갱신 · 종일 일정 시작 = 당일 00:00/종료 = 다음 날 00:00 · Desktop Panel = non-modal dialog(Overlay Stack 미사용), Mobile = Sheet(Overlay)


### DEV-G-04 — 통합 검색
- Scope: 상단바 검색 입력(범위 Select + Enter 제출), `/search` 결과 Page(탭·건수·기간·그룹·지출 합계), 결과 클릭 연결, Empty/Loading.
- Related Screen IDs: 1-1-4
- Source: DASH3 1-1-4; IA5 §5 1-1-4 · §7; MAIL1 R(통합 검색 메일 결과 → 3-2); TD §11.4; TD-A02.
- Dependencies: DEV-2-3, DEV-3-1, DEV-4-1
- Files/Modules: `src/domain/search.ts` · `src/modules/search/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 상단바 검색(범위 "전체 ▾"=전체/일정/메일/지출 + 입력, placeholder 일정·메일·지출 검색) When "치과"+Enter Then `/search?q=치과&scope=all`로 이동하고 결과가 표시된다. 빈 검색어는 제출되지 않는다. (Src: DASH3 1-1-4)
  - [ ] AC02 [Happy] Given 결과 Page When 본다 Then 상단 검색창(× 버튼), 탭 [전체 n][일정 n][메일 n][지출 n], 기간 Control, 그룹 섹션(일정 / 메일 / 지출)이 있고 탭 클릭으로 한 종류만 볼 수 있다. 일정 Row = 날짜·시간 + 제목, 메일 Row = 발신자 · 제목, 지출 Row = 날짜 · 거래명 · 카테고리 · 금액. (Src: DASH3 1-1-4)
  - [ ] AC03 [Happy] Given 지출 결과가 2건 이상 When 본다 Then 목록 아래에 "지출 합계 N건 ₩합계" 줄이 붙고 1건 이하이면 없다. (Src: DASH3 지출 합계 줄)
  - [ ] AC04 [Boundary] Given 검색어 When 매칭한다 Then 일정 제목 · 메일 제목 · 거래명(가맹점명)에 대해 부분 일치·대소문자 무시이며 `.*` `(` 같은 특수문자는 문자로 취급된다. 반복 일정은 시리즈당 1건이다. 메일은 가시 범위(7일 규칙) 내 항목만 대상이고 미연동이면 메일 0건이다. (Src: DASH3 통합 검색창 · MAIL1 R · TD-A02)
  - [ ] AC05 [Nav] Given 결과 클릭 When 일정/메일/지출 Then 일정 → 2-4 상세가 결과 Page 위에 열림(닫으면 결과 Page) / 메일 → 3-2 / 지출 → `/finance?tx=<id>`(4-1 위 4-1-1 selected). (Src: DASH3 · IA5 §7)
  - [ ] AC06 [Interaction] Given × 버튼 When 누른다 Then 검색어를 지우고 이전 화면으로 복귀한다. 범위 "전체 ▾"로 일정/메일/지출만 좁힐 수 있다. (Src: DASH3 × 버튼 설명)
  - [ ] AC07 [Interaction] Given 기간 Control When 사용한다 Then "전체 기간"(기본)/"이번 달" 옵션으로 결과가 필터되고 건수가 갱신된다. (Src: TD-A02)
  - [ ] AC08 [Empty] Given 결과 없음 When 본다 Then "결과 없음" 상태가 표시된다. 로딩 중에는 결과 영역만 Skeleton이다. (Src: IA5 1-1-4 States)
  - [ ] AC09 [Boundary] Given 한글 IME 조합 중 Enter / 매우 긴 검색어 / 공백만 When 입력한다 Then 조합 중 Enter는 제출하지 않고, 긴 검색어는 잘리지 않고 처리되며, 공백만은 제출되지 않는다. (Src: TD R8)
  - [ ] AC10 [Resp] Given Mobile When 본다 Then 검색은 Page 헤더 아이콘으로 열리고 결과 Page 구성이 세로로 재배치된다. (Src: IA5 §8 Mobile)
  - [ ] AC11 [Persist] Given `/search?q=…&tab=…` When 새로고침한다 Then 검색어·탭·범위·기간이 복원된다. (Src: IA5 §9)
- Self Test: `npm run test -- search` · `npm run test:e2e -- --grep "@G-04"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC11 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 낮음 — 다중 모듈 읽기 결합, IME.
- Evidence: `npm run check` -> exit 0 (vitest 174/174, build OK) · `test:e2e --grep @G-04` 3 viewport 27 pass (repeat 81 pass) · @G-01+@G-02+@G-03 97 pass/5 skip(g01 /search placeholder 기대를 search-page로 갱신) · 규칙 = `src/domain/search.ts` · Unit = tests/unit/search.test.ts(9) · UI = `src/modules/search/**` (SearchBox = 상단바/Mobile 헤더 공용) · URL = `/search?q=&scope=&tab=&period=`
  - Level2 Decision: 지출 탭/그룹은 type=expense 거래만 대상 / Reason: 탭·합계 라벨이 "지출"이고 합계가 수입과 섞이면 의미 불명(TD는 "거래명") / Evidence: Wireframe 1-1-4 샘플 전부 지출 / Affected: domain/search.ts searchTransactions
  - Level1: 정렬 = 일정·지출 날짜 최신순(샘플 순서), 메일 수신 최신순 · 반복 일정 = 오늘과 가장 가까운 회차(같으면 미래) · Mobile = 헤더 ⌕ 아이콘 → /search + Page 상단 검색 입력 · × = 이전 화면(router state searchFrom, 없으면 `/`) · 기간 Select/범위 Select = native select · 이전 연도 날짜는 연도 표기 · 메일 매칭은 제목만(발신자 제외)

### DEV-1-1 — 대시보드 홈 (KPI · Grid 렌더 · 일정/메일 위젯)
- Scope: `/` Summary(고정 KPI 4) + "내 대시보드" 영역 헤더 + 4칸 Grid 렌더(저장된 Layout/Default Layout) + 위젯 Frame/Registry + 위젯 3종(오늘 타임라인 M/L/W, 월간 캘린더 M/L, 최근 메일 S/M/L) + 모바일 1열(Compact/Standard) 렌더 + Layout 로드 검증. 편집 모드·Drawer 동작은 DEV-1-2/1-3. 가계부·메모 위젯 4종은 DEV-1-1-W(그때까지 WidgetPlaceholder — 개발 전용 임시 Component, 사용자 문구 없음).
- Related Screen IDs: 1-1 (1-3-3 Footprint/Density)
- Source: DASH3 1-1(KPI·화면 요소 설명); POL2 P1-1 A(레이아웃·반응형)·P1-2 §01–§05 §10 §11 §13 §16 §23 §28 §30·C절 §1–§4 §6; IA5 §6 KPI Destination · §9; TD §9 TD-A05 TD-A13 TD-A14 TD-A18 TD-A19 TD-A03.
- Dependencies: DEV-2-3, DEV-3-1, DEV-6-1, DEV-4-2 (+DEV-5-1 연동 상태)
- Files/Modules: `src/modules/dashboard/**` · `src/domain/widgetRegistry.ts` · `src/domain/dashboardLayout.ts`(Default/검증/렌더용) · `dashboardLayout` store
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/` When 본다 Then 상단에 고정 KPI 4개(오늘 할 일 · 안 읽은 메일 · 이번 달 지출 · 예산)가 순서대로 있고 그 아래 "내 대시보드" 구분선과 "위젯 배치는 내가 정한다" 문구, [+ 위젯 추가] [대시보드 편집] 버튼 자리가 있다. KPI는 이동·크기 변경·제거가 불가하다. (Src: DASH3 1-1 · POL2 §01 §02)
  - [ ] AC02 [Happy] Given 기한 오늘 미완료 할 일 3 · 전체 5 · 완료 2 When KPI 오늘 할 일을 본다 Then 주 수치 "3개 남음"과 보조 "전체 5 · 완료 2"(기한 오늘인 할 일 기준)이고 클릭하면 `/memo?ctx=due-today`이며 그 목록 건수가 3으로 같다. 메모 체크 시 수치가 즉시 감소한다. (Src: DASH3 KPI 오늘 할 일 · POL2 §16)
  - [ ] AC03 [Happy] Given Gmail 연결됨(Mock) 안 읽음 3 When KPI 안 읽은 메일을 본다 Then "3건"과 "받은편지함 · 안 읽음 →"이고 클릭하면 `/mail?filter=unread`. 미연동이면 0건이 아니라 "연동 필요"가 표시되고 클릭하면 `/settings/integrations`로 이동한다. (Src: DASH3 KPI 안 읽은 메일 · TD-A19)
  - [ ] AC04 [Happy] Given 이번 달 지출 1,240,000 · 지난달 1,347,826(−8%) When KPI를 본다 Then "₩1,240,000"과 "지난달 대비 −8%"(반올림 정수 %)가 보이고 클릭하면 `/finance?period=month&type=all`. 예산 퍼센트는 이 카드에 넣지 않는다. 지난달 지출이 0이면 비교 줄을 숨긴다(NaN 없음). (Src: DASH3 KPI 이번 달 지출 · TD-A13)
  - [ ] AC05 [Happy] Given 예산 2,000,000 · 지출 1,240,000 When KPI 예산을 본다 Then "62%"와 "₩760,000 남음 · 총 ₩2,000,000"이 보이고 클릭하면 `/finance/budget`(4-2; 예산 설정 Sheet를 바로 열지 않음). 사용률 ≥90%이면 카드 배경이 경고색이며 ⚠ 텍스트가 병행된다. 예산 미설정이면 "예산 미설정". (Src: DASH3 KPI 예산 · TD-A14)
  - [ ] AC06 [Happy] Given 저장된 Layout 없음 When 로드한다 Then Default Layout이 Grid에 렌더된다 — 오늘 타임라인 M 2×2 (0,0) · 최근 메일 M 2×2 (2,0) · 카테고리별 지출 L 3×2 (0,2) · 다가오는 결제 S 1×2 (3,2) · 메모 W 4×2 (0,4). 월간 캘린더·예산 현황·오늘 할 일 위젯은 Default에 없다. 위젯은 겹치지 않고 4칸 격자에 놓인다. (Src: POL2 C §1 · P1-1 ③)
  - [ ] AC07 [Happy] Given 오늘 타임라인 Medium(2×2) When 본다 Then 제목 "오늘 타임라인 · M/D (요일)", [+ 일정 추가](→ 2-3 오늘 Prefill), 주요 일정 최대 3건(시간+제목), 빈 시간 "비어 있음 — 클릭해 추가"(→ 2-3 날짜=오늘·시작=클릭 시각), "이후 n건 더"(→ `/calendar/day/오늘`), 하단 "이번 주 N건 · 캘린더 전체 보기 →"(→ `/calendar`)가 있다. 일정 클릭 → 2-4(닫으면 Dashboard). (Src: DASH3 1-1 타임라인 · POL2 C §3)
  - [ ] AC08 [Happy] Given 오늘 타임라인 Large(3×3) / Wide(4×3) When 본다 Then Large = 오늘 전체 일정 최대 5건 + 빈 시간(클릭해 추가) + 내일 일정 요약 1줄 + 캘린더 전체 보기, Wide = 왼쪽 오늘 5건 / 오른쪽 내일·이후 4건 + 하단 합계. Small은 지원되지 않는다. (Src: POL2 C §2 §3)
  - [ ] AC09 [Happy] Given 월간 캘린더(선택 추가) Medium(2×2) / Large(4×3) When 본다 Then Medium = 연·월 · 이전/다음 달 · 월 Grid · 요일 · 오늘 Highlight · 일정 Indicator(● ●● ●●●) · 이번 달 건수 · 캘린더 전체 보기, Large = 왼쪽 월 Grid / 오른쪽 선택 날짜 패널(시간 · 일정명 · 종일 구분 · + 일정 추가)이며 날짜 클릭 시 패널이 즉시 바뀐다. 통계형("이번 주 n건")은 없다. Small/Wide는 지원되지 않는다. (Src: POL2 §30 · C §3)
  - [ ] AC10 [Happy] Given 최근 메일 S/M/L (Mock 연결됨) When 본다 Then Small(1×2) = 안 읽은 메일 수 + 최근 1건 / Medium(2×2) = 최근 3건(제목 · ●/○ · 날짜) / Large(3×2) = 최근 5건(제목 · 발신자 · 수신 시간 · 읽음 상태) + "안 읽음 n건", 모든 Size에 [메일 전체 보기] → `/mail?filter=all` 1줄. Row 클릭 → 3-2 상세(닫으면 Dashboard). (Src: POL2 C §3 · DASH3 메일 항목)
  - [ ] AC11 [Empty] Given Gmail 미연동 When 최근 메일 위젯을 본다 Then "연동 필요"가 표시되고 CTA는 [메일 전체 보기] → 3-1 하나이며 위젯에서 설정 5-1로 직접 이동하는 링크는 없다. (Src: IA5 5-1 진입점 · TD-A18)
  - [ ] AC12 [Boundary] Given 위젯 본문 When Size/데이터 양이 달라진다 Then Row 높이/간격은 항상 Density Token(Row ≥26px, 상하 패딩 3px, 추가 여백 없음)이고 남는 공간은 Footer 앞 한 곳에만 생기며 목록 건수는 Size별 최대치를 넘지 않고 데이터가 적으면 있는 만큼만 보인다. 발신자·시간 메타는 줄바꿈 없이 말줄임. (Src: POL2 C §4 · §3 공통 규칙)
  - [ ] AC13 [Empty] Given Layout 위젯 0개 When 본다 Then 안내와 [+ 위젯 추가] 안내가 표시된다(동작은 DEV-1-3). (Src: IA5 1-1 States "위젯 없음" · POL2 §19)
  - [ ] AC14 [Loading] Given 조회 지연 When 로드한다 Then KPI와 위젯 영역이 Skeleton이고 레이아웃 구조(KPI 4 + Grid)는 유지된다. (Src: IA5 1-1 States "로딩")
  - [ ] AC15 [Boundary] Given 저장된 Layout이 버전 불일치 / 없는 위젯 ID / 지원하지 않는 Size / 격자 밖 좌표 / 겹침 / 중복 Instance 중 하나 When 로드한다 Then 오류 없이 Default Layout으로 복구되어 렌더된다. (Src: POL2 §28 · C §6)
  - [ ] AC16 [Resp] Given Mobile(≤767) When 본다 Then KPI 2×2 아래 위젯이 1열로 쌓이고 Large/Wide가 없으며 Compact(핵심 숫자·상태 + 항목 1개)/Standard(주요 항목 2~3개 + CTA 1개) 두 단계로 렌더된다. 기본 순서·크기는 Desktop 순서 복사 + TD-A05(타임라인 Standard · 메일 Standard · 카테고리 Compact · 결제 Compact · 메모 Standard)이고 모바일 Layout은 최초 생성 때만 Desktop 순서를 참고한다. (Src: POL2 P1-1 모바일 · §14 · TD-A05)
  - [ ] AC17 [Resp] Given 768–1023 / ≥1024 When 본다 Then ≥1024 KPI 4열, 768–1023은 KPI 2×2이며 4칸 Grid와 Desktop Layout을 유지한다. (Src: TD-A03)
  - [ ] AC18 [Nav] Given 위젯/KPI에서 모듈로 이동한 뒤 When 브라우저 뒤로가기 Then 대시보드로 돌아오고 이동 시 필터는 Query로 전달되어 목적지 상단에 보인다. KPI 클릭이 대시보드 내부 스크롤이 되지 않는다. (Src: IA5 §9 · POL2 §07/KPI 이동 규칙)
  - [ ] AC19 [Persist] Given 데이터 변경(메모 체크·일정 추가·읽음 상태) When 다른 Page에서 돌아온다 Then KPI/위젯이 새로고침 없이 최신 값이다. (Src: MEMO1 Dashboard 동기화)
  - [ ] AC20 [A11y] Given KPI When 키보드/스크린리더 Then 4개 카드는 Link 역할로 Tab 이동·Enter 동작하고 값과 단위("3개 남음")가 읽힌다. (Src: TD §13.2)
- Self Test: `npm run test -- dashboardLayout widgetRegistry kpi` · `npm run test:e2e -- --grep "@1-1"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC20 구현(가계부·메모 위젯 AC는 DEV-1-1-W) · Command PASS · WidgetPlaceholder 대상 4종을 Handoff에 명시.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 높음 — 위젯별 Footprint/정보량 Size Config의 단일 원본화, Density 규칙 준수, 미구현 위젯 Placeholder 임시 처리(R6). `--grid-row` 초기값 확인·조정.
- Evidence: (Command → Result → Reference)
  - `npm run check` → typecheck/lint/vitest 197/197(신규 dashboardLayout·widgetRegistry·kpi 17)/build PASS · `npx playwright test --grep "@1-1|@G-02|@G-03|@G-04"` → 143 pass/16 skip(Viewport 한정 skip) · g01/cal21/mail31/memo61 회귀 166 pass → tests/e2e/dash11.spec.ts
  - 구현 위치: `src/modules/dashboard/**` · `src/domain/{widgetRegistry,dashboardLayout,dashboardKpi}.ts` · `src/platform/storage/dashboardLayoutStore.ts`(Zustand 미러 · 모바일 Layout 최초 생성 저장)
  - WidgetPlaceholder 대상 4종(DEV-1-1-W에서 제거): 카테고리별 지출(categorySpending) · 다가오는 결제(upcomingPayments) · 예산 현황(budgetStatus) · 메모(memo). Default Layout 기준 실제 렌더 Placeholder = 3(categorySpending · upcomingPayments · memo), budgetStatus는 위젯 추가(DEV-1-3) 후에만 노출.
  - Decision (L1): `--grid-row` 112px 유지 — 2행(240px)에 Medium 타임라인/메일/월간 캘린더가 Header+Row+CTA까지 들어감을 스크린샷으로 확인. Reason: TD §14.4 초기값 충족. Affected: tokens.css 변경 없음.
  - Decision (L1): 타임라인 "비어 있음" 행 = 08:00–22:00 내 첫 60분 이상 빈 구간 시작 시각 1줄(일정 건수에 미포함). Reason: Product에 기준 시각 없음, 샘플은 일정 사이 1줄. Affected: widgets/TimelineWidget.tsx.
  - Decision (L1): KPI/위젯은 `<header>/<footer>` 대신 div 사용(G-01 landmark 규칙 header 1개 유지) · 위젯 추가/편집 버튼은 자리만(disabled, DEV-1-3/1-2). g01.spec의 `/` Placeholder 기대를 dashboard-page로 보정.
  - 4-2 AC06(대시보드 예산 KPI 갱신): e2e "Live update without reload" 에서 예산 수정 저장 후 SPA 복귀 시 95%/₩60,000 남음 · 대시보드 표시 중 예산 변경 시 즉시 31% 반영 확인(QA 재확인 대상: QA-1-1-15)

### DEV-1-1-W — 대시보드 가계부 · 메모 위젯
- Scope: 카테고리별 지출(S/M/L) · 다가오는 결제(S/M/L) · 예산 현황(S/M, 선택 추가) · 메모(M/W) 위젯 본문과 Mobile Compact/Standard 변형, 메모 한 줄 입력·체크·바로가기. WidgetPlaceholder 제거.
- Related Screen IDs: 1-1 (→ 4-1 · 4-3 · 4-4 · 4-5 · 4-2 · 6-1 · 6-2)
- Source: POL2 C §2 §3 §4; DASH3 1-1(카테고리 막대·결제·메모 요소 설명)·1-1-6·1-1-7; IA5 §6; MEMO1 6-1 ⑥·Dashboard 동기화; TD-A11 TD-A12 TD-A15 TD-A16.
- Dependencies: DEV-1-1, DEV-4-4, DEV-4-5, DEV-6-2
- Files/Modules: `src/modules/dashboard/widgets/{category,upcoming,budget,memo}/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given 카테고리별 지출 S/M/L When 본다 Then Small(1×2) = 가장 큰 카테고리 비중 1개(% · 이름 · 금액) / Medium(2×2) = 상위 3개 막대 + 이번 달 지출 합계 / Large(3×2) = 상위 5개 막대 + 금액 + 전월 대비 증감 코멘트 한 줄(예: "구독·고정비가 전월보다 +12% …"). 금액 큰 순, 강조색은 전월 대비 증가 항목, % 분모는 이번 달 전체 지출이다. 하단 "리포트 보기 →"(→ `/finance/reports`)가 모든 Size에 있다. (Src: POL2 C §3 · DASH3 카테고리 막대·리포트 보기)
  - [ ] AC02 [Nav] Given 카테고리 막대 / "+ 지출 입력" When 클릭한다 Then 막대 → `/finance?period=month&category=<id>`(유형 전체), "+ 지출 입력" → 4-3 New(지출 Prefill)가 열리고 저장/취소하면 Dashboard로 복귀한다. (Src: DASH3 · IA5 §6 · §13)
  - [ ] AC03 [Happy] Given 다가오는 결제 S/M/L When 본다 Then Small(1×2) = 예정 건수 · 합계 · 가장 빠른 결제 1건 / Medium(2×2) = 예정 최대 3건(날짜 · 이름 · 금액) + 예정 합계 / Large(3×2) = 최대 4건 + 예산 잔액 대비 컨텍스트 한 줄(남은 예산, 합계가 더 크면 부족액 "−₩…") + 합계. 대상은 오늘 이후 이번 달 말일까지 Rule당 1건 + 지난 미기록이며 건수·합계는 대상 전체 기준(TD-A11). 모든 Size에 [전체 보기] → `/finance/recurring` 1줄. (Src: POL2 C §3 · DASH3 다가오는 결제 · TD-A11)
  - [ ] AC04 [Happy] Given 예산 현황(선택 추가) Small/Medium When 본다 Then Small(1×2) = 사용률 · 남은 금액 / Medium(2×2) = 사용률 · 총 예산 · 사용/남은 예산 · 하루 사용 가능액(남은 일수 포함 오늘 기준 floor) + 진입 CTA → `/finance/budget`. 90% 이상 경고색+⚠. Large는 지원되지 않는다. (Src: POL2 C §2 §3 · TD-A12)
  - [ ] AC05 [Happy] Given 메모 Medium(2×2) When 본다 Then 미완료 최대 4건(작성일 포함)과 "미완료 n · 메모 전체 보기 →"(→ `/memo`, 필터 없음). Wide(4×2) = 상단 한 줄 입력 + 왼쪽 미완료 / 오른쪽 최근 완료 + 하단 "미완료 n · 완료 m" + "메모 전체 보기 →". 미완료 영역은 미완료 할 일 → 순수 메모 순이며 Checkbox는 할 일에만 있다. (Src: POL2 C §3 · DASH3 메모 · TD-A16)
  - [ ] AC06 [Happy] Given 메모 Wide 한 줄 입력 When 텍스트+Enter Then 클릭 없이 바로 입력되어 순수 메모로 저장되고 "저장됨 ✓"가 1~2초 표시되며 입력줄이 비워진다. 위젯 배치 저장과는 무관하다. [+ 길게 쓰기] → 6-2 New(저장/취소 시 Dashboard 복귀). (Src: DASH3 메모 입력줄 · 1-1-7)
  - [ ] AC07 [Interaction] Given 메모 카드 When ☐ 체크 / 카드 클릭 Then 체크 = 완료 처리(기한이 오늘인 할 일이면 상단 KPI 수치가 함께 줄어듦), 카드 클릭 = 6-2 Detail(닫으면 Dashboard). 둘째 줄은 설명 → 없으면 연결 표시, 없으면 줄 없음. (Src: DASH3 메모 카드 · TD-A15)
  - [ ] AC08 [Resp] Given Mobile When 본다 Then 4개 위젯이 Compact(핵심 숫자·상태 + 항목 1개)/Standard(주요 항목 2~3개 + CTA 1개)로 렌더되고 5개 이상 목록·긴 차트는 없다. (Src: POL2 모바일 크기)
  - [ ] AC09 [Boundary] Given 데이터 0건 / 예산 미설정 / 지난달 지출 0 / 하루 사용 가능액 계산(예산 소진·초과, 월 말일) When 본다 Then NaN·음수 없이 안내 또는 0/빈 상태로 표시된다(하루 사용 가능액은 max(0,…)). 모든 Row는 Density Token을 따른다. (Src: POL2 §4 · TD-A12)
  - [ ] AC10 [Happy] Given DEV-1-1에서 WidgetPlaceholder였던 자리 When 본다 Then Placeholder가 코드에서 제거되고 Default Layout 5개 위젯이 모두 실제 본문으로 렌더된다. (Src: TD R6)
- Self Test: `npm run test -- widgets` · `npm run test:e2e -- --grep "@1-1-W"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC10 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — 위젯 4종×다중 Size×Density 일관성, 모듈 소유 데이터 읽기 경계.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (typecheck · lint · vitest 201/201 · build) · `npx playwright test dash11w dash11 g01` → 107 pass / 25 skip(viewport 전용) · Ref: tests/e2e/dash11w.spec.ts, tests/unit/dashboardWidgets.test.ts
  - AC10: WidgetPlaceholder · PLACEHOLDER_WIDGETS 코드 제거, dash11 AC06 기대를 placeholder 0으로 갱신.
  - Decision (L1): 카테고리 L은 총합 줄 없이 5막대+코멘트(240px 높이 내 Overflow 방지) · 코멘트 대상 = 상위 5 중 전월 대비 증가율 최대 항목, 전월 0원 항목 제외. Affected: widgets/category.
  - Decision (L1): 메모 Wide 목록 좌우 각 3건(한 줄 입력 포함 240px 내 수용), Medium 4건. "미완료 n" = 미완료 할 일 수, 완료 m = 완료 할 일 수. Affected: widgets/memo.
  - Decision (L1): 다가오는 결제 L 컨텍스트 = 남은 예산 vs 합계 (예산 미설정이면 안내 문구). 예산 현황 미설정은 "예산 미설정" + 설정 링크. Affected: widgets/upcoming, widgets/budget.
  - Decision (L1): 순수 계산은 src/domain/dashboardWidgets.ts(categorySpend · biggestIncrease · dailyAllowance)에 분리, 다른 모듈 데이터는 공개 hook(useFinanceData · useRecurringData · useMemoData)로만 읽음.

### DEV-1-2 — 대시보드 편집 모드
- Scope: 편집 모드 State(1-2-1), 드래그(1-2-2) · 리사이즈(1-2-3) · ⋯ 메뉴(1-2-4) · 초기화 Modal(1-2-5), Layout Engine 완성(Reflow/Compact/Resize/FirstFit)과 Unit Test, 자동 저장, Undo(5초), Desktop/Mobile Layout 분리 저장, Mobile 편집(세로 재정렬·⋯ 이동), 접근성 보조 이동 명령.
- Related Screen IDs: 1-2-1 · 1-2-2 · 1-2-3 · 1-2-4 · 1-2-5 (1-3-3 Policy 구현)
- Source: DASH3 1-2-1~1-2-5; POL2 P1-1 ④⑤⑥ + 모바일 ①~④·P1-2 §06–§09 §12 §13 §14 §15 §17 §18 §24 §25 §28·C §5 §6; IA5 §5 1-2-x · 1-3-3 · §9; TD §9.3 §9.4 TD-A04 TD-A22.
- Dependencies: DEV-1-1-W
- Files/Modules: `src/domain/dashboardLayout.ts` · `src/modules/dashboard/edit/**` · dnd-kit 설정
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given [대시보드 편집] When 누른다 Then 같은 Page에서 편집 State가 켜진다(Route 변경 없음, URL 불변). KPI 4개는 흐리게 잠기고 핸들/메뉴가 없다. 배지 "대시보드 편집 중" + "끌어서 옮기고, 모서리를 끌어 크기를 바꿉니다", 버튼 [+ 위젯 추가] [기본값으로 초기화] [완료(Primary 유일)]가 보인다. (Src: DASH3 1-2-1 · POL2 §02)
  - [ ] AC02 [Happy] Given 편집 중 위젯 When 본다 Then 각 위젯 헤더에 ≡(왼쪽) · "Medium · 2×2" 라벨 · ⋯(오른쪽)이 있고 우하단 ◢(Desktop만)가 있으며, 위젯 안 링크·버튼·입력은 눌리지 않고(옅게 표시) 메모 위젯 입력은 "편집 중에는 입력할 수 없습니다"이다. [완료]는 편집 State만 끝낸다(저장 버튼 아님). (Src: DASH3 1-2-1 ⑨)
  - [ ] AC03 [Interaction] Given 편집 중 When 위젯 본문을 잡고 끈다 Then 아무 일도 일어나지 않는다. ≡ 핸들에서만 드래그가 시작되며 끄는 동안 위젯은 Floating(그림자·살짝 기울기), 같은 크기의 점선 Placeholder가 놓일 자리에 표시되고 주변 위젯이 실시간 재배치 미리보기를 한다. 격자 밖으로는 놓을 수 없고 가장 가까운 칸에 Snap 된다. (Src: DASH3 1-2-2 · POL2 §06)
  - [ ] AC04 [Boundary] Given 점유된 자리에 Drop When 놓는다 Then 이동 위젯이 그 위치를 차지하고 기존 위젯은 오른쪽(같은 행에 들어가면) 또는 다음 행으로 연쇄 재배치되며 겹침이 없고 크기는 변하지 않는다. 이후 위쪽 행→왼쪽 칸 순 Compact가 실행되되 크기를 바꿔야만 메울 수 있는 빈칸은 그대로 남는다. (Layout Engine Unit Test: 최근 메일을 첫 자리로 → 다가오는 결제 "밀려남" 등 Wireframe 예시, 연쇄 3단, 4칸 경계, 빈 Layout, 단일 위젯) (Src: POL2 §24 · C §5 · 4배치·자동 정리 · TD §9.3)
  - [ ] AC05 [Interaction] Given ◢ 핸들(우하단만) When 끈다 Then 픽셀 단위가 아니라 그 위젯이 지원하는 Size로만 Snap 되고 바뀔 칸 영역이 굵은 점선 외곽선 + "Large · 3×2" 라벨로 미리 보이며 지원하지 않는 Size는 흐리게 표시된다. 놓으면 Size · Column/Row Span · UI 변형 · 노출 정보량이 함께 바뀌고 주변 위젯은 Drop과 같은 Reflow로 재배치되며 다른 위젯 크기는 변하지 않는다. (Src: DASH3 1-2-3 · POL2 §25)
  - [ ] AC06 [Interaction] Given ⋯ 메뉴 When 연다 Then 줄 "크기 변경"(그 위젯이 지원하는 Size만, 현재 크기 강조, 한 크기만 지원하면 줄 숨김) · "대시보드에서 제거" + 안내 "데이터는 지워지지 않고 목록에서 다시 추가할 수 있습니다"가 있고 "위젯 설정…"은 옵션 없는 v1에서 숨겨진다. "삭제"라는 단어는 쓰지 않는다. 크기 변경은 ◢와 같은 결과다. (Src: DASH3 1-2-4 · TD-A22)
  - [ ] AC07 [Happy] Given "대시보드에서 제거" When 선택한다 Then 위젯만 숨겨지고 일정·메일·거래·메모 데이터/모듈 화면/알림은 그대로이며 Toast "대시보드에서 제거했습니다 · 되돌리기"가 5초 표시된다. 되돌리기는 원래 위치로 복원하고, 제거된 위젯은 Drawer에서 다시 활성화된다. (Src: DASH3 1-2-4 · POL2 §17)
  - [ ] AC08 [Interaction] Given [기본값으로 초기화] When 누른다 Then Modal이 질문형 한 줄 "대시보드 배치를 기본값으로 되돌릴까요?" · "위젯의 위치, 크기 및 숨김 상태가 기본 설정으로 복원됩니다." · "메모 · 일정 · 지출 데이터는 그대로 유지됩니다" · [취소][기본값으로 초기화]를 경고색 없이 표시한다. 확인하면 Default Layout을 정확히 복원하고 편집 모드에 머무르며 Toast "기본값으로 되돌렸습니다. [되돌리기]"가 5초 표시된다. 되돌리기는 직전 Custom Layout을 복원한다. 데이터는 변하지 않는다. (Src: DASH3 1-2-5 · POL2 §18)
  - [ ] AC09 [Persist] Given 이동·크기 변경·추가·제거·초기화 When 각각 수행한다 Then 조작 즉시 localStorage에 저장되고(Default/Custom 구분) 편집 중 새로고침해도 Layout이 유지된다(편집 State는 복원되지 않음). (Src: POL2 P1-1 ⑤ · §14 · C §6)
  - [ ] AC10 [Persist] Given Desktop과 Mobile When 각각 편집한다 Then 순서·크기·표시 여부가 서로 영향을 주지 않고 따로 저장되며, 모바일 Layout은 처음 만들어질 때만 Desktop 순서를 참고한다. (Src: POL2 §15 · P1-1 레이아웃 분리)
  - [ ] AC11 [Boundary] Given 손상/구버전 저장 Layout When 로드한다 Then Default로 복구되고 이후 조작은 정상 저장된다. 연속 빠른 조작(드래그→리사이즈→제거→Undo)에서도 Layout이 유효(겹침 없음, 격자 내)하다. (Src: POL2 §28)
  - [ ] AC12 [Resp] Given Mobile 편집 When 켠다 Then 편집 바 "편집 중 [완료]"(+ [+ 위젯 추가] [기본값으로 초기화], TD-A04), 각 위젯에 ≡ 와 ⋯만 있고 ◢ 리사이즈 핸들은 없다. ≡ 드래그 또는 헤더 길게 누르기로 세로 이동하며 놓일 자리에 같은 높이의 슬롯과 "여기로 이동"이 표시된다. (Src: POL2 모바일 ②④ · §12)
  - [ ] AC13 [Interaction] Given Mobile ⋯ 메뉴 When 연다 Then "크기 변경"(간단히 보기 (Compact) / 자세히 보기 (Standard)) · "위로 이동 · 맨 위로" · "아래로 이동 · 맨 아래로" · "대시보드에서 제거"가 있고 첫 위젯의 위로/맨 위로·마지막 위젯의 아래로/맨 아래로는 비활성이다. 한 크기만 지원하는 위젯은 크기 변경 줄이 숨겨진다. (Src: POL2 모바일 ③ · §19)
  - [ ] AC14 [A11y] Given 키보드/스크린리더 When 위젯을 이동한다 Then 드래그 대신 ⋯ 메뉴의 위/아래/왼쪽/오른쪽 이동 명령(접근성 보조)과 dnd-kit 키보드 조작으로 같은 결과를 얻고 변경 사항이 `aria-live`로 안내된다. (Src: POL2 §26 보조 기능 · TD §13.2)
  - [ ] AC15 [Boundary] Given 편집 중 KPI 영역 When 조작을 시도한다 Then 이동·크기 변경·제거가 모두 불가하다. 같은 위젯을 두 번 놓을 수 없다(Instance 1개). (Src: POL2 §02 · §27)
  - [ ] AC16 [Happy] Given Layout Engine 함수 When 호출한다 Then `placeAt` / `compact` / `resize` / `firstFit` / `previewDrop`이 순수 함수로 동일 입력에 동일 결과를 내고 원본 Layout을 변경하지 않으며(Unit Test), 어떤 결과도 겹침/격자 밖/지원 외 Size를 만들지 않는다(Property Test 포함). (Src: TD §9.3)
- Self Test: `npm run test -- dashboardLayout` (Engine 우선 PASS 후 UI) · `npm run test:e2e -- --grep "@1-2"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC16 구현 · Engine Unit Test PASS Evidence 먼저 제출 · Command PASS · Preview 정보 포함(Human Checkpoint).
- Parallel Safe: No
- Human Checkpoint: Yes — Dashboard 편집 경험(드래그·리사이즈·초기화) Module 경계 Preview.
- Technical Risk: 높음 — Layout Engine 규칙(연쇄 Reflow/Compact)과 Pointer 입력/DragOverlay/Scroll 상호작용, 모바일 Long-press. Engine 먼저 구현·테스트하고 UI 연결.
- Evidence: (Command → Result → Reference)
  - Engine 먼저: `npx vitest run dashboardLayout` → 2 files / 43 tests PASS(Unit 예제 + Property 무작위 200×40단계) → tests/unit/dashboardLayoutEngine.test.ts · src/domain/dashboardLayout.ts
  - Decision(L2): Drop/Resize 한 위젯은 놓은 열(x)을 유지하고 위로만 Compact(pinned), 나머지는 위→왼쪽 Compact. Reason: 서로 자리 교환·왼쪽 빈칸 의도 유지(TD §9.3 "이동 위젯이 그 위치를 차지"). Affected: dashboardLayout.ts `compact(layout, pinnedId)`
  - Decision(L1): 접근성 이동 moveBy = 위치가 실제로 바뀌는 가장 가까운 칸까지 시도, 없으면 변경 없음. 제거 시 Compact.
  - UI 연결 후: `npm run check` → typecheck/lint OK · vitest 229/229 · build OK / `npx playwright test tests/e2e/dash12.spec.ts` → 21 pass, 15 skip(Viewport 해당 없음) / 회귀 `dash11 dash11w g01` → 107 pass → tests/e2e/dash12.spec.ts
  - Decision(L2): 편집 Header 는 WidgetFrame 이 EditChrome Context 로 교체(위젯 코드 무수정), 본문은 `inert`+opacity 로 잠금. ⋯ 메뉴는 Portal+fixed(위젯 overflow 회피, 화면 밖이면 위로). 모바일 이동 = dnd-kit Sortable(Mouse distance / Touch 250ms long-press, 제목 영역도 활성). Affected: WidgetFrame.tsx · MemoWidget.tsx · edit/**
  - Decision(L2): [+ 위젯 추가]는 편집 바에 표시하되 Drawer 는 DEV-1-3 이므로 disabled(AC07 "Drawer에서 다시 활성화"는 DEV-1-3 연동, 현재는 5초 Undo로만 복원).

### DEV-1-3 — 위젯 추가 Drawer · Size Preview · Drag/Click Add
- Scope: `[+ 위젯 추가]` Drawer(일반/편집 모드 공통), 위젯 목록(카테고리 순서 = 사이드바 모듈 순), 검색, 추가됨 Dimmed, Size Preview Panel(실제 UI, 지원 Size 탭, Footprint 표기), Drag Add(Primary) / Click Add(접근성 보조), Mobile Click Add.
- Related Screen IDs: 1-3-1 · 1-3-2
- Source: DASH3 1-3-1·1-3-2; POL2 P1-2 §08 §26 §27 §19·C §2 §5; IA5 §5 1-3-1/1-3-2; TD §9.3 TD-A04 TD-A24.
- Dependencies: DEV-1-2
- Files/Modules: `src/modules/dashboard/drawer/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given [+ 위젯 추가](일반/편집 모드) When 누른다 Then 대시보드를 덮지 않는 오른쪽 Drawer(제목 "위젯 추가", × 닫기, "위젯 검색")가 열리고 카테고리 일정(오늘 타임라인 · 월간 캘린더) · 메일(최근 메일) · 가계부(카테고리별 지출 · 예산 현황 · 다가오는 결제) · 생산성(메모) 순으로 위젯 이름 · 지원 Size(예: "Medium · Large · Wide") · 작은 미리보기 · [선택]이 있다. "기본 배치 제외" 위젯은 그 표기를 가진다. × 닫기는 편집 State를 유지한 채 복귀. (Src: DASH3 1-3-1 · IA5 1-3-1)
  - [ ] AC02 [Interaction] Given 이미 추가된 위젯 When 본다 Then Dimmed "추가됨" 상태로 Click·Drag Add가 불가하고 Preview만 가능하다. 대시보드에서 제거하면 다시 활성화된다(한 대시보드에 같은 위젯 1개). (Src: POL2 §27)
  - [ ] AC03 [Happy] Given 위젯 항목 Hover(터치는 탭)/[선택] When 한다 Then 목록 왼쪽에 툴팁이 아닌 실제 위젯 크기 팝오버(Size Preview Panel)가 열려 Drawer를 가리지 않고, 마우스를 Preview로 옮겨도 닫히지 않는다. 지원 Size 탭만 노출(미지원 숨김)되고 각 Preview Card는 대시보드에 올라갈 실제 UI/정보 구조와 Footprint 표기("n칸 × n행")를 갖는다. 추가된 위젯은 "이미 올려둔 위젯이라 다른 크기 모습만 확인합니다". (Src: DASH3 1-3-2 · IA5 1-3-2)
  - [ ] AC04 [Interaction] Given Preview Card를 끌어 Grid 위로 간다 When 이동한다 Then 놓일 칸 영역이 점선으로 먼저 보이고 점유된 자리면 기존 위젯의 Reflow 미리보기가 나온다. Drop 하면 그 Size · 위치로 즉시 생성·저장되고(하단 추가 후 재이동 방식 아님), 위젯 목록의 해당 항목은 "추가됨"이 된다. (Src: POL2 §26 · C §5 · 1-3-1 설명)
  - [ ] AC05 [Interaction] Given Click Add(접근성 보조) When 누른다 Then 선택한 Size가 들어갈 수 있는 가장 위쪽 행 → 가장 왼쪽 칸의 첫 유효 슬롯에 추가되고, 자리가 없으면 마지막 행 아래에 추가되며 잠시 강조된다. 추가는 즉시 저장되고 이후 편집 모드에서 이동할 수 있다. (Src: POL2 P1-1 ④ · §08 · TD §9.3)
  - [ ] AC06 [Empty] Given 검색어에 일치하는 위젯 없음 When 본다 Then "검색 결과 없음" 상태가 표시된다. 이름 부분 일치 검색이 목록을 필터한다. (Src: IA5 1-3-1 States)
  - [ ] AC07 [Resp] Given Mobile When [+ 위젯 추가]를 누른다 Then Drawer가 Full-height Sheet로 열리고 Click Add만 제공하며(맨 아래에 Standard 크기로 추가, TD-A24) Compact/Standard Preview를 볼 수 있다. (Src: TD-A04 · TD-A24 · POL2 모바일 크기)
  - [ ] AC08 [A11y] Given 키보드 When Preview Card에 Focus 후 Enter/Space Then Click Add와 같은 결과가 되고 Drawer는 Non-modal(Focus 이동 + ESC 닫기)이다. 추가 결과가 `aria-live`로 안내된다. (Src: POL2 §26 접근성 보조 · TD §13.2)
  - [ ] AC09 [Boundary] Given 가득 찬 Layout / 마지막 행 / 4칸 경계 / 큰 Size(월간 캘린더 L 4×3) 추가 When 수행한다 Then 겹침 없이 배치되고 Layout 검증을 통과하며 새로고침 후에도 유지된다. 월간 캘린더·예산 현황은 Default에 없으므로 목록에서 "선택"이다. (Src: POL2 C §1 · §5)
- Self Test: `npm run test -- widget-drawer dashboardLayout` · `npm run test:e2e -- --grep "@1-3"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC09 구현 · Command PASS.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 중간 — Drawer→Grid 간 DnD(dnd-kit DragOverlay across containers), Preview 컴포넌트 재사용.
- Evidence: (Command → Result → Reference)
  - `npm run check` → typecheck/lint OK · vitest 237/237 · build OK / `npx playwright test tests/e2e/dash13.spec.ts` → 21 pass, 15 skip(Viewport 해당 없음) / 회귀 `dash11 dash11w dash12 g01` pass → tests/e2e/dash13.spec.ts · tests/unit/widget-drawer.test.ts
  - Decision(L2): Drag Add 는 dnd-kit 대신 자체 Pointer 이벤트(Drawer 가 편집 Grid 의 DndContext 밖이라 · 일반 모드에도 동작해야 함). Layout Engine previewDrop/placeAt 그대로 사용. Pointer 아래 칸 = 추가 위젯의 좌상단 칸. Reason: 일반/편집 모드 공통 · Context 분리. Affected: drawer/PreviewCard.tsx · useAddDragPreview.tsx · WidgetGrid · DesktopEditGrid
  - Decision(L2): Mobile [선택] = 즉시 맨 아래 Standard 추가 후 Sheet 닫음, [미리보기]는 Compact/Standard 탭 인라인(추가 동작 없음). Desktop [선택] = Size Preview 고정 열기, Preview Card 클릭/Enter/Space = Click Add. Reason: AC03/05/07/08 해석. Affected: drawer/WidgetDrawer.tsx
  - Decision(L1): 추가 결과 aria-live 는 DashboardPage 의 role=status(add-live), 강조 1.8초 ring.

### DEV-5-3 — 설정 › 데이터 관리 (JSON 내보내기 · 가져오기)
- Scope: `/settings/data` 내보내기/가져오기 전체 State(A–G), 백업 직렬화·zod 검증·단일 Transaction 대체 복원, 영수증 제외 처리, Layout/설정 포함.
- Related Screen IDs: 5-3
- Source: SET1 5-3(DM1–DM4, State A–G)·Mobile M1 M3; IA5 §5 5-3; DL ST5–ST8(HISTORY, 근거); FIN3 FIN-4-1-1 State C; TD-D20.
- Dependencies: DEV-1-3, DEV-4-5, DEV-6-2, DEV-5-2 (모든 데이터 Table + Layout/Settings 존재)
- Files/Modules: `src/domain/backup.ts` · `src/modules/settings/data/**`
- Acceptance Criteria:
  - [ ] AC01 [Happy] Given `/settings/data` When 본다 Then "데이터 내보내기" 카드(설명 "MY.ERP에서 직접 만든 데이터와 설정을 JSON 파일 하나로 저장합니다.", [데이터 내보내기], 예시 파일명 `myerp-backup-YYYY-MM-DD.json`), 포함/비포함 안내(포함: 일정 · 거래 · 카테고리(내 카테고리) · 예산 · 반복 결제 · 메모 · 할 일 · 설정(주 시작일) · Dashboard 위젯 Layout / 비포함: Gmail 원본 메일 · Google Calendar 외부 일정 · 외부 서비스가 원본인 데이터 · 영수증 이미지), "데이터 가져오기" 카드("백업한 JSON 파일로 복원합니다. 현재 MY.ERP 데이터는 모두 파일 내용으로 대체됩니다."), 안내 "JSON 전체 백업 / 복원만 제공합니다. 자동 · 예약 · Cloud 백업은 없습니다."가 있다. (Src: SET1 DM1–DM4)
  - [ ] AC02 [Happy] Given 데이터가 있음 When [데이터 내보내기]를 누른다 Then 진행 중 → 완료 State를 거쳐 `myerp-backup-{오늘}.json` 1개가 다운로드된다. 파일에는 앱 식별자 · schemaVersion · exportedAt · 일정(반복·제외 날짜 포함) · 거래(영수증 Blob 제외) · 내 카테고리만 · 예산 · 반복 결제 · 메모(+연결) · 설정 · Dashboard Layout이 있고 Gmail/영수증 이미지/외부 데이터는 없다. 서버로 전송되는 네트워크 요청은 0건이다. (Src: SET1 DM1 DM2 · TD-D20)
  - [ ] AC03 [Happy] Given [데이터 가져오기] When JSON 파일을 선택한다 Then 파일 선택(JSON만 선택 가능, [취소][검증]) → 검증 중("파일을 확인하는 중입니다…", 다른 Action 비활성) → 유효한 파일("복원할 수 있는 파일입니다." + 백업 일시 · 포함 항목 요약, [취소][복원]) 순서로 진행된다. (Src: SET1 State A B C)
  - [ ] AC04 [Interaction] Given [복원] When 누른다 Then "현재 데이터를 대체할까요?" / "현재 MY.ERP 데이터가 모두 파일 내용으로 바뀝니다. 되돌릴 수 없습니다. 필요하면 먼저 [데이터 내보내기]로 현재 데이터를 저장하세요." + [취소][대체하고 복원]이 표시된다(Merge 선택지 없음, Mobile은 Bottom Sheet). 확정 시 "데이터를 복원하는 중입니다…" → "복원이 완료되었습니다." + "영수증 이미지는 백업에 포함되지 않습니다." (Src: SET1 State D E F)
  - [ ] AC05 [Boundary] Given 복원 완료 When 데이터를 확인한다 Then 기존 데이터는 모두 파일 내용으로 대체(병합 아님)되고, 파일 안의 Dashboard Layout·주 시작일이 적용되며, 영수증이 있던 거래도 "첨부된 영수증 없음"으로 표시되고(Placeholder/깨진 이미지 없음), 진행 중이던 Undo는 정리된다. (Src: SET1 DM2 복원 후 · ST8 · FIN3 State C)
  - [ ] AC06 [Error] Given 손상된 JSON / 다른 앱 파일 / 필수 필드 누락·타입 오류 / 더 높은 schemaVersion / 참조 무결성 위반(존재하지 않는 카테고리 참조 등) 파일 When 검증한다 Then "복원할 수 없는 파일입니다." / "MY.ERP에서 내보낸 JSON 파일을 선택해 주세요." + [다른 파일 선택]이 표시되고 기존 데이터는 전혀 변하지 않는다. (Src: SET1 State G · TD-D20)
  - [ ] AC07 [Boundary] Given 복원 도중 쓰기 실패(fault 주입) When 진행한다 Then 단일 Transaction이 롤백되어 기존 데이터가 그대로이고 오류 State가 표시된다(반쯤 복원된 상태 없음). 파일의 Layout 값이 유효하지 않으면 해당 Device Layout은 Default로 복구되고 복원 자체는 진행된다. (Src: TD-D20 · POL2 §28)
  - [ ] AC08 [Persist] Given 데이터 → 내보내기 → 데이터 변경 → 가져오기 When 비교한다 Then 대상 Table 전체(거래 금액·날짜·카테고리 ID, 반복 규칙, 메모 Link, 예산 이력)가 내보낸 시점과 같다(Round-trip Test). (Src: SET1 DM2 포함 범위)
  - [ ] AC09 [Resp] Given Mobile When 본다 Then 내보내기/가져오기 Card가 세로 배치, 안내 "Gmail 원본 메일 · 외부 일정 · 영수증 이미지는 포함되지 않습니다.", 대체 확인은 Bottom Sheet이다. (Src: SET1 M1 M3)
  - [ ] AC10 [Boundary] Given 매우 큰 파일 · 빈 데이터 백업 · 한글/이모지 · 중복 ID When 처리한다 Then 크기와 무관하게 정상 처리 또는 형식 오류로 안전하게 종료되고 UI가 멈추지 않으며 빈 데이터 백업도 내보내기/복원이 된다. (Src: SET1 State G)
  - [ ] AC11 [A11y] Given 진행 State When 스크린리더 Then 검증 중·복원 중·완료·오류가 `role="status"`/`alert`로 안내되고 진행 중 버튼은 비활성이다. (Src: TD §13.2)
- Self Test: `npm run test -- backup` · `npm run test:e2e -- --grep "@5-3"`
- Validation Commands: `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build`
- QA Handoff 조건: AC01–AC11 구현 · Command PASS · 백업 Schema(zod) 위치 기재.
- Parallel Safe: No
- Human Checkpoint: No
- Technical Risk: 높음 — 파괴적 복원의 원자성, 참조 무결성 검증, 모든 Table/Layout/Settings 포괄. 이후 Schema 변경 시 Version 처리 필요.
- Evidence: (Command → Result → Reference)
  - `npm run check` → PASS (vitest 30 files / 245 tests, build OK) · `npx playwright test tests/e2e/set53.spec.ts` → 25 pass / 2 skip(mobile 전용 skip) · g01(경로 렌더 기대값을 data-page로 갱신)/set51/set52 pass.
  - 백업 Schema(zod) 위치: `src/domain/backup.ts` (backupSchema · checkIntegrity · buildBackup · restoreBackup) · UI `src/modules/settings/data/DataPage.tsx` · 테스트 `tests/unit/backup.test.ts` · `tests/e2e/set53.spec.ts`.
  - Decision(L2): 백업 포맷 {app:'myerp', schemaVersion:1, exportedAt, data:{6 table}, settings, dashboardLayout} / Reason: TD-D20 / Affected: backup.ts. 영수증 receiptId는 Schema에서 제외(파일에 있어도 폐기). 메모 연결(linkedEventId 등)은 기존 앱이 삭제된 대상을 허용하므로 참조 강제 안 함. 잘못된 Layout은 parseStoredLayout로 Device별 Default 복구. 복원 쓰기 실패 주입 = `*.write` fail(Transaction 중간 throw → Rollback), `restore.write` delay는 Transaction 밖에서 처리.

### DEV-G-05 — Visual Re-skin (Design_1.md · DB42)
- **Required**: Yes · **Parallel Safe**: No (전 화면 공통 파일 수정) · **Human Checkpoint**: Yes (Re-skin 완료 Preview 보고: Desktop/Mobile 대표 화면) · **Dependencies**: 모든 기존 DEV DONE (Stage 8 PASS 상태에서 재개)
- **Scope**: Visual만. `src/ui/tokens.css` · `typography.css` Token 재정의, 컴포넌트의 하드코딩 색/radius/shadow 클래스 전수 치환, 폰트 Dependency 정리(Noto Serif KR · Space Mono 제거). Screen ID · Navigation · 기능 · Widget · Layout · Grid · Density Token · Product Policy는 변경 금지. Landing 전용 요소(Hero 대형 제목 · Logo Strip · Blob · Social Sign-in · Gradient) 적용 금지.
- **Source**: `docs/design/references/Design_1.md`(REFERENCE ONLY) · tech-design TD-D08/TD-D19/§14(Token 표 = 구현 기준) · decision-log DB42 · POL2 C §4(Density) · TD §13(A11y).
- **Acceptance Criteria**
  - AC01 [Scope] Given 전 src, When `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(|\b(red|amber|gray|slate|neutral|black|white)-[0-9]*" src` (tokens.css 제외), Then 컴포넌트 내 하드코딩 색 0 (Tailwind 기본 팔레트·`bg-black/*`·`shadow-*`의 중립 Black 0).
  - AC02 [Happy] Given tokens.css, Then Color = TD §14.3 표(Canvas #f8f9fb · Paper #fff · Ink #0b3558 · Primary #006bff · Slate #476788 · Hairline #d4e0ed · Pebble #f0f3f8 · Badge #e6f0ff/#004eba), 텍스트 색에 #000/#222 0.
  - AC03 [Happy] Primary Button = Signal Blue 채움 + White 글자, Dark/Destructive = Ink Navy 채움, Input = Pebble 채움 + 8px, Control/Button radius 8px, Card/Widget/Modal/Drawer radius 16px, Badge/Chip 9999px, Active Nav = Badge 배경 + Cobalt 글자.
  - AC04 [Happy] Card/Widget = Paper + Hairline + Blue-tinted 다층 Shadow(rgba(71,103,136,…)); Dropdown/Popover/Modal/Drawer/Drag Overlay도 Blue-tinted Shadow. 중립 Black Shadow 0. Backdrop = Navy 틴트.
  - AC05 [Happy] 폰트 = Pretendard 단일(Self-host), 페이지 제목 Serif 제거, 숫자·시각 tabular-nums. `@fontsource-variable/noto-serif-kr` · `@fontsource/space-mono` 제거 후 build 성공, dist·src·index.html 외부 Font/CDN 0.
  - AC06 [A11y] 3 Viewport 전 Route + Overlay axe Serious/Critical 0(color-contrast 포함), Focus Ring = 2px Primary 가시, 의미 색(Warning/Event/Destructive/Now)은 ⚠·Label 병행 유지.
  - AC07 [Boundary] Layout/Density 불변: `--row-min-h:26px`·`--row-pad-y:3px`·Grid Token 값 불변, 기존 e2e(Layout·Overlap·가로 Scroll 0) 전부 PASS, Vitest 245/245 유지.
  - AC08 [Resp] Desktop 1280×800 · Tablet 900×1000 · Mobile 390×844 대표 화면(Dashboard · Calendar 월/일 · Finance · Memo · Mail · Settings · 주요 Overlay) 스크린샷 Evidence.
- **Validation Commands**: `npm run check` · `npm run test:e2e` (axe 포함 Project 3종) · 위 AC01 grep · `npm run build && grep -rE "fonts.googleapis|fonts.gstatic|cdn" dist index.html`
- **Technical Risk**: 대비 부족(Slate/Mist/Primary on Badge) · 폰트 교체로 Text 폭 변화에 의한 Layout Wrap · `text-canvas`/`bg-canvas` 의미 분리(Canvas=Page, Paper=Surface) 누락.
- **Implementation Hint (dev-lead L2)**: `bg-canvas`(표면용)→`bg-paper`, `text-canvas`→`text-paper`, `bg-ink`(Primary 버튼)→`bg-primary`(Dark 버튼만 `bg-ink`), `text-text/NN`→`text-slate`, `bg-text`→`bg-ink`, `red-600`→`now` Token, `bg-black/NN`→`bg-ink/40`, Widget/KPI Card=`bg-paper border border-border shadow-card`.
- Evidence (Final, 2026-12-09): BUG-G-05-01/02 RESOLVED(main c8d47b2, PR #4) · QA-G-05-01~08 DONE · QA-REG-18 DONE · npm run check exit 0 (Vitest 246/246) -> DONE
- Evidence (Self Test):
  - `npm run check` -> PASS (vitest 245/245 · build OK) · `npm run test:e2e` 3 project -> 768 pass / 84 skip / 15 fail 중 전부 (a) 테스트의 구 Token 의존(Space Mono/Noto Serif 폰트 기대 · border-red-600 -> selector를 Pretendard/border-now로 갱신, 기능 기대값 불변) (b) 고부하 timeout flaky -> cal21/cal23/g01/mail31 단독 재실행 161 pass / 7 skip / 0 fail. axe(color-contrast 포함) PASS.
  - AC01 grep(하드코딩 Hex/rgb/Tailwind 기본 팔레트/bg-black, src - tokens.css 제외) -> 0 · `grep -rE "fonts.googleapis|fonts.gstatic|cdn" dist index.html` -> 0 · Noto Serif/Space Mono 참조 grep 0 (package.json에서 제거).
  - Screenshot: docs/design/screenshots/reskin/{desktop,tablet,mobile}-{dashboard,calendar-month,calendar-day,finance,finance-budget,memo,mail,settings,overlay-tx-detail}.png (직접 확인: 겹침/가독성 이상 없음).
  - Decision(L2): Token 값은 TD §14.3 그대로(대비 조정 불필요) / Shadow: --shadow-card=Link card 3층, sm=card, lg=Button 3층, xl/2xl=Elevated Card 3층 / Segmented 선택=surface-3+ink, Chip·Nav Active=badge+badge-ink, 선택일/오늘=primary, 차트 수입 막대=primary(지출은 기존 빗금 패턴 유지) / 진행바 Track=surface-2 / 사이드바 로고·Topbar 제목 Serif -> Pretendard 600 / Affected: src/ui/tokens.css typography.css 및 55개 컴포넌트, tests/e2e/g01·cal21.

---

## Traceability — Screen ID → DEV (v1 구현 대상)

| Screen ID | DEV | | Screen ID | DEV |
|---|---|---|---|---|
| 1-1 | DEV-1-1 · DEV-1-1-W | | 4-1 | DEV-4-1 |
| 1-1-2 | DEV-G-02 | | 4-1-1 | DEV-4-1 (+4-3 Edit 교체, 6-2 연결 줄) |
| 1-1-3 | DEV-G-03 | | 4-1-2 | DEV-4-1 |
| 1-1-4 | DEV-G-04 | | 4-1-3 | DEV-4-1-3 |
| 1-2-1 ~ 1-2-5 | DEV-1-2 | | 4-2 · 4-2-1 | DEV-4-2 |
| 1-3-1 · 1-3-2 | DEV-1-3 | | 4-3 | DEV-4-3 |
| 1-3-3 (Policy) | DEV-G-01 Token · DEV-1-1 Footprint · DEV-1-2 Engine | | 4-4 | DEV-4-4 |
| 2-1 · 2-2 | DEV-2-1 | | 4-5 · 4-5-1 | DEV-4-5 |
| 2-3 · 2-3-1 · 2-4 · 2-4-1 | DEV-2-3 | | 5-1 · 5-1-1 | DEV-5-1 |
| 3-1 · 3-2 | DEV-3-1 | | 5-2 | DEV-5-2 |
| 6-1 · 6-2 | DEV-6-1 | | 5-3 | DEV-5-3 |
| 6-2-1 · 연결 | DEV-6-2 | | Global Nav (IA5 §8) | DEV-G-01 |

**의도적 제외(구현 안 함 · Work Unit 없음 · QA는 `Scope` Case로 "존재하지 않음"만 확인)**: 2-1-1 Calendar Filter(Reserved) · Google Calendar 전체 · 일정 Category · 예정 결제↔Calendar 표시 · Dashboard 1-1-1(Hold) · IA/Wireframe의 Entry Reference 번호(1-1-5a/5b/6/7 = Canonical 4-1-2 / 4-2-1 / 6-1 / 6-2로 구현) · Gmail API/OAuth/Sync · Phase 2 Backlog 전부.
