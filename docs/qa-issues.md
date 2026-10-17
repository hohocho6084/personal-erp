# QA Issues
<!--
[Ownership] qa-tester가 작성하고 OPEN / RESOLVED를 결정한다. FAIL만 기록하고, 해결돼도 삭제하지 않는다.
            Developer는 Fix Commit 기입, Retry +1, FIXING / READY_FOR_RETEST 전환만 한다.
[ID]        특정 DEV에 귀속되면 BUG-{DEV 숫자}-nn (예: BUG-4-5-1-01).
            특정 DEV 하나로 귀속하기 어려운 Regression/Cross-module 문제는 BUG-REG-nn. 세션이 바뀌어도 ID를 바꾸지 않는다.
[Retry]     Final Regression BUG의 수정 시도 횟수. 기본 0/3, 수정 시작(FIXING 진입) 시 +1.
            3/3 이후에도 FAIL이면 dev-lead로 Escalate한다. 세션이 바뀌어도 초기화하지 않는다.
            새 원인이라 별도 Cycle이 필요할 때만 dev-lead가 근거를 기록하고 초기화한다.
            (Feature QA BUG의 Retry는 development-checklist의 QA Retry를 쓴다.)
[Status]    OPEN → FIXING → READY_FOR_RETEST → (QA Retest) RESOLVED | OPEN
[Severity]  Critical | Major | Minor
[Retest]    Retest 시작 시 qa-checklist Case = RETEST. PASS면 Issue RESOLVED + Case DONE. FAIL이면 Issue OPEN + Case FIX_REQUESTED.
-->

