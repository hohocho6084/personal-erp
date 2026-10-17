# QA Checklist
<!--
[Ownership] qa-tester만 Case 상태를 바꾼다. 테스트하지 않은 Case를 PASS/DONE으로 바꾸지 않는다.
[생성 시점] Tech Design 확정 시 Manifest CURRENT Source + Work Unit Source + Acceptance Criteria로 미리 TODO 생성.
[QA Status] TODO → TESTING → PASS → DONE   (비적용 확인 시: → N/A)
            TESTING → FAIL → FIX_REQUESTED  (qa-issues에 Issue OPEN)
            Retest 시작 시 FIX_REQUESTED → RETEST
              RETEST PASS → DONE (Issue RESOLVED)
              RETEST FAIL → FIX_REQUESTED (Issue OPEN)
[N/A]       Current Product Source 기준으로 실제로 적용되지 않는 Case만 qa-tester가 지정한다.
            조건: Required=No와 함께 쓰고, Evidence에 사유를 반드시 적는다. 테스트를 피할 목적으로 쓰지 않는다.
            Coverage 준비 단계에서 처음부터 적용되지 않는 Case는 만들지 않는 것이 기본이다.
            N/A는 Case를 만든 뒤 검토 과정에서 적용되지 않음이 확인된 경우에만 쓴다.
[Required]  기본 Yes. 선택 범위일 때만 No(근거 기록). 필수 검증을 피하려고 No로 바꾸지 않는다.
[완료 Gate] 대상 범위의 Required Case 중 TODO·TESTING·PASS·FAIL·FIX_REQUESTED·RETEST = 0 (모두 DONE).
            Terminal(종료) 상태는 DONE과 N/A다. N/A는 Required=No Case에만 쓸 수 있다.
            미충족이면 "QA 완료"라고 보고하지 않는다.
[Type]      Feature | XFlow | Regression | Negative | Policy | Responsive | Navigation | Scope(Out-of-Scope/Phase2 미구현) | Auto
-->

- 생성: 2026-10-16 (qa-tester, Coverage 모드) · 기준 = `docs/development-checklist.md` Acceptance Criteria(총 319개)·Manifest CURRENT.
- Source 열: `DEV-xx ACnn (Src: …)` — AC 번호가 해당 Case의 판정 기준이며 Src는 AC에 기재된 근거 ID(약칭은 development-checklist 상단 참조).
- Viewport: Desktop 1280×800 / Tablet 900×1000 / Mobile 390×844. Test Hook(`window.__myerp`)으로 시계·Seed·장애 통제.