| Issue ID | QA ID | Severity | Repro | Expected | Actual | Status | Retry | Fix Commit | Retest |
|---|---|---|---|---|---|---|---|---|---|
| BUG-4-1-01 | QA-4-1-06 | Minor | `/finance` finance-basic → 스타벅스 Row 클릭 → 상세 Drawer/Sheet 하단 버튼 위치 확인 (Desktop 1280 / Mobile 390) | Source(FIN3 D7·D8·Field 순서 "수정 / 삭제", AC12 "[수정] [삭제]", 수정=Main Action 하단 좌측)대로 [수정]이 앞(좌측), [삭제]가 뒤 | [삭제]@x1138, [수정]@x1204 — 삭제가 좌측, 수정이 우측(DOM 순서도 삭제→수정) | RESOLVED | - | 8768d1e | PASS 2026-10-16 (8768d1e): Playwright Desktop1280/Mobile390 |
| BUG-4-1-02 | QA-4-1-10 | Minor | finance-basic 로드 후 `__myerp.fault.set({target:'transactions.read',mode:'fail'})` → 다른 Route 갔다가 /finance 재진입 | 읽기 실패 시 목록 InlineError+재시도 외에 KPI·요약이 사실과 다른 값을 확정값처럼 보이지 않음(Skeleton 유지 또는 "-"/오류 표기) | 목록은 "거래를 불러오지 못했습니다. [다시 시도]"(재시도 시 복구 OK)이나 KPI가 "이번 달 수입 ₩0 / 예산 예산 미설정 / 이번 달 지출 ₩0 / 남은 예산 -", 요약 "이번 달 지출이 없습니다."로 표시(실제 예산 ₩2,000,000·지출 ₩1,240,000) | RESOLVED | - | 8768d1e | PASS 2026-10-16 (8768d1e): Playwright Desktop1280/Mobile390 |
| BUG-4-1-03 | QA-4-1-05 | Minor | /finance 에서 지출 버튼 → 카테고리 Select 식비 → 결제수단 Select 신용카드 → 검색어 입력을 대기 없이(0ms 간격, Playwright) 연속 실행 후 URL 확인(8회 중 6회). 50ms·150ms 간격은 각 8/8 정상 | 연속 조작에도 모든 Filter가 AND로 URL에 유지 | 일부 Filter(category 또는 method)가 URL에서 유실 — FinancePage.tsx `useEffect(() => { latest.current = sp })`가 직전 update로 앞서간 `latest` ref를 아직 갱신 안 된 오래된 `sp`로 되돌려 다음 update가 유실된 상태 위에 쌓임(추정) | RESOLVED | - | 8768d1e | PASS 2026-10-16 (8768d1e): Playwright Desktop1280/Mobile390 |
| BUG-4-1-3-01 | QA-4-1-3-07 | Minor | `/finance?category=cat_my_pet` (반려동물 카테고리 존재) → [카테고리 관리] → 반려동물 [삭제] → [삭제] 확인 → [닫기] → 브라우저 주소창(URL) 확인 (Desktop 1280) | 선택 카테고리 삭제 시 카테고리 Filter만 전체로 초기화하고, URL Query에서도 해당 `category` 값이 제거된다(기간·유형·방식·검색어 유지). Filter 상태는 URL Query가 기준(FinancePage) | Filter UI는 "전체"로 바뀌고 목록도 전체 표시되나 URL은 `/finance?category=cat_my_pet&type=expense&method=cash&q=`처럼 삭제된 카테고리 ID가 남음 (URL과 화면 Filter 상태 불일치). 현재 parse가 없는 ID를 무시해 표시상 문제는 없음 | RESOLVED | 1/3 | 1910fff | PASS 2026-10-17 (1910fff, feature 기준): 반려동물 삭제 후 주소 category 제거·나머지 Query 유지, stale category 진입 시 정리 OK, E2E fin413 17 pass/1 skip · 회귀 @4-1+@4-3 141 pass/3 skip · npm run check PASS |
| BUG-REG-01 | QA-4-2-02 | Minor | `/finance/budget` 또는 `/finance` 에서 9월 지출 1건 ₩580,000, 예산 ₩2,000,000 설정 (Clock 2026-09-16, Desktop 1280) → 남은 예산 카드 사용률 텍스트 확인 | 사용률 = 지출 ÷ 예산 = 29.0% → 내림 "29% 사용" (4-1 KPI와 4-2 동일 값) | "28% 사용" 표시 (남은 예산 ₩1,420,000은 정확). 원인 추정: `src/domain/budget.ts` `budgetView`의 `Math.floor(ratio * 100)` 부동소수점 오차(0.29*100 = 28.999…). 같은 오차로 580,000 · 1,140,000 · 1,160,000 · 2,260,000 · 2,280,000 등 Step 1,000 기준 7개 값이 1% 낮게 표시. 상태(Warning/100%/Over) 임계는 영향 없음 | RESOLVED | 1/3 | 02d9eea | PASS 2026-10-17 (feature/DEV-4-2-budget, 02d9eea): 580,000/2,000,000 → 29% 사용 (4-2·4-1 KPI 동일) · 임계 회귀 없음 · npm run check PASS |
| BUG-4-4-01 | QA-4-4-08 | Minor | `/finance/reports` (기준 2026-09-16, Desktop 1280) · 2026-08 지출 1건 ₩999,500 + 2026-09 지출 1건 ₩1,000,000 Seed → 월별 추이 수치 표 [지출] 행 확인 | 금액 압축 표기가 올바른 단위로 표시됨 (예: 999,500 → "1M"). "1000k" 같은 단위 넘침 표기 없음 (AC08 "금액 압축 표기가 올바르다") | 999,500 → "1000k" (표 Aug 열), 수입 999,999 → "1000k". 원인 추정: `src/domain/reports.ts` `compactAmount` 가 999.5 이상 k 값을 반올림 후 M 승격 없이 출력 | READY_FOR_RETEST | 1/3 | 0aac9d4 | - |
| BUG-4-4-02 | QA-4-4-08 | Minor | `/finance/reports?range=12` (기준 2026-02-10, Fixture finance-reports-12, Desktop 1280) → 월별 추이 차트 x축 라벨 확인 | 기간 첫 달과 1월은 연도 포함 "2025.03월" · "2026.01월" (L2 Decision 및 수치 표와 동일) 로 차트에도 연도 경계 표시 | 차트 라벨 "03월"…"12월", "01월", "02월*" (연도 없음). 연도는 수치 표 헤더에만 표시. 원인 추정: `src/ui/charts/TrendChart.tsx` `d.label.slice(-3)` 가 연도 부분을 잘라냄 | READY_FOR_RETEST | 1/3 | 0aac9d4 | - |
| BUG-4-4-03 | QA-4-4-08 | Minor | `/finance/reports?range=12` (기준 2026-02-10, Fixture finance-reports-12, Mobile 390) → 월별 리스트 "07월"(2025.07 지출 0) 행 확인 | 지출 0인 달은 "0"으로 표시 (AC08 "0인 달은 막대 없이 0으로 표시") | "-0" 표시 (ReportsPage 모바일 리스트 `-{compactAmount(...)}` 가 0에도 부호 출력). Desktop 표는 "0"으로 정상 | READY_FOR_RETEST | 1/3 | 0aac9d4 | - |