| QA ID | Required | Source/DEV ID | Scope | Type | Status | Evidence | Issue |
|---|---|---|---|---|---|---|---|
| QA-G-01-01 | Yes | DEV-G-01 AC01–04, AC08, AC25 (Src: IA5 §2; §8 Desktop; §3 Sitemap 순서 주석; §8; TD §4; IA5 §8; §10 B; SET1 S2; M1; IA5 §8 상단바; Mobile "검색·알림은 각 P…) | Sidebar 6모듈 · Route 이동 · Finance/Settings 탭 · 상단바 자리 · 연동 박스 이동(Desktop) | Navigation | DONE | Desktop 1280: Sidebar 링크 대시보드·캘린더·메일·가계부·메모·할 일·(hr)·설정+연동 박스, Active aria-current → 클릭 6모듈 URL 이동, 설정→/settings/integrations → /finance 탭 4개 이동(리포트 Sidebar 없음) · /settings 탭 3개·Redirect → 박스 클릭 /settings/integrations, '연동 예정 Gmail · Google 캘린더' → 상단바 searchbox·알림·+ 빠른 등록 확인 (Playwright script, Console err 0) (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-02 | Yes | DEV-G-01 AC05–07 (Src: IA5 §8 Mobile; IA5 §8 Mobile 더보기; TD-A03; FIN3 Tablet) | Responsive Shell: Bottom Nav(≤767) · 더보기 Sheet · Tablet Rail(768–1023) | Responsive | DONE | Bp 767/768/1023/1024 측정: 767 Bottom Nav만, 768 Rail 64px·BottomNav 0, 1023 Rail, 1024 Sidebar 224px+박스 → Mobile Bottom Nav 5개·＋ 빠른 등록 → 더보기 Sheet 4항목(메모·할 일/메일/설정/연동 상태) 선택 시 /memo·/settings→integrations 이동+Sheet 닫힘 → Mobile 헤더 아이콘 통합 검색·알림(searchbox 없음) (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-03 | Yes | DEV-G-01 AC09–10 (Src: TD §13.1; IA5 §5; CAL2 D14–D16; TD §4) | NotFound · 전 Route 렌더 · Console Error 0 · 2-1-1 미존재 | Navigation | DONE | 3 Viewport × 16 URL(전 Route+/search+미존재 3종): Placeholder/NotFound(대시보드 이동 링크) 렌더, Console/pageerror 0, 외부요청 0, /calendar/new·/calendar/2-1-1 NotFound(2-1-1 Route 없음) (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-04 | Yes | DEV-G-01 AC11–13 (Src: IA5 §9; FIN3 FIN-4-1-3 M1 Close; TD §13.2; FIN3 4-1-1 ⑩ Layer; IA5 §5 Modal 중첩 예외; FIN3 4-5-1) | Overlay: Modal(ESC/Backdrop/Focus Trap) · Drawer Non-modal 352px · Sheet+ConfirmDialog 중첩 | Feature | DONE | Modal: ESC/Backdrop/✕ 닫힘+Focus 알림 버튼 복귀(rAF 후), Tab/Shift+Tab 8+4회 모두 dialog 내 → Drawer(aside aria-modal=false) 352px(Desktop/Tablet 900), 열린 채 Sidebar 링크 이동 가능·ESC/✕ 닫힘 → Mobile Sheet Backdrop/✕/ESC 닫힘, Sheet 위 Confirm: Sheet data-dimmed·inert, Focus Confirm 내, ESC 시 Confirm만 닫힘, 확인/취소 후 Sheet 유지 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-05 | Yes | DEV-G-01 AC14 (Src: FIN3 D11 연속 삭제; CAL2 D7) | 단일 Slot Toast · Undo 5초 만료 | Feature | DONE | toast A→B: 1개(B)만 → undo 삭제됨1→2: 2만, 1 restore 미호출 → 5.37s 후 소멸 → 소멸 후 되돌리기 없음 → 5초 내 [되돌리기] 클릭 restore 호출·Toast 소멸 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-06 | Yes | DEV-G-01 AC15–16 (Src: POL2 C §4 Density Token; TD-D19; TD §14.2) | DensityRow Token · Font Self-host(외부 CDN 0) | Feature | DONE | --row-min-h 26px/--row-pad-y 3px; DensityRow 렌더(컨테이너 60/200/700px) 높이 28·패딩 3px 불변 → 로드 후 Pretendard Variable·Noto Serif KR Variable(200–900, 300 포함) loaded, Space Mono 400 @fontsource self-host(미사용 페이지라 지연 로드), 외부 요청 0, src에 CDN 문자열 0 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-07 | Yes | DEV-G-01 AC17, AC21 (Src: TD §7.1; SET1 5-2 G2 기본값; TD §7.2) | Dexie Schema v1 전 Table 재로드 유지 · weekStart 기본 월요일/localStorage 동기 | Feature | DONE | Hook seed 7 Table 각 1건 → reload 후 count 모두 1, tables=TD §7.1 7개 일치 → weekStart 기본 mon, localStorage myerp.settings.v1, 다른 탭 sun 동기·reload 유지, reset 후 mon (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-08 | Yes | DEV-G-01 AC19–20 (Src: TD-D10; TD-D14) | Test Hook: setNow/reset · fault fail/delay | Feature | DONE | setNow('2026-09-01T09:00') → nowStr 2026-09-01, reset → 2026-10-16(실제) → fault fail: writeTx rejected 'Injected failure', rows 0 → delay 1200ms: 1203ms 후 완료 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-09 | Yes | DEV-G-01 AC18 (Src: TD-D10; TD-D09) | 운영 빌드에 __myerp/MockProvider/Mock Seed 미포함(Dev는 존재) | Negative | DONE | npm run build → grep -rlE '__myerp/MockProvider/installTestHooks' dist 0건; Dev 서버 window.__myerp 존재 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-10 | Yes | DEV-G-01 AC22 (Src: IA5 §1 State 원칙) | Skeleton/EmptyState/InlineError Primitive 계약 | Feature | DONE | dev 모듈 직접 mount(컨테이너 60/200/700px): Skeleton aria-busy=true, EmptyState 문구+CTA 버튼, InlineError role=alert 문구+[다시 시도] 슬롯; tests/component 통과(npm run check 19/19) (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-11 | Yes | DEV-G-01 AC23 (Src: TD §13.2) | Shell A11y: Landmark · axe Serious/Critical 0 (3 Viewport) | Feature | DONE | axe(@axe-core/playwright) 3 Viewport × (/ , /finance, /settings/general, Overlay 열림) violations 0; header(banner) 1·nav·main 1 (QA 2026-10-16, f1d00dc) | - |
| QA-G-01-12 | Yes | DEV-G-01 AC24 (Src: TD-D03) | 신규 clone npm install + npm run check PASS | Auto | DONE | git clone feature/DEV-G-01-scaffold(Node 20.18.1) → npm install EBADENGINE/engine 경고 0 → npm run check exit 0 (typecheck·lint·vitest 19/19·build) (QA 2026-10-16, f1d00dc) | - |
| QA-2-1-01 | Yes | DEV-2-1 AC01–03 (Src: CAL2 2-1; D14; IA5 2-1-1 Reserved; CAL2 요일 헤더; SET1 G1; CAL2 오늘 Cell) | 월 뷰 헤더 · 요일 순서(주 시작일) · 오늘 Cell · Filter/Toggle 미존재 | Feature | DONE | 1280: 헤더 '2026년 9월 ▾'·‹·›·오늘·+ 일정, 요일 월~일(토·일 색 구분), 오늘 Cell 2px solid+배경, 타월 오늘표시 0, Sun 시작 일~토 · 필터/View Toggle 없음 → DOM/computed style (QA 2026-10-16, 50d8757) | - |
| QA-2-1-02 | Yes | DEV-2-1 AC04–06 (Src: CAL2 ‹ 이전 월; CAL2 2-1 StatePicker; D11; D13; CAL2 [오늘]) | 월 이동 ‹ › · Year/Month Picker · [오늘] (Route/Query 유지) | Navigation | DONE | ‹›→?month=2026-10/11, 오늘→2026-09, Picker ▴·aria-expanded·연도 ‹ › URL 불변·월 선택 시 닫힘+URL 갱신·ESC/바깥 클릭 닫힘·history back/forward 정상, /calendar 유지 → DOM/URL (선택 라벨은 렌더 100ms 지연 후 반영, 문제 없음) | - |
| QA-2-1-03 | Yes | DEV-2-1 AC07–09 (Src: CAL2 2-1 설명 "최대 3건"; CAL2 종일 일정; 일정 Preview; CAL2 D9; Cell ＋) | Cell Preview 5건 처리 · 종일/시간 표기 · Cell/더보기 → 일 뷰 | Feature | DONE | 9/16 5건→3 Preview+'+ 2개 더', Cell 높이 112 동일, 종일 '종일 ·' 검정 바/시간 4px 좌측 바, 긴 제목 ellipsis·nowrap, Cell/더보기→/calendar/day/날짜, ＋ opacity 0→hover 1, ＋ 클릭 무동작 → DOM/computed | - |
| QA-2-1-04 | Yes | DEV-2-1 AC10, AC18, AC23 (Src: CAL2 선택 날짜 Cell; 이전/다음 달 날짜; CAL2 2-2 State Picker; D12; CAL2 [‹ 월간 보기]) | Return Context: 일 뷰 ↔ 월 뷰 선택 월/날짜 유지 · ‹ 월간 보기 · 일 뷰 ‹ › | Navigation | DONE | 일 뷰→‹ 월간 보기→?month=2026-09&sel=2026-09-22 점선+배경 선택, 월 이동 시 선택 0, 회색 8/31·10/1 클릭→해당 월 이동+선택, 일 뷰 ‹ ›·Date Picker(날짜 선택 즉시 닫힘·오늘로)·12/31→2027-01-01 → URL/DOM (일 뷰 9/5 요일은 토요일로 정확, 문서 예시 '금요일'은 달력상 오기 → Spec Resolved: 실제 달력) | - |
| QA-2-1-05 | Yes | DEV-2-1 AC11, AC14 (Src: CAL2 2-1 하단; CAL2 2-3-1; 2-4-1) | 월 합계 N건/범례 · 반복 일정 전개(매일/주/월/년·종료) | Feature | DONE | 월 합계 '9월 일정 11건'(basic)/16건(recurring, 수동 계산 일치)+범례(시간 일정·종일), 매일(until·exdate 9/3 제외)·매주 월목·매월·매년 월/일 뷰 동일 반영, 종료 후 미표시 → DOM | - |
| QA-2-1-06 | Yes | DEV-2-1 AC12, AC22 (Src: CAL2 State ①; CAL2 State ②) | Empty: 월 0건 · 일 뷰 일정 없음 | Feature | DONE | 0건: Grid/헤더 유지+'아직 등록된 일정이 없습니다'+[+ 첫 일정 추가](무동작 OK), 일 뷰 시간축 유지+'이 날에는 예정된 일정이 없습니다 · + 일정 추가' → DOM/screenshot | - |
| QA-2-1-07 | Yes | DEV-2-1 AC13 (Src: CAL2 State ③) | Loading: 조회 지연 시 Header/Grid 유지 Skeleton | Feature | DONE | fault delay 2.5s: 이동/Picker 선택 직후 헤더·Grid·‹ › Selector 조작 가능, 일정 영역 35 Skeleton, '불러오는 중…' 전체 교체 없음, 해제 후 Skeleton 0; 5회 연속 클릭 정상; fault fail 시 '일정을 불러오지 못했습니다 다시 시도' 표시 → DOM/loading.png | - |
| QA-2-1-08 | Yes | DEV-2-1 AC15 (Src: TD-A09; TD §8) | 반복 경계: 월 31일 · 윤년/평년 · 2/29 · 연말→연초 | Negative | DONE | 커스텀 Seed: 매월31→2/28·4/30·6/30·3/31, 매월30→2/28(평년), 윤년 2028-02-29, 매년 2/29→평년 2/28·윤년 2/29, 12→1월 일/주 반복 연속·URL 연도 증가 → DOM | - |
| QA-2-1-09 | Yes | DEV-2-1 AC16 (Src: CAL2 M; D10) | Mobile 월 뷰 Dot(최대 3) · 종일 ▪ · 더보기 | Responsive | DONE | 390: Selector '2026. 9 ▾', Cell 숫자+Dot 최대 3(9/17 3개), 종일 ▪(9/11·9/25), 4건 이상 숫자(5·6), 터치 타깃 46px/버튼 44px, Picker Sheet(✕)·월 선택 즉시 닫힘, 가로 overflow 없음, Tablet 900도 정상 → screenshot mob.png | - |
| QA-2-1-10 | Yes | DEV-2-1 AC17, AC19–21 (Src: CAL2 2-2; D8; CAL2 현재 시각 라인; CAL2 D3; CAL2 빈 시간대) | 일 뷰: 헤더 · 현재 시각 · 겹침 2열 · 빈 시간대 점선 | Feature | DONE | 헤더/‹ 월간 보기/일정 N건/종일 고정/Space Mono 좌정렬/06:00 시작(scrollTop 0 → 00시 스크롤), 오늘 빨간 라인(스크롤 위치 내)·타일자 없음, 겹침 2열+'+1'(3건)·Mobile 세로 Stack, 빈 시간대 점선 '클릭해 추가'/'탭해 추가' → DOM/screenshot (Mobile Stack이 블록 아래 행으로 확장되나 D3 '가독성 우선' 범위로 판단) | - |
| QA-2-1-11 | Yes | DEV-2-1 AC24 (Src: IA5 §9; TD §4) | URL month Query 새로고침 유지 · 잘못된 값 Fallback | Feature | DONE | ?month=2026-11 직접 진입/reload 유지, month=2026-13·abc·00·빈값·99999-01·2026-1·2026-02-30 및 day/2026-13-01·abc·02-30·9-5 모두 오류 없이 오늘 기준 Fallback, 일 뷰 reload 유지, Console error 0 → URL/DOM | - |
| QA-2-1-12 | Yes | DEV-2-1 AC25 (Src: CAL2 Date Selector 상태 정의; TD §13.2) | 월 Grid 키보드 접근성(화살표/Enter) | Feature | DONE | Cell role=gridcell 이름 '9월 16일 수요일, 일정 5건', 화살표 ←→↑↓ 이동, Enter/Space→일 뷰, ESC 시 Selector 포커스 복귀, Selector Hover(bg 변화)/Focus(2px outline)/Active(▴·aria-expanded)/Picker Tab 진입 → DOM/computed | - |
| QA-2-3-01 | Yes | DEV-2-3 AC01, AC03, AC04, AC06 (Src: CAL2 2-3; CAL2 D1; 종일 토글; CAL2 D2; CAL2 [저장] Add) | 일정 추가 Form: 열기(Modal/Sheet) · 시간 비움=종일 · 종료 제안값 · 저장 후 복귀 | Feature | DONE | 3 Viewport: [+ 일정] → 필드 순서 제목*·날짜*·종일·시작·종료·반복·메모, 취소/저장, Desktop·Tablet Modal / Mobile 390×844 전체높이 Sheet(0,0,390,844), 시간 비움=종일, 14:00 입력 시 15:00 점선 제안(미확정), 저장 더블클릭 → 1건만 생성+Toast+모달 닫힘 (Playwright+Screenshot, Console err 0) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-02 | Yes | DEV-2-3 AC02, AC21 (Src: CAL2 2-3 필수; ⑩; TD-A08) | 검증: 제목 비움 · 종료<시작 | Negative | DONE | 제목 비움 저장 → '제목을 입력해 주세요' Inline·Form 유지·메모 유지, 종료<시작 → 오류 문구·0건 저장 (cal23 재실행 60 pass + 독립 spec 27 pass) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-03 | Yes | DEV-2-3 AC07, AC16 (Src: CAL2 State ④; CAL2 "삭제 실패도 같은 방식으로 Toast + 재시도") | 쓰기 실패(fault): 저장 · 삭제 시 데이터 보존 + 오류 안내 | Negative | DONE | fault events.write fail: 저장 → Form 내 alert '저장하지 못했습니다…'+입력 유지·0 row, 삭제 → Toast '삭제하지 못했습니다'·일정 11건 유지, 해제 후 재시도 성공 (3 Viewport) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-04 | Yes | DEV-2-3 AC05 (Src: CAL2 D17; 2-3 날짜; Navigation Flow) | 진입 경로별 날짜 Prefill | Feature | DONE | 월 [+ 일정]: 선택>오늘(9월 9/16)·타월 1일(10월→10-01, 날짜 Focus), Cell ＋ 9/22, Day [+ 일정] 그 날짜·시간 비움, 빈 시간대 클릭 → 날짜+시작 시각(06:00) (3 Viewport) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-05 | Yes | DEV-2-3 AC08 (Src: CAL2 [취소]) | Form 닫기/취소/ESC 폐기 + 호출 화면 복귀 | Feature | DONE | ✕/취소/ESC 모두 폐기·dialog 0·URL 유지(Day View)·row 수 불변·Focus [+ 일정] 복귀 (QA 2026-10-16, 04614e1) | - |
| QA-2-3-06 | Yes | DEV-2-3 AC09, AC10 (Src: CAL2 2-3-1; CAL2 [적용]) | 반복 설정 Popover/Sheet · 요약 텍스트 반영 | Feature | DONE | 옵션 5개 단일선택(반복 안 함·매일·매주·매월(같은 날짜)·매년), 매주만 요일 버튼·기본=일정 요일(수), 종료 없음/날짜 지정(횟수 없음), 적용 → '매주 월·목, 12/31까지' 요약, 취소·ESC 변경 없음, 저장 후 월 뷰 회차 표시, Mobile 반복=Sheet(하단 423px, 적용/취소≥44px) (Observation: Desktop은 Modal 내 인라인 패널 형태, Modal 높이 800에서 스크롤 필요 — Minor UI, 기능 정상) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-07 | Yes | DEV-2-3 AC11, AC12 (Src: CAL2 2-4; CAL2 D4; TD-A07) | 일정 상세 · 수정 Form(기존 값) | Feature | DONE | 월 Preview/일 뷰 카드/종일 칩 → 상세(제목·'2026년 9월 5일 (토)'·시간·종일·반복은 반복 일정만·메모 빈 값 숨김·Source 라벨 없음), 수정 → '일정 수정' 기존 값 Prefill, 저장 후 상세 복귀·변경 반영, 반복 일정 수정은 시리즈 전체 적용·새로고침 유지, 200자 제목 카드 말줄임/상세 줄바꿈 (QA 2026-10-16, 04614e1) | - |
| QA-2-3-08 | Yes | DEV-2-3 AC13–15, AC22 (Src: CAL2 2-4-1; D7; D6; CAL2 D7; TD §8; TD-A09) | 삭제: 단일 확인 · 반복 범위 선택 · Undo 5초 · 첫 회차 '이후 삭제' | Feature | DONE | 단일: 확인(제목·시간)·취소 시 상세 유지·삭제 후 Toast '일정을 삭제했습니다.'+되돌리기, Undo 복원, 5.34s 후 소멸·reload 후 삭제 유지, 반복: '이 일정만'(기본)/'이 일정 및 이후 일정'·'모든 반복' 없음, 이후 삭제 시 until=전날·첫 회차는 전체 삭제 (3 Viewport) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-09 | Yes | DEV-2-3 AC17 (Src: IA5 §9; CAL2 Navigation) | Return Context: Day View에서 연 Form/상세 후 Day View 유지 | Navigation | DONE | Day View에서 Form/상세 닫기·저장 후 /calendar/day/2026-09-05 유지, Month Preview 상세 → 수정 → 취소 시 상세 복귀 → ESC → /calendar?month=2026-09 유지, 닫힘 후 호출 카드 Focus 복귀 (QA 2026-10-16, 04614e1) | - |
| QA-2-3-10 | Yes | DEV-2-3 AC18 (Src: CAL2 State ① ②) | Empty CTA(+ 첫 일정 추가 / + 일정 추가) → Add | Feature | DONE | 월 빈 상태 [+ 첫 일정 추가] → Add(날짜 2026-09-16), Day 빈 날 [+ 일정 추가] → 그 날짜 Prefill (3 Viewport) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-11 | Yes | DEV-2-3 AC19 (Src: CAL2 M) | Mobile: Full-height Sheet Form · 상세 Sheet · 반복 Sheet | Responsive | DONE | 390×844: Form 전체높이 Sheet(0,0,390,844), 상세 하단 Sheet(y573,h271), 반복 Sheet(하단 423px), 취소/저장/적용/수정/삭제 높이≥44, 가로 스크롤 0, Screenshot 확인. Observation: 반복 Sheet 위 Form이 opacity 0.6 dim으로 배경 일 뷰가 비쳐 겹쳐 보임(G-01 중첩 설계, Minor) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-12 | Yes | DEV-2-3 AC20 (Src: TD-D05) | 추가·수정·삭제 새로고침 유지 | Feature | DONE | 추가(reload 후 1건)·수정(제목 변경 reload 후 유지)·삭제(reload 후 10건) 유지 (QA 2026-10-16, 04614e1) | - |
| QA-2-3-13 | Yes | DEV-2-3 AC23 (Src: TD §13.2) | Modal/Sheet Focus 이동·복귀 A11y | Feature | DONE | Form 열림 시 제목 Focus(날짜 Prefill 1일은 날짜 Focus), 상세는 ✕ 버튼 Focus, 닫으면 호출 요소 Focus 복귀, Tab 20회 Modal 내부, 오류 문구 aria-describedby 연결·axe Serious/Critical 0 (3 Viewport) (QA 2026-10-16, 04614e1) | - |
| QA-2-3-14 | Yes | DEV-2-3 AC24 (Src: CAL2 D14–D16; IA5 §14) | Out-of-Scope: Google Calendar Source/Filter/카테고리/예정 결제 미노출 | Scope | DONE | Form·월 뷰·일 뷰 텍스트에 Google/카테고리/예정 결제/필터/결제 0건, 상세 Source 라벨 없음 (Sidebar '연동 예정' 박스는 Shell 범위) (QA 2026-10-16, 04614e1) | - |
| QA-4-1-01 | Yes | DEV-4-1 AC01, AC02 (Src: FIN3 ①; 4-1-3 진입; FIN3 ②; ⑤) | 가계부 헤더 · KPI 4개 값 | Feature | DONE | 1280/900/390: h1 가계부·서브문구·+ 거래 입력, ≥768 카테고리 관리 노출 / 390 + 입력·⋯더보기→카테고리 관리 → KPI 4개(수입·예산·지출·남은예산 62% 사용) 합계 수기 대조 일치, 4열(1280)/2×2(900·390), 기간필터 변경해도 KPI 불변 (Playwright DOM, Console err 0) (QA 2026-10-16, 0583533) | - |
| QA-4-1-02 | Yes | DEV-4-1 AC03, AC04 (Src: FIN3 ② Budget State 경계값; TD-A14; FIN3 FIN-4-2 State A) | 예산 KPI 임계(50/90/92%…) 상태 · 예산 미설정 표기 | Policy | DONE | finance-budget-states: 2025-12 "예산 미설정"/남은 "-"/NaN 0 → 01 50% normal → 02 90% ⚠90% 사용 → 03 ⚠92% 사용 → 04 ₩0·100% 사용·Bar100 → 05 "예산 초과 ₩200,000 초과 110% 사용" Bar100 stop → 06 0% → 07 49999% Bar100 (DOM data-budget-state) (QA 2026-10-16, 0583533) | - |
| QA-4-1-03 | Yes | DEV-4-1 AC05 (Src: FIN3 ③) | 카테고리 요약 상위 4개/전체 보기 | Feature | DONE | 요약 식비 520,000 42%·구독 220,000 18%·생활 16%·교통 15% 금액순, 분모=월 전체 지출(합계 수기대조), 30일/직접기간 변경 시 요약 불변, 리포트 링크→/finance/reports, 수입 미포함, ≤480 3개·%숨김 (DOM) (QA 2026-10-16, 0583533) | - |
| QA-4-1-04 | Yes | DEV-4-1 AC06, AC10 (Src: FIN3 ④; FIN3 ⑧ ⑨) | 거래 목록 보조 텍스트 · 날짜 Group Header(최신순) | Feature | DONE | "16건 · 2026.09.01 ~ 2026.09.30" · 그룹 최신순 "9월 16일 · 오늘 −₩34,000"/"어제"/지출0 그룹(9/10 수입만) 금액 숨김, Row=거래명·카테고리·결제수단·금액(Space Mono, +/−₩, U+2212) 날짜·시간 없음, Summary "9월 기준 · 아래 기간 필터와 무관" (DOM) (QA 2026-10-16, 0583533) | - |
| QA-4-1-05 | Yes | DEV-4-1 AC07–09 (Src: FIN3 ⑤; FIN3 ⑥; FIN3 ⑦) | Filter: 기간(이번 달/30일/직접) · 유형 · 카테고리 · 검색어 | Feature | DONE | 기간(이번 달/30일 08.18~09.16=30일/직접 09.10~14→4건·from>to 적용 Disabled+안내)·유형·카테고리(전체+13+내2)·방식 라벨(결제/입금·결제수단·입금 방식)·유형 변경 시 카테고리 유지/방식 초기화·검색(거래명·메모)·초기화 범위 OK → FAIL: 조작을 0ms 간격으로 연달아 하면 Filter 일부가 URL에서 유실(8회 중 6회 유실, 50ms 간격 8/8 정상) → BUG-4-1-03 (QA 2026-10-16, 0583533) → Retest PASS 8768d1e: 수정/삭제 순서 OK, 읽기 실패 시 KPI 숨김+"이번 달 요약을 불러오지 못했습니다."+재시도 복구, 0ms 연속 Filter 10/10 URL 유지·reload 복원 (Desktop/Mobile, Console error 0; typecheck·lint·vitest 70 PASS) | BUG-4-1-03 |
| QA-4-1-06 | Yes | DEV-4-1 AC11, AC12 (Src: FIN3 ⑨; D1; D9; FIN3 D1–D6; State C) | 거래 상세 Drawer(Non-modal)/Sheet · 상세 구성 | Feature | DONE | Desktop/Tablet Drawer aside aria-modal=false 352px Backdrop 0, 목록 Row·Filter 조작 가능, Row 전환 시 내용·selected 이동, ESC/✕ 닫힘·Filter 유지, ≤767 Bottom Sheet modal+Backdrop 클릭 닫힘, 필드 순서 Badge→이름·금액→카테고리→날짜→결제수단→메모→영수증, "메모 없음"/"첨부된 영수증 없음" OK → FAIL: 버튼 순서 [삭제][수정](수정이 우측), Source 수정/삭제 순·수정=하단 좌측 Main → BUG-4-1-01 (QA 2026-10-16, 0583533) → Retest PASS 8768d1e: 수정/삭제 순서 OK, 읽기 실패 시 KPI 숨김+"이번 달 요약을 불러오지 못했습니다."+재시도 복구, 0ms 연속 Filter 10/10 URL 유지·reload 복원 (Desktop/Mobile, Console error 0; typecheck·lint·vitest 70 PASS) | BUG-4-1-01 |
| QA-4-1-07 | Yes | DEV-4-1 AC13 (Src: FIN3 D10; IA5 4-1-2) | 영수증 썸네일 → 미리보기 Modal | Feature | DONE | 스타벅스 영수증 썸네일 클릭 → "영수증 미리보기" Modal(aria-modal)·img 240×320 로드(SVG)·닫기만(✕), ESC/✕ 후 상세 Drawer/Sheet 유지·Focus 썸네일 복귀 (Desktop/Mobile) (QA 2026-10-16, 0583533) | - |
| QA-4-1-08 | Yes | DEV-4-1 AC14–16 (Src: FIN3 D8; D11; FIN3 D11 Undo·연속 삭제·유지 범위; FIN3 D11 재계산) | 삭제 확인 · Toast + Undo · 일/KPI/요약 갱신 | Feature | DONE | 삭제→"이 거래를 삭제할까요?/삭제한 거래는 거래 목록에서 제거됩니다." [취소] 시 상세 유지, [삭제] 시 Drawer 닫힘·Row 제거·tx 쿼리 해제·Filter 유지, Toast 1개 "거래가 삭제되었습니다. 되돌리기" → 일 합계 −34,000→−28,500·KPI 지출 1,240,000→1,234,500(61%)·요약 식비 514,500 → Undo 원위치 복원·상세 닫힌 채·값 원복, 5.5s 후 Toast 소멸, 연속 삭제 시 1번 확정(receipt 1→0)·Toast 1개, 페이지 이동 시 확정, write fault → "거래를 삭제하지 못했습니다. 재시도" 거래 유지 (dump) (QA 2026-10-16, 0583533) | - |
| QA-4-1-09 | Yes | DEV-4-1 AC17 (Src: FIN3 State B C D Combination; D11 Empty) | Empty 상태별 문구(기간 0건/Filter 결과 0건 등) | Feature | DONE | finance-empty: 기간 0건 "이 기간에 등록된 거래가 없습니다."+보조+[+ 거래 입력]·요약 "이번 달 지출이 없습니다." / Filter만 "조건에 맞는 거래가 없습니다."+[필터 초기화] / 검색만 "검색 결과가 없습니다."+"\"zzzz\"와(과) 일치…"+[검색어 지우기] / 동시 "현재 검색어와 필터 조건에…"+두 버튼, 기간 0건이 검색보다 우선, 각 버튼 동작, 마지막 거래 삭제→Empty 전환·Undo 복귀 (DOM) (QA 2026-10-16, 0583533) | - |
| QA-4-1-10 | Yes | DEV-4-1 AC18 (Src: IA5 States "로딩"; FIN3 구조 유지 원칙) | Loading: Header/Filter 조작 가능 · 영역 Skeleton | Feature | DONE | transactions.read delay 3s: Header·Filter(30일 클릭·검색 입력) 조작 가능, KPI·목록 Skeleton(aria-busy) (Desktop/Mobile) OK → FAIL: read fail 시 목록은 InlineError+재시도(복구 OK)이나 KPI가 "₩0 · 예산 미설정 · 남은 예산 -", 요약 "이번 달 지출이 없습니다."로 거짓 표시(예산은 실제 2,000,000) → BUG-4-1-02 (QA 2026-10-16, 0583533) → Retest PASS 8768d1e: 수정/삭제 순서 OK, 읽기 실패 시 KPI 숨김+"이번 달 요약을 불러오지 못했습니다."+재시도 복구, 0ms 연속 Filter 10/10 URL 유지·reload 복원 (Desktop/Mobile, Console error 0; typecheck·lint·vitest 70 PASS) | BUG-4-1-02 |
| QA-4-1-11 | Yes | DEV-4-1 AC19 (Src: FIN3 Responsive Rule; Mobile) | Responsive: Desktop/Tablet/Mobile 레이아웃(KPI 열·Row·Drawer) | Responsive | DONE | 11개 Viewport(1280~360): KPI 4열(≥1024)/2×2(≤1023), Drawer 352px(≥768, Non-modal)/Bottom Sheet(≤767), ≤480 Row 2줄(54px)·요약 3개·% 숨김, 481–767 Row 1줄, 가로 스크롤 0, 360 Filter Wrap, 긴 제목·₩999,999,999 overflow 0 (DOM·screenshot) (QA 2026-10-16, 0583533) | - |
| QA-4-1-12 | Yes | DEV-4-1 AC20 (Src: IA5 §9; DASH3 1-1-4 지출 결과→4-1-1) | Filter/기간/검색 URL Query 새로고침 유지 | Feature | DONE | 직접 09.01~09.14+지출+식비+신용카드+q 설정 → URL period/from/to/type/category/method/q 반영, reload 후 Control·기간 텍스트·결과 복원, ?tx=fx-tx-3 상세 selected 열림, ?tx=nope 새 로드 시 무시(dialog 0), from>to·bogus 값은 이번 달 기본값으로 안전 처리 (Playwright) (QA 2026-10-16, 0583533) | - |
| QA-4-1-13 | Yes | DEV-4-1 AC21 (Src: FIN3 ② ⑤) | 경계: 지출 0 · ₩999,999,999 · 월말/월초 날짜 | Negative | DONE | 지출 0(기본 NaN/Infinity 없음, 0% 사용)·₩999,999,999(천단위·Row 폭 overflow 0, 예산 초과 49999% 사용)·단일일 09.01/09.30 경계 포함·from>to/존재 않는 날짜 거부→이번 달 (DOM) (QA 2026-10-16, 0583533) | - |
| QA-4-1-14 | Yes | DEV-4-1 AC22 (Src: IA5 §9; §6 KPI 이번 달 지출; 카테고리 막대) | Dashboard 진입 Query(period/type/category) 반영 | Navigation | DONE | /finance?period=month&type=all → "이번 달·전체" pressed·16건 / ?period=month&category=cat_food → 카테고리 Select 식비·5건 / goBack → 이전 페이지(/) 복귀 (Desktop/Mobile; Dashboard 실화면은 DEV-1-1 Placeholder) (QA 2026-10-16, 0583533) | - |
| QA-4-1-15 | Yes | DEV-4-1 AC23 (Src: FIN3 Color 단독 구분 금지) | 목록 키보드/스크린리더 접근성 | Feature | DONE | Row=<button> aria-label "스타벅스, 식비, 신용카드, 마이너스 5,500원"/"플러스 3,200,000원", Enter/Space 선택, ESC 후 Focus Row 복귀, 삭제 Confirm Focus 취소 기본, 수입 +·지출 −·예산 "⚠ 92% 사용" 텍스트 병행, axe(목록·Drawer) Serious/Critical 0 (Desktop) (QA 2026-10-16, 0583533) | - |
| QA-4-3-01 | Yes | DEV-4-3 AC01, AC05, AC06 (Src: FIN3 FIN-4-3 T1–T11; FIN3 T5; FIN3 T6 T7) | 거래 입력 Form 구성: 유형 Segmented · 카테고리 13+내 카테고리 · 날짜 Picker | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "title, field order, defaults, options" PASS · 독립 DOM 확인: 필드 순서 거래 유형→거래명→금액→카테고리→날짜→결제수단→메모, 지출 기본 (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-02 | Yes | DEV-4-3 AC02 (Src: FIN3 T2; T7) | 유형 전환 시 카테고리 유지/결제수단 처리 | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "type switch keeps fields" + "edit to income resets method" PASS (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-03 | Yes | DEV-4-3 AC03, AC04, AC17 (Src: FIN3 T4; T13; FIN3 T3 T5 T7 T13) | 금액 입력 정제(숫자만/천단위) · 필수값 Inline 오류 · 경계 입력(1, 999,999,999, '1,234원') | Negative | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "amount sanitising and validation messages" PASS · 독립 확인: 금액 1,234원→1,234, 999,999,999 저장 정수 변환 OK, 안전 정수 초과(9999999999999999999) 저장 안 됨·Form 유지 · Observation: 10억(1,000,000,000) 저장됨 — AC17은 안전 정수 기준이고 Source에 별도 상한 없어 결함 아님 (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-04 | Yes | DEV-4-3 AC07, AC16 (Src: FIN3 T11 New 성공; TD §7.1) | 저장 성공(저장 중 상태·Disabled) · 새로고침 유지(정수 원/카테고리 ID) | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "save creates, updates list/KPI, no toast, persists" + "income save and category rename" + "saving state disables button" PASS (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-05 | Yes | DEV-4-3 AC08 (Src: FIN3 T14) | 쓰기 실패 시 Form 유지 · 입력값 보존 | Negative | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "save failure keeps form and values, retry works" PASS · 독립 확인(3VP): transactions.write fail → "거래를 저장하지 못했습니다. 다시 시도해주세요." + [다시 시도], 입력값 유지, Screenshot mobile-write-fail (QA 2026-10-16) | - |
| QA-4-3-06 | Yes | DEV-4-3 AC09 (Src: FIN3 D7 D12; State C) | 상세에서 [수정] 같은 Container 전환 | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "Detail to Edit to Detail in the same container, selected row kept" PASS (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-07 | Yes | DEV-4-3 AC10, AC11 (Src: FIN3 T9; State F; TD-A17; FIN3 T9 제거) | 영수증 첨부/제거/교체 · 취소 시 기존 상태 복원 | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "attach, replace, remove, non-image rejected" + "remove/replace are dirty; cancel restores; save confirms" PASS (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-3-08 | Yes | DEV-4-3 AC12 (Src: FIN3 T12) | Unsaved 변경 이탈 확인(✕/ESC/Backdrop/취소/다른 거래) | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "no change closes silently", "dirty: cancel/ESC/✕ warning; keep editing; leave discards", "other row, category manager, other page", "edit dirty: row switch, ESC, saved has no re-warn" PASS · 독립 확인(3VP): dirty ESC→경고 노출, [계속 수정] 입력 유지 · Note: Mobile은 Sheet 전체 높이라 "다른 거래 선택" 경로 없음(e2e skip 사유 기록, Desktop/Tablet에서 검증) · Backdrop은 Mobile 한정 PASS (QA 2026-10-16) | - |
| QA-4-3-09 | Yes | DEV-4-3 AC13, AC14 (Src: FIN3 T12 예시; FIN3 진입·복귀 표; IA5 §4-3 Prefill) | Prefill 계약: openTransactionForm 공개 함수 · lockType · returnContext · onSaved | Feature | DONE | Component tests/component/finance-prefill.test.tsx 5 pass + Unit tests/unit/transaction-form.test.ts 12 pass (vitest 17/17 확인) · Prefill 값 채움·lockType=expense 전환 고정·onSaved 저장 성공 시만 호출·취소 시 미호출·Dirty 기준 Prefill (QA 2026-10-16, c7a6312) | - |
| QA-4-3-10 | Yes | DEV-4-3 AC15 (Src: FIN3 Mobile; T1 Close) | Mobile Sheet Form | Responsive | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "container by viewport, focus, axe" + "backdrop tap on mobile" PASS · 독립 확인: 390 Full-height Sheet·하단 [취소][저장] (Screenshot mobile-write-fail) (QA 2026-10-16) | - |
| QA-4-3-11 | Yes | DEV-4-3 AC18 (Src: TD §13.2) | Drawer/Sheet Focus·ESC A11y | Feature | DONE | E2E tests/e2e/fin43.spec.ts 3VP(Desktop/Tablet/Mobile) 51 pass·3 skip(의도된 Mobile/Desktop 한정 skip) · "container by viewport, focus, axe (AC15 AC18)" PASS (Focus 이동·ESC·axe Serious/Critical 0) (QA 2026-10-16, c7a6312+819713d) | - |
| QA-4-1-3-01 | Yes | DEV-4-1-3 AC01, AC09 (Src: FIN3 M1–M6; FIN3 재진입) | 카테고리 관리 열기 · 재오픈 시 Initial State | Feature | DONE | E2E tests/e2e/fin413.spec.ts 3VP "layout, add validation, add, reopen initial state" PASS · 독립 확인(Desktop 1280): 모달 내 기본 13개(Row Action 없음)·내 카테고리 가나다순(가나·데이트)·행별 [수정][삭제]·[+ 새 카테고리 추가], 수입/지출 Tab·검색·저장 없음 (Screenshot qa/desktop-mgr.png) · 닫은 뒤 재오픈 시 추가 Form·Edit 입력·Confirm 0건 · Mobile 390 Sheet 기본 13개 확인 (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-02 | Yes | DEV-4-1-3 AC02 (Src: FIN3 M7) | 새 카테고리 검증(빈 값/중복 이름) | Negative | DONE | E2E fin413 "layout, add validation…" PASS (" 식비 " 기본 중복 → Inline 오류·입력값 유지, 여행 추가 즉시 반영) · 독립 확인: "  데이트  "(내 카테고리 Trim 후 중복) → "이미 존재하는 카테고리입니다."·입력값 유지 / 공백만 → "카테고리명을 입력해주세요." / [취소] → Form 닫힘 / Toast 없음 (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-03 | Yes | DEV-4-1-3 AC03, AC04 (Src: FIN3 M8) | 수정: 동일 이름 저장 Disabled · 사용 중 카테고리 이름 변경 확인 | Feature | DONE | E2E fin413 "rename: same name disabled, unused immediate, used confirm" PASS (3VP 중 Desktop/Tablet/Mobile) · 확인: 원래 이름 [저장] Disabled, 미사용 반려동물→펫 Confirm 없이 즉시, 사용 중 데이트→연애 Inline "데이트 → 연애로 변경하면…" [취소]는 새 이름 유지 / [변경] 후 4-1 거래 Row·Filter Option에 "연애" 반영 (독립 확인) (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-04 | Yes | DEV-4-1-3 AC05, AC06 (Src: FIN3 M9; FIN3 M5 M10) | 삭제: 0건 확인 삭제 · 사용 중 삭제 차단/안내 | Feature | DONE | E2E fin413 "delete: unused confirm, used blocked, filter reset" PASS (3VP) · 사용 중 데이트 [삭제] → "이 카테고리를 사용 중인 거래가 있습니다." + [확인] 후 목록·거래 변화 없음 / 미사용 반려동물 → "반려동물 카테고리를 삭제할까요?" [취소] 복귀 후 [삭제]로 제거, Toast 없음 (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-05 | Yes | DEV-4-1-3 AC07, AC08 (Src: FIN3 공통 규칙 Layer·단일 작업; FIN3 M11) | 편집 중 다른 Action 비활성 · 변경 있음 닫기 확인 | Feature | DONE | E2E fin413 "unsaved close: ESC / continue / discard" PASS (3VP) · 독립 확인: 추가 중/수정 중/삭제 확인 중/이름 변경 확인 중 [+ 새 카테고리 추가]·[수정]·[삭제] Disabled 확인 · Desktop 추가 입력 후 ESC·Backdrop → "변경사항을 버리고 닫을까요?" Inline, [계속 수정] 입력 유지 / 변경 없음 ESC → 무경고 닫힘 · Mobile 390 Sheet 동일(ESC → Inline 경고, Backdrop 외부 Tap → 경고, 닫히지 않음) (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-06 | Yes | DEV-4-1-3 AC10 (Src: FIN3 M12) | Empty: 내 카테고리 0개 | Feature | DONE | E2E fin413 "empty state (AC10)" PASS (3VP) · "아직 추가한 카테고리가 없습니다." + [+ 새 카테고리 추가], 기본 13개 유지 (QA 2026-10-17, 1b9ed90) | - |
| QA-4-1-3-07 | Yes | DEV-4-1-3 AC11 (Src: FIN3 즉시 반영; ⑥; M9) | 변경 즉시 4-1 필터/요약 반영 | Feature | DONE | Retest(feature, 1910fff) PASS 2026-10-17: 반려동물 추가 → /finance?category=<id> 선택 → 반려동물 삭제 확인 → 닫기 → 주소 `/finance`(category 제거), Filter UI 전체 · stale `/finance?category=cat_my_pet&type=expense&method=cash&q=abc` 진입 → `?type=expense&method=cash&q=abc`로 category만 정리·나머지 유지, Console error 0 · E2E fin413 17 pass/1 skip(회귀 @4-1+@4-3 141 pass/3 skip) · npm run check PASS (QA 2026-10-17, 1910fff) | BUG-4-1-3-01 |
| QA-4-1-3-08 | Yes | DEV-4-1-3 AC12 (Src: FIN3 진입 정리) | Overlay 공존: Detail Drawer/4-3 Form과 동시 열림 Return | Navigation | DONE | E2E fin413 "entry cleanup…" PASS (Desktop/Tablet) · Detail 열린 상태 → Keyboard 활성화 [카테고리 관리] → Detail 닫힘·Manager만 열림 / 4-3 Dirty → 경고 먼저, [계속 수정] Manager 미열림, [저장하지 않고 나가기] → Form 닫히고 Manager 열림 · 독립 확인: 4-3 Form 무변경 → 경고 없이 Form 닫고 Manager 열림 (QA 2026-10-17, 1b9ed90). Note: Desktop/Tablet은 Drawer가 버튼을 가려 Keyboard 활성화로 검증(lead 지시, 기존 4-1 레이아웃). Mobile은 AC12 조건(≥768) 밖이라 Drawer 정리 대상 아님 — Sheet 동작은 QA-4-1-3-09 | - |
| QA-4-1-3-09 | Yes | DEV-4-1-3 AC13 (Src: FIN3 ≤767 Manager) | Mobile Bottom Sheet | Responsive | DONE | E2E fin413 Mobile 390 "layout…"·"rename"·"delete"·"empty"·"unsaved" PASS (더보기 → 카테고리 관리) · 독립 확인: Sheet 390×451 하단 전폭(y 393~844), 동일 구성(기본 13·내 카테고리·추가), Sheet 위 추가 Sheet 없음(dialog 1개), 경고 Inline, Backdrop/ESC는 AC08 규칙 (QA 2026-10-17, 1b9ed90, Screenshot qa/mobile-unsaved.png) | - |
| QA-4-2-01 | Yes | DEV-4-2 AC01 (Src: FIN3 B1–B5) | 예산 현황 화면 구성 · Summary | Feature | DONE | Desktop1280/Mobile390 DOM: 타이틀·서브·[예산 수정]·"2026년 9월 · 월 전체 예산 1개 · 당월 기준"·카드(예산/지출/남은 예산)·Bar "62% 사용"·안내문 확인 · e2e tests/e2e/fin42.spec.ts "layout and summary (AC01)" 3VP PASS (QA 2026-10-17, c08bb4c) | - |
| QA-4-2-02 | Yes | DEV-4-2 AC02, AC07 (Src: FIN3 State B C D; F2; FIN3 B5; BS3 수정 시) | 상태 임계(62/92/100/110%) 4-1 KPI와 일치 · 월 경계 값 계산 | Policy | DONE | Retest(feature/DEV-4-2-budget, 02d9eea) PASS: 580,000/2,000,000 → 남은 예산 ₩1,420,000 · "29% 사용" (4-2 Bar·4-1 KPI 동일, 독립 Desktop1280 Playwright) · 1,140,000→57% · 1,160,000→58% · 1,000,000→50% · 1,840,000→92% warning · 2,000,000→100% full · 2,260,000→113% over · 상태 라벨/Bar 임계 회귀 없음 · npm run check exit 0(96 unit, 13 files) · e2e fin41+fin42 desktop 38 pass/1 skip · Console error 0 (QA 2026-10-17) | BUG-REG-01 |
| QA-4-2-03 | Yes | DEV-4-2 AC03 (Src: FIN3 State A) | Empty: 예산 미설정 | Feature | DONE | Desktop/Mobile DOM: "예산이 설정되지 않았습니다."·안내문·[예산 설정] CTA, 타이틀 "예산"·Page 구조 유지 · e2e "empty state and set via sheet (AC03…)" 3VP PASS · 참고: 헤더와 CTA에 [예산 설정] 2개(wireframe B2 미설정 시 규정과 일치) (QA 2026-10-17, c08bb4c) | - |
| QA-4-2-04 | Yes | DEV-4-2 AC04–06 (Src: FIN3 BS1–BS3; FIN3 State B; FIN3 BS4) | 예산 설정 Sheet · 0/빈 금액 검증 · 저장 후 4-1 반영 | Feature | DONE | Desktop: 빈 값/0 [저장] Disabled, "0" 입력 시 "⚠ 0보다 큰 금액을 입력하세요." · 1,500,000 저장 → 4-2 남은 예산 ₩1,400,000 갱신·4-1 KPI 예산 ₩1,500,000 반영(독립) · 수정 Prefill 2,000,000 · ✕/ESC/취소 무저장 · 삭제 없음 · Mobile 390 Sheet y=577 h=267 하단 전폭 · e2e AC04–06 PASS. 주의: 대시보드 KPI 갱신(AC06 일부)은 Dashboard 예산 카드 미구현 → DEV-1-1 QA에서 재확인 필요 (QA 2026-10-17, c08bb4c) | - |
| QA-4-2-05 | Yes | DEV-4-2 AC08 (Src: FIN3 State E) | Loading Skeleton | Feature | DONE | 독립: transactions.read delay 3s 중 /finance/budget → budget-skeleton 표시 · 헤더 "예산"·"2026년 9월" 유지 · 지연 후 카드 표시 · e2e "loading skeleton keeps header (AC08)" 3VP PASS (QA 2026-10-17, c08bb4c) | - |
| QA-4-2-06 | Yes | DEV-4-2 AC09 (Src: FIN3 Mobile M1) | Mobile 재배치 | Responsive | DONE | Mobile 390 독립 측정: 남은 예산 카드 전폭 342px(y=289) → 예산/지출 2칸 y=413 동일 높이 · [예산 수정] 헤더 우측 · Sheet 하단 전폭 390px(y=577) · e2e "mobile layout (AC09)" PASS (QA 2026-10-17, c08bb4c) | - |
| QA-4-2-07 | Yes | DEV-4-2 AC10 (Src: FIN3 B5 없음) | 저장 값 새로고침/월 변경 유지 | Feature | DONE | 독립: ₩3,000,000 저장 → 새로고침 후 "₩3,000,000" 유지 · 2026-10 이동 시 9월 값 이월·8월 값 불변(소급 없음) · 카테고리별/주간/연간/이월 텍스트 없음(e2e) · Console error 0 · e2e "edit prefill…(AC04 AC06 AC07 AC10)" PASS (QA 2026-10-17, c08bb4c) | - |
| QA-4-5-01 | Yes | DEV-4-5 AC01 (Src: FIN3 P1–P3 P6) | 예정·반복 결제 화면 구성 | Feature | DONE | 3VP(1280/900/390) 독립 Playwright: 제목·서브·‹ 가계부·[+ 반복 결제](Mobile [+ 반복 = FIN-4-5 M 구성 일치)·안내문 · 정렬 rr-lunch→rr-rent→rr-netflix→rr-car · 열 6종 · 다음 예정일 09.28 (월)/10.01 (목)/10.05 (월)/2027.03.14 · Row별 [지출로 기록] 1개 · 165/165 check PASS (QA 2026-10-17) · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-02 | Yes | DEV-4-5 AC02, AC12 (Src: FIN3 P5; RS7; TD-A10 TD-A11) | 다음 예정일 계산 · 경계(윤년/월말/과거 시작일) | Negative | DONE | 모듈 직접 호출(browser import, Vite): 월말 monthly31 → 2/28·3/31·4/30(anchor 유지) · 2024-01-31→2/29 · yearly 2/29 → 2025 2/28, 2028 2/29 · weekly 요일 · 과거 시작일 2020-01-15 등록 9/29 → 10.15 · 등록일 이전 회차 미쌓임 · 등록 9/01 monthly31 → 9/30, 기록 후 10/31 · 표기 '10.01 (목)' / '2027.03.14' · getUpcomingPayments(9/29) = 1건 45,000 · upcomingPayments(10/01) = 3건 762,000 · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-03 | Yes | DEV-4-5 AC03 (Src: FIN3 P3; TD-A10) | 지난 결제 미기록 표시 | Feature | DONE | 3VP: 9/28 도시락만 data-overdue · '⚠ 지난 결제 · 미기록' 텍스트 + 굵은 날짜(.font-bold) · [지출로 기록] primary(filled) vs 나머지 secondary · 다른 Row 미표시 · 시작일 9/29 weekly → 09.29 overdue 아님(경계) · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-04 | Yes | DEV-4-5 AC04, AC05 (Src: FIN3 P4; State B; FIN3 P4 저장 후; P6; IA5 4-1-1 States) | [지출로 기록] → 4-3 Prefill(지출 고정) → 저장 후 기록 완료 반영 | XFlow | DONE | 3VP: [지출로 기록] → 4-3 New, 지출 고정(수입 disabled) · 거래명 도시락 정기 배송 · 45,000 · 식비 · 체크카드 · 날짜 2026.09.28 · 메모 빈값 · 취소 → 거래 5→5, 회차 overdue 유지, 포커스 기록 버튼 복귀 · 날짜 10.02로 변경 저장 → 회차 10/01 유지(recurringOccurrence 10-01, L2 Decision 일치) · Desktop/Tablet 오른쪽 Sheet, Mobile 하단 Sheet(4-3) · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-05 | Yes | DEV-4-5 AC06–08 (Src: FIN3 RS1–RS7; FIN3 RS2–RS5; RS8; FIN3 State B; IA5 Modal 중첩 예외) | 규칙 Sheet 추가/수정 · 검증 · 삭제 확인 Modal | Feature | DONE | 3VP: 신규 Sheet 타이틀·삭제 없음 · 빈 저장 → 6종 Inline 오류·미저장 · 금액 0 → 오류 · 매월 1/31 + 보조 '매월 31일마다 예정 (해당 일이 없는 달은 말일)' · 저장 → 09.30 (수)·9,900 · 수정 Prefill 전 필드 · 수정 중 거래명 비움 → 오류 · 금액 12,000 저장·createdAt 유지 · 삭제 Modal 문구(반복 결제를 삭제할까요? / '테스트 구독' … 기록 유지) · [취소] Sheet 유지 · [삭제] → 규칙 4→4 복귀 · 되돌리기 없음 · 신규 [취소] 무저장 · 거래 증가 없음(자동 생성 X) · Spec Resolved: FIN3 RS6 '필수 없음' 문구와 '반복 주기 *' 표기 충돌 → '*'·AC06 기준(필수 오류)을 적용(Level 1, 기록 필요) · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-06 | Yes | DEV-4-5 AC09 (Src: FIN3 State A) | Empty: 규칙 0개 | Feature | DONE | 3VP(finance-empty): '등록된 반복 결제가 없습니다.' + 안내 2문장 + [+ 반복 결제] CTA · Header·안내문 구조 유지 · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log · Screenshot /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/desktop1280-empty.png | - |
| QA-4-5-07 | Yes | DEV-4-5 AC10 (Src: FIN3 State C) | Loading: 목록 Skeleton | Feature | DONE | 3VP: recurringRules.read delay 2.5s 주입 → Header·타이틀·[+] 유지(addDisabled) + recurring-skeleton 표시 → 종료 후 4행 정상 · 추가 관찰: fail 주입 → InlineError '예정 결제를 불러오지 못했습니다.' + [다시 시도] 복구 OK · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-08 | Yes | DEV-4-5 AC11 (Src: FIN3 Mobile M3) | Mobile Row/Sheet | Responsive | DONE | 1280/900: table 구조·열 정상, 가로 overflow 0 · 4-3/4-5-1 ≥768 오른쪽 Sheet(x+w=vp.w) · 390: li 카드형 Row(h=142) · [지출로 기록] 높이 44px · 4-3/4-5-1 하단 Sheet(y+h=844, 전폭) · overflow 0 · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-5-09 | Yes | DEV-4-5 AC13 (Src: TD-D05) | 규칙·기록 상태 새로고침 유지 | Feature | DONE | 3VP: 기록 1건 + 규칙 '영속 테스트' 추가 → reload → rules 5·tx 6 유지, 행 상태 동일 · lunch 회차 유지 → 10.05 (월), overdue 없음 · Console error 0 · Ref: /private/tmp/claude-501/-Users-sunghocho-projects-personal-erp/6e4bdf00-70be-4517-bca4-11b9c21a7a9e/scratchpad/qa445/qa-4-5.mjs · run2.log | - |
| QA-4-4-01 | Yes | DEV-4-4 AC01 (Src: FIN3 R1–R3) | 리포트 화면 구성 | Feature | TODO | - | - |
| QA-4-4-02 | Yes | DEV-4-4 AC02 (Src: FIN3 R4 R5) | 월별 추이 Chart(수입/지출 2막대) | Feature | TODO | - | - |
| QA-4-4-03 | Yes | DEV-4-4 AC03 (Src: FIN3 State A B D) | Empty: 2개월 미만/0건/수입 View | Feature | TODO | - | - |
| QA-4-4-04 | Yes | DEV-4-4 AC04 (Src: FIN3 State C) | Loading Skeleton | Feature | TODO | - | - |
| QA-4-4-05 | Yes | DEV-4-4 AC05 (Src: FIN3 R6) | 카테고리별 View 순위·비율 | Feature | TODO | - | - |
| QA-4-4-06 | Yes | DEV-4-4 AC06 (Src: FIN3 R7) | 카테고리 클릭 → /finance Filter 이동 | Navigation | TODO | - | - |
| QA-4-4-07 | Yes | DEV-4-4 AC07 (Src: FIN3 Mobile M2) | Mobile Chart/Segmented | Responsive | TODO | - | - |
| QA-4-4-08 | Yes | DEV-4-4 AC08 (Src: FIN3 R5 값 표기) | 경계: 12개월·연도 걸침·0·큰 값 | Negative | TODO | - | - |
| QA-4-4-09 | Yes | DEV-4-4 AC09 (Src: FIN3 R4 R6 "없음") | 차트 접근성(패턴+범례) | Feature | TODO | - | - |
| QA-6-1-01 | Yes | DEV-6-1 AC01, AC04, AC05 (Src: MEMO1 ① ③ ④; MEMO1 ⑤ ⑨ State D; MEMO1 ⑥ ⑦; TD-A15) | 메모·할 일 화면 구성 · Active List 정렬 · 카드 구성 | Feature | TODO | - | - |
| QA-6-1-02 | Yes | DEV-6-1 AC02 (Src: MEMO1 ②) | 한 줄 입력(Enter) 순수 메모 저장 | Feature | TODO | - | - |
| QA-6-1-03 | Yes | DEV-6-1 AC03 (Src: MEMO1 ③ ④; TD-A21) | 기간 Filter 기준일(오늘/이번 주) | Feature | TODO | - | - |
| QA-6-1-04 | Yes | DEV-6-1 AC06 (Src: MEMO1 ⑥ ⑨; 오늘 할 일 KPI) | Checkbox 완료/복원 | Feature | TODO | - | - |
| QA-6-1-05 | Yes | DEV-6-1 AC07 (Src: MEMO1 State E F G) | Empty 상태별 문구 | Feature | TODO | - | - |
| QA-6-1-06 | Yes | DEV-6-1 AC08 (Src: MEMO1 State A; IA5 §6) | Dashboard ctx=due-today 조건 칩 Navigation | Navigation | TODO | - | - |
| QA-6-1-07 | Yes | DEV-6-1 AC09–11 (Src: MEMO1 S1–S5; State A B; MEMO1 State E; S10; MEMO1 S10; 진입·복귀 표) | New/Edit 시트: 필드 · 본문 검증 · 저장 후 복귀 | Feature | TODO | - | - |
| QA-6-1-08 | Yes | DEV-6-1 AC12 (Src: MEMO1 6-2 Detail; State C) | Detail 보기 전용 구성 | Feature | TODO | - | - |
| QA-6-1-09 | Yes | DEV-6-1 AC13, AC18 (Src: MEMO1 S4; State F; MEMO1 오늘 할 일 KPI; TD R8) | 할 일 ON↔OFF · 자정/긴 본문 등 경계 | Negative | TODO | - | - |
| QA-6-1-10 | Yes | DEV-6-1 AC14 (Src: MEMO1 S11) | Unsaved 이탈 확인 | Feature | TODO | - | - |
| QA-6-1-11 | Yes | DEV-6-1 AC15 (Src: MEMO1 S12; State H) | 삭제 확인(연결 안내) | Feature | TODO | - | - |
| QA-6-1-12 | Yes | DEV-6-1 AC16 (Src: MEMO1 Mobile) | Mobile(≤480) Filter/카드 | Responsive | TODO | - | - |
| QA-6-1-13 | Yes | DEV-6-1 AC17 (Src: IA5 §9) | 메모/체크/삭제/Filter 새로고침 유지 | Feature | TODO | - | - |
| QA-6-1-14 | Yes | DEV-6-1 AC19 (Src: MEMO1 범위 밖) | Out-of-Scope: 시간 입력·반복 할 일·알림·우선순위 미노출 | Scope | TODO | - | - |
| QA-6-2-01 | Yes | DEV-6-2 AC01, AC02 (Src: MEMO1 ⑥ S8; CAL2 2-3 ⑨; FIN3 진입·복귀) | [일정으로]/[지출로] Prefill 생성 (메모 연결) | XFlow | TODO | - | - |
| QA-6-2-02 | Yes | DEV-6-2 AC03, AC07 (Src: MEMO1 ⑥ S8 비활성; MEMO1 State B C D) | 연결 한도(종류당 1) · 선택 목록 상태(이미 연결/결과 없음) | Negative | TODO | - | - |
| QA-6-2-03 | Yes | DEV-6-2 AC04 (Src: MEMO1 S8 Dirty; S11) | Dirty Edit에서 만들기 시 Unsaved 확인 | Feature | TODO | - | - |
| QA-6-2-04 | Yes | DEV-6-2 AC05, AC06 (Src: MEMO1 6-2-1 C1–C5; MEMO1 C4; 진입·복귀) | 기존 항목 연결 Picker → 즉시 반영 | Feature | TODO | - | - |
| QA-6-2-05 | Yes | DEV-6-2 AC08, AC10 (Src: MEMO1 S6; 진입·복귀; MEMO1 S6 S9 State D) | Detail 연결 항목 표시 · 삭제된 원본 Disabled | Feature | TODO | - | - |
| QA-6-2-06 | Yes | DEV-6-2 AC09 (Src: MEMO1 S9) | 연결 해제 | Feature | TODO | - | - |
| QA-6-2-07 | Yes | DEV-6-2 AC11, AC12 (Src: CAL2 2-4 ⑥; FIN3 D13; MEMO1 진입·복귀; MEMO1 ⑥ ⑧; TD-A15) | 역방향 표시(일정/거래 상세) · 카드 둘째 줄 요약 | XFlow | TODO | - | - |
| QA-6-2-08 | Yes | DEV-6-2 AC13 (Src: MEMO1 State H S12) | 메모 삭제/Undo 시 Link 상태 | Feature | TODO | - | - |
| QA-6-2-09 | Yes | DEV-6-2 AC14 (Src: MEMO1 ≤767) | Mobile Sheet 흐름 | Responsive | TODO | - | - |
| QA-3-1-01 | Yes | DEV-3-1 AC01, AC03 (Src: MAIL1 ① ③ ⑪; MAIL1 ④–⑩) | 메일 목록 화면 구성 · Row 상태 표기 | Feature | TODO | - | - |
| QA-3-1-02 | Yes | DEV-3-1 AC02, AC15 (Src: MAIL1 표시 범위·④·예시 표; MAIL1 ⑧ 수신 시각) | 가시성 규칙(안 읽음/읽음 기간 경계) · 자정/긴 제목/첨부 없음 | Negative | TODO | - | - |
| QA-3-1-03 | Yes | DEV-3-1 AC04, AC05 (Src: MAIL1 3-2 D1–D7; MAIL1 D1 D7) | 메일 상세 Modal/Sheet · 읽음 상태 불변 | Feature | TODO | - | - |
| QA-3-1-04 | Yes | DEV-3-1 AC12 (Src: MAIL1 D6 HTML Mail = Integration 단계; TD §13.3) | 본문 HTML/script 이스케이프(XSS) | Negative | TODO | - | - |
| QA-3-1-05 | Yes | DEV-3-1 AC06 (Src: MAIL1 State C; TD-D09) | Empty: 미연동 | Feature | TODO | - | - |
| QA-3-1-06 | Yes | DEV-3-1 AC07 (Src: MAIL1 State D E F) | Empty: 연결됨 + 목록 비어 있음 | Feature | TODO | - | - |
| QA-3-1-07 | Yes | DEV-3-1 AC08 (Src: MAIL1 State G; 3-2 C) | Loading Skeleton | Feature | TODO | - | - |
| QA-3-1-08 | Yes | DEV-3-1 AC09 (Src: MAIL1 State H; 3-2 D) | Error: Mock 오류 + 다시 시도 | Feature | TODO | - | - |
| QA-3-1-09 | Yes | DEV-3-1 AC10 (Src: MAIL1 State I) | Gmail 상태 Chip 4종 | Feature | TODO | - | - |
| QA-3-1-10 | Yes | DEV-3-1 AC11 (Src: IA5 §1; MAIL1 기술 설계(이후); TD-D09) | MailProvider 인터페이스 경계(번들 검사) | Policy | TODO | - | - |
| QA-3-1-11 | Yes | DEV-3-1 AC13 (Src: MAIL1 Mobile M1) | Mobile Row 구성 | Responsive | TODO | - | - |
| QA-3-1-12 | Yes | DEV-3-1 AC14 (Src: IA5 §6; MAIL1 State A) | filter Query(unread/all/read) 반영 | Navigation | TODO | - | - |
| QA-5-1-01 | Yes | DEV-5-1 AC01–03 (Src: SET1 S1–S3; SET1 S4 S5 State A–C; SET1 S6; CAL2 D16) | 연동 화면 구성 · Gmail 상태별 Card · Google Calendar Phase 2 표기 | Feature | TODO | - | - |
| QA-5-1-02 | Yes | DEV-5-1 AC04, AC05 (Src: SET1 X1–X3; SET1 X3) | 연결 해제 확인 Modal/Sheet (취소/확정) | Feature | TODO | - | - |
| QA-5-1-03 | Yes | DEV-5-1 AC06 (Src: SET1 S5; TD-A06) | 연결/재인증 provider 호출 | Feature | TODO | - | - |
| QA-5-1-04 | Yes | DEV-5-1 AC07 (Src: DASH3 사이드바; TD-A23) | Sidebar 연동 박스 상태 동기화 | Feature | TODO | - | - |
| QA-5-1-05 | Yes | DEV-5-1 AC08 (Src: SET1 M1 M2) | Mobile Card 세로 배치 | Responsive | TODO | - | - |
| QA-5-1-06 | Yes | DEV-5-1 AC09 (Src: SET1 S5) | 상태 전이 Matrix | Negative | TODO | - | - |
| QA-5-2-01 | Yes | DEV-5-2 AC01, AC02 (Src: SET1 G1 G2; SET1 G3) | 주 시작일 설정 화면 · 즉시 저장 '저장됨 ✓' | Feature | TODO | - | - |
| QA-5-2-02 | Yes | DEV-5-2 AC03 (Src: CAL2 요일 헤더; TD-A21) | 캘린더 월 Grid에 주 시작일 반영 | XFlow | TODO | - | - |
| QA-5-2-03 | Yes | DEV-5-2 AC04 (Src: SET1 5-2 없음; ST4) | Out-of-Scope: 통화/Theme/알림/언어 등 미노출 | Scope | TODO | - | - |
| QA-5-2-04 | Yes | DEV-5-2 AC05 (Src: TD §7.2) | 새로고침/다른 탭 유지 | Feature | TODO | - | - |
| QA-5-2-05 | Yes | DEV-5-2 AC06 (Src: SET1 M3) | Mobile Segmented | Responsive | TODO | - | - |
| QA-G-02-01 | Yes | DEV-G-02 AC01, AC02 (Src: DASH3 1-1-2; IA5 §7 "모든 Page 상단바에서 동일"; DASH3 1-1-2 설명; IA5 §9) | [+ 빠른 등록] Dropdown 전 Page 노출 · 항목별 Add 진입 | Feature | TODO | - | - |
| QA-G-02-02 | Yes | DEV-G-02 AC03 (Src: DASH3 1-1-2 최근 입력) | 최근 입력 목록 | Feature | TODO | - | - |
| QA-G-02-03 | Yes | DEV-G-02 AC04 (Src: IA5 1-1-2 States) | Empty: 최근 항목 없음 | Feature | TODO | - | - |
| QA-G-02-04 | Yes | DEV-G-02 AC05 (Src: DASH3 ⌘1/⌘2; TD R4) | 단축키 ⌘1/⌘2(Ctrl) | Feature | TODO | - | - |
| QA-G-02-05 | Yes | DEV-G-02 AC06 (Src: IA5 §8 Mobile) | Mobile 중앙 ＋ Sheet | Responsive | TODO | - | - |
| QA-G-02-06 | Yes | DEV-G-02 AC07 (Src: TD §13.2) | Dropdown 키보드 접근성 | Feature | TODO | - | - |
| QA-G-02-07 | Yes | DEV-G-02 AC08 (Src: DASH3 1-1-2 설명) | 메모 입력 경계(대시보드 위젯 한 줄 입력과 비교) | Negative | TODO | - | - |
| QA-G-03-01 | Yes | DEV-G-03 AC01, AC09 (Src: DASH3 1-1-3; DASH3 1-1-3 샘플 형식) | 알림 배지·상대 시간 표기 | Feature | TODO | - | - |
| QA-G-03-02 | Yes | DEV-G-03 AC02 (Src: DASH3 "모두 읽음 = 배지 숫자를 0으로") | [모두 읽음] | Feature | TODO | - | - |
| QA-G-03-03 | Yes | DEV-G-03 AC03, AC06 (Src: DASH3 파란 줄; IA5 §7; DASH3) | 알림 클릭 Navigation(일정/예산 경고) | Navigation | TODO | - | - |
| QA-G-03-04 | Yes | DEV-G-03 AC04, AC05 (Src: DASH3 "지출로 기록"; IA5 §7; DASH3 "결제 당일 아침에 다시 알림"; TD-A01) | 결제 알림 [지출로 기록]/[나중에] | XFlow | TODO | - | - |
| QA-G-03-05 | Yes | DEV-G-03 AC07 (Src: TD-A01 TD-D21) | NOTIFICATION_RULES 기본값 평가 | Policy | TODO | - | - |
| QA-G-03-06 | Yes | DEV-G-03 AC08 (Src: IA5 1-1-3 States) | Empty: 알림 없음 | Feature | TODO | - | - |
| QA-G-03-07 | Yes | DEV-G-03 AC10 (Src: IA5 §8 Mobile) | Mobile 알림 Sheet | Responsive | TODO | - | - |
| QA-G-03-08 | Yes | DEV-G-03 AC11 (Src: TD §13.2) | 패널 Focus A11y | Feature | TODO | - | - |
| QA-G-04-01 | Yes | DEV-G-04 AC01 (Src: DASH3 1-1-4) | 상단바 검색 입력 → 결과 Page(범위 선택) | Feature | TODO | - | - |
| QA-G-04-02 | Yes | DEV-G-04 AC02, AC03 (Src: DASH3 1-1-4; DASH3 지출 합계 줄) | 결과 Page 탭·건수·지출 합계 | Feature | TODO | - | - |
| QA-G-04-03 | Yes | DEV-G-04 AC04, AC09 (Src: DASH3 통합 검색창; MAIL1 R; TD-A02; TD R8) | 매칭 대상 · IME 조합/긴 검색어/공백 경계 | Negative | TODO | - | - |
| QA-G-04-04 | Yes | DEV-G-04 AC05, AC06 (Src: DASH3; IA5 §7; DASH3 × 버튼 설명) | 결과 클릭 Navigation · × 이전 화면 복귀 | Navigation | TODO | - | - |
| QA-G-04-05 | Yes | DEV-G-04 AC07 (Src: TD-A02) | 기간 Control | Feature | TODO | - | - |
| QA-G-04-06 | Yes | DEV-G-04 AC08 (Src: IA5 1-1-4 States) | Empty/Loading: 결과 없음 | Feature | TODO | - | - |
| QA-G-04-07 | Yes | DEV-G-04 AC10 (Src: IA5 §8 Mobile) | Mobile 헤더 검색 | Responsive | TODO | - | - |
| QA-G-04-08 | Yes | DEV-G-04 AC11 (Src: IA5 §9) | URL q/tab/range 새로고침 유지 | Feature | TODO | - | - |
| QA-1-1-01 | Yes | DEV-1-1 AC01–05 (Src: DASH3 1-1; POL2 §01 §02; DASH3 KPI 오늘 할 일; POL2 §16; DASH3 KPI 안 읽은 메일; TD-A19; DASH3 KPI 이번 달 지출; TD-A13; …) | KPI 4개: 오늘 할 일 · 안 읽은 메일 · 이번 달 지출(전월 대비) · 예산 | Feature | TODO | - | - |
| QA-1-1-02 | Yes | DEV-1-1 AC06 (Src: POL2 C §1; P1-1 ③) | Default Layout 렌더 | Feature | TODO | - | - |
| QA-1-1-03 | Yes | DEV-1-1 AC07, AC08 (Src: DASH3 1-1 타임라인; POL2 C §3; POL2 C §2 §3) | 오늘 타임라인 Medium/Large/Wide | Feature | TODO | - | - |
| QA-1-1-04 | Yes | DEV-1-1 AC09 (Src: POL2 §30; C §3) | 월간 캘린더 위젯 Medium/Large | Feature | TODO | - | - |
| QA-1-1-05 | Yes | DEV-1-1 AC10 (Src: POL2 C §3; DASH3 메일 항목) | 최근 메일 위젯 S/M/L | Feature | TODO | - | - |
| QA-1-1-06 | Yes | DEV-1-1 AC11, AC13 (Src: IA5 5-1 진입점; TD-A18; IA5 1-1 States "위젯 없음"; POL2 §19) | Empty: Gmail 미연동 위젯 / Layout 위젯 0개 | Feature | TODO | - | - |
| QA-1-1-07 | Yes | DEV-1-1 AC12 (Src: POL2 C §4; §3 공통 규칙) | DensityRow 일관(Size별 Row 높이 불변) | Policy | TODO | - | - |
| QA-1-1-08 | Yes | DEV-1-1 AC14 (Src: IA5 1-1 States "로딩") | Loading: KPI/위젯 Skeleton | Feature | TODO | - | - |
| QA-1-1-09 | Yes | DEV-1-1 AC15 (Src: POL2 §28; C §6) | 손상/버전 불일치 Layout 복구 | Negative | TODO | - | - |
| QA-1-1-10 | Yes | DEV-1-1 AC16 (Src: POL2 P1-1 모바일; §14; TD-A05) | Mobile 1열 레이아웃 | Responsive | TODO | - | - |
| QA-1-1-11 | Yes | DEV-1-1 AC17 (Src: TD-A03) | Tablet/Desktop KPI 열 구성 | Responsive | TODO | - | - |
| QA-1-1-12 | Yes | DEV-1-1 AC18 (Src: IA5 §9; POL2 §07/KPI 이동 규칙) | Return Context: 모듈 이동 후 뒤로가기 | Navigation | TODO | - | - |
| QA-1-1-13 | Yes | DEV-1-1 AC19 (Src: MEMO1 Dashboard 동기화) | 데이터 변경 후 대시보드 반영 | XFlow | TODO | - | - |
| QA-1-1-14 | Yes | DEV-1-1 AC20 (Src: TD §13.2) | KPI 접근성(Link 역할) | Feature | TODO | - | - |
| QA-1-1-W-01 | Yes | DEV-1-1-W AC01 (Src: POL2 C §3; DASH3 카테고리 막대·리포트 보기) | 카테고리별 지출 위젯 S/M/L | Feature | TODO | - | - |
| QA-1-1-W-02 | Yes | DEV-1-1-W AC02 (Src: DASH3; IA5 §6; §13) | 위젯 클릭 Navigation(Filter Query/지출 입력) | Navigation | TODO | - | - |
| QA-1-1-W-03 | Yes | DEV-1-1-W AC03 (Src: POL2 C §3; DASH3 다가오는 결제; TD-A11) | 다가오는 결제 위젯 S/M/L | Feature | TODO | - | - |
| QA-1-1-W-04 | Yes | DEV-1-1-W AC04 (Src: POL2 C §2 §3; TD-A12) | 예산 현황 위젯 S/M | Feature | TODO | - | - |
| QA-1-1-W-05 | Yes | DEV-1-1-W AC05–07 (Src: POL2 C §3; DASH3 메모; TD-A16; DASH3 메모 입력줄; 1-1-7; DASH3 메모 카드; TD-A15) | 메모 위젯: 목록 · Wide 한 줄 입력 · 체크/클릭 | Feature | TODO | - | - |
| QA-1-1-W-06 | Yes | DEV-1-1-W AC08 (Src: POL2 모바일 크기) | Mobile Compact | Responsive | TODO | - | - |
| QA-1-1-W-07 | Yes | DEV-1-1-W AC09 (Src: POL2 §4; TD-A12) | 경계: 데이터 0건·예산 미설정·지난달 0 | Negative | TODO | - | - |
| QA-1-1-W-08 | Yes | DEV-1-1-W AC10 (Src: TD R6) | WidgetPlaceholder 제거 확인 | Feature | TODO | - | - |
| QA-1-2-01 | Yes | DEV-1-2 AC01, AC02 (Src: DASH3 1-2-1; POL2 §02; DASH3 1-2-1 ⑨) | 편집 모드 진입 · 위젯 헤더 컨트롤 | Feature | TODO | - | - |
| QA-1-2-02 | Yes | DEV-1-2 AC03, AC04 (Src: DASH3 1-2-2; POL2 §06; POL2 §24; C §5; 4배치·자동 정리; TD §9.3) | 드래그 이동 · 점유 자리 Drop | Feature | TODO | - | - |
| QA-1-2-03 | Yes | DEV-1-2 AC05 (Src: DASH3 1-2-3; POL2 §25) | ◢ 핸들 리사이즈 | Feature | TODO | - | - |
| QA-1-2-04 | Yes | DEV-1-2 AC06, AC07 (Src: DASH3 1-2-4; TD-A22; POL2 §17) | ⋯ 메뉴: 크기 변경 · 대시보드에서 제거 | Feature | TODO | - | - |
| QA-1-2-05 | Yes | DEV-1-2 AC08 (Src: DASH3 1-2-5; POL2 §18) | [기본값으로 초기화] 확인 | Feature | TODO | - | - |
| QA-1-2-06 | Yes | DEV-1-2 AC09 (Src: POL2 P1-1 ⑤; §14; C §6) | 이동/크기/추가/제거/초기화 새로고침 유지 | Feature | TODO | - | - |
| QA-1-2-07 | Yes | DEV-1-2 AC10 (Src: POL2 §15; P1-1 레이아웃 분리) | Desktop/Mobile Layout 독립 저장 | Feature | TODO | - | - |
| QA-1-2-08 | Yes | DEV-1-2 AC11 (Src: POL2 §28) | 손상 Layout 복구 | Negative | TODO | - | - |
| QA-1-2-09 | Yes | DEV-1-2 AC12, AC13 (Src: POL2 모바일 ②④; §12; POL2 모바일 ③; §19) | Mobile 편집 바 · 크기 메뉴 | Responsive | TODO | - | - |
| QA-1-2-10 | Yes | DEV-1-2 AC14 (Src: POL2 §26 보조 기능; TD §13.2) | 키보드 이동 대체 경로 A11y | Feature | TODO | - | - |
| QA-1-2-11 | Yes | DEV-1-2 AC15 (Src: POL2 §02; §27) | 편집 중 KPI 영역 조작 불가 | Negative | TODO | - | - |
| QA-1-2-12 | Yes | DEV-1-2 AC16 (Src: TD §9.3) | Layout Engine 단위 테스트(placeAt/compact/resize) | Auto | TODO | - | - |
| QA-1-3-01 | Yes | DEV-1-3 AC01 (Src: DASH3 1-3-1; IA5 1-3-1) | 위젯 추가 Drawer 열기(Non-modal) | Feature | TODO | - | - |
| QA-1-3-02 | Yes | DEV-1-3 AC02 (Src: POL2 §27) | 이미 추가된 위젯 Dimmed '추가됨' | Feature | TODO | - | - |
| QA-1-3-03 | Yes | DEV-1-3 AC03 (Src: DASH3 1-3-2; IA5 1-3-2) | Hover/선택 Size Preview | Feature | TODO | - | - |
| QA-1-3-04 | Yes | DEV-1-3 AC04 (Src: POL2 §26; C §5; 1-3-1 설명) | Drag Add: 놓일 칸 표시 후 추가 | Feature | TODO | - | - |
| QA-1-3-05 | Yes | DEV-1-3 AC05 (Src: POL2 P1-1 ④; §08; TD §9.3) | Click Add(접근성 보조) | Feature | TODO | - | - |
| QA-1-3-06 | Yes | DEV-1-3 AC06 (Src: IA5 1-3-1 States) | Empty: 검색 결과 없음 | Feature | TODO | - | - |
| QA-1-3-07 | Yes | DEV-1-3 AC07 (Src: TD-A04; TD-A24; POL2 모바일 크기) | Mobile Full-height Sheet | Responsive | TODO | - | - |
| QA-1-3-08 | Yes | DEV-1-3 AC08 (Src: POL2 §26 접근성 보조; TD §13.2) | 키보드 Enter/Space Add | Feature | TODO | - | - |
| QA-1-3-09 | Yes | DEV-1-3 AC09 (Src: POL2 C §1; §5) | 경계: 가득 찬 Layout · 4칸 경계 · 큰 Size | Negative | TODO | - | - |
| QA-5-3-01 | Yes | DEV-5-3 AC01 (Src: SET1 DM1–DM4) | 데이터 관리 화면 구성 | Feature | TODO | - | - |
| QA-5-3-02 | Yes | DEV-5-3 AC02 (Src: SET1 DM1 DM2; TD-D20) | JSON 내보내기 | Feature | TODO | - | - |
| QA-5-3-03 | Yes | DEV-5-3 AC03 (Src: SET1 State A B C) | JSON 파일 선택 · 검증 요약 | Feature | TODO | - | - |
| QA-5-3-04 | Yes | DEV-5-3 AC04, AC05 (Src: SET1 State D E F; SET1 DM2 복원 후; ST8; FIN3 State C) | 복원 확인 문구 · 기존 데이터 대체 결과 | Feature | TODO | - | - |
| QA-5-3-05 | Yes | DEV-5-3 AC06 (Src: SET1 State G; TD-D20) | Error: 손상 JSON/다른 앱/필드 누락/상위 버전 | Negative | TODO | - | - |
| QA-5-3-06 | Yes | DEV-5-3 AC07 (Src: TD-D20; POL2 §28) | 복원 중 쓰기 실패 → 단일 Transaction 롤백 | Negative | TODO | - | - |
| QA-5-3-07 | Yes | DEV-5-3 AC08 (Src: SET1 DM2 포함 범위) | Export → 변경 → Import Roundtrip 일치 | XFlow | TODO | - | - |
| QA-5-3-08 | Yes | DEV-5-3 AC09 (Src: SET1 M1 M3) | Mobile 세로 Card | Responsive | TODO | - | - |
| QA-5-3-09 | Yes | DEV-5-3 AC10 (Src: SET1 State G) | 경계: 대용량·빈 데이터·한글/이모지·중복 ID | Negative | TODO | - | - |
| QA-5-3-10 | Yes | DEV-5-3 AC11 (Src: TD §13.2) | 진행 State 스크린리더 안내 | Feature | TODO | - | - |

## Final Regression
<!-- 모든 Required DEV DONE 후, default branch 기준 -->

| QA ID | Required | Scope | Type | Status | Evidence | Issue |
|---|---|---|---|---|---|---|
| QA-REG-01 | Yes | 주요 Journey 1: 일정 추가 → 월/일 뷰 → 수정 → 삭제 → Undo (Calendar 전체) | XFlow | TODO | - | - |
| QA-REG-02 | Yes | 주요 Journey 2: 거래 입력 → 목록/KPI/요약 갱신 → 상세 수정 → 삭제/Undo → 카테고리 관리 반영 | XFlow | TODO | - | - |
| QA-REG-03 | Yes | 주요 Journey 3: 예산 설정 → KPI/예산 현황/대시보드 위젯 일관 · 예정 결제 [지출로 기록] → 거래 반영 → 알림 연동 | XFlow | TODO | - | - |
| QA-REG-04 | Yes | 주요 Journey 4: 메모 작성 → 일정/지출로 연결 → 역방향 표시 → 메모 삭제/Undo | XFlow | TODO | - | - |
| QA-REG-05 | Yes | 주요 Journey 5: 대시보드 KPI/위젯 클릭 → 모듈 이동 → 뒤로가기 Return Context · Dashboard Query 진입 | Navigation | TODO | - | - |
| QA-REG-06 | Yes | 주요 Journey 6: 빠른 등록 · 통합 검색 · 알림 패널에서 각 모듈 Add/상세 진입 후 복귀 | XFlow | TODO | - | - |
| QA-REG-07 | Yes | Journey 7: 대시보드 편집(이동/리사이즈/추가/제거/초기화) 후 재로드 및 Desktop/Mobile Layout 분리 | XFlow | TODO | - | - |
| QA-REG-08 | Yes | Journey 8: 설정 일반 주 시작일 변경 → Calendar/Settings 반영 · 연동 상태 변경 → Sidebar/메일 위젯/메일 목록 일관 | XFlow | TODO | - | - |
| QA-REG-09 | Yes | 전 Viewport Smoke: Desktop 1280×800 · Tablet 900×1000 · Mobile 390×844 (전 Route 렌더·Overlay 종류·가로 스크롤 없음) | Responsive | TODO | - | - |
| QA-REG-10 | Yes | Persistence: 전 모듈 데이터·Filter·Layout·설정 새로고침/재방문 후 유지 | Regression | TODO | - | - |
| QA-REG-11 | Yes | Export/Import Roundtrip: 전 Table 데이터 내보내기 → 변경 → 가져오기 후 전 모듈 화면 일치 | XFlow | TODO | - | - |
| QA-REG-12 | Yes | Loading/Empty/Error 상태 총점검(fault delay/fail 주입, 전 모듈) | Regression | TODO | - | - |
| QA-REG-13 | Yes | Scope 미노출 총점검: Google Calendar 연동/2-1-1/Phase 2/Reserved 기능, 메모 시간·반복·알림·우선순위, 설정 확장 항목 미노출 | Scope | TODO | - | - |
| QA-REG-14 | Yes | 운영 빌드 점검: dist에 __myerp/MockProvider/Mock 데이터 미포함 · 외부 Font CDN 0 | Auto | TODO | - | - |
| QA-REG-15 | Yes | Console/Network 총점검: 전 Route Console Error 0 · 외부 요청 없음 | Regression | TODO | - | - |
| QA-REG-16 | Yes | 접근성 총점검: 3 Viewport axe Serious/Critical 0 · 키보드 Overlay Focus | Regression | TODO | - | - |
| QA-REG-17 | Yes | 자동 검증: npm run check(typecheck · lint · test · build) + Playwright e2e 전체 PASS | Auto | TODO | - | - |
