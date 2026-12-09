# Project State
<!-- Owner: CEO. Compact Current State만 유지한다. History는 Git / decision-log에서 본다.
     Stage 6~8 동안 dev-lead가 Active Agent / Active Work Unit / Environment / Last Handoff를 갱신한다(Current Stage는 CEO만).
     다른 Agent는 이 파일을 수정하지 않고 결과를 반환한다. -->

- Current Stage: 10 Retrospective (완료)
- Stage Status: v1 Released (2026-12-09) — Release Gate PASS: Required DEV 23/23 DONE · Final Regression PASS(QA-REG-18/19 · Vitest 246/246 · e2e 782 pass/1 flaky 단독 PASS · axe 0) · 미해결 Critical/Major/Blocker 0 · build · build:pages PASS · SoT 충돌 0 · Secret 점검 0(CEO, 64d42de diff) · Human Acceptance 사용자 승인(2026-12-09) · Hosting = GitHub Pages(사용자 승인) · Known = KNOWN-PAGES-01(Minor 비차단) · Retrospective = Decision Log v5 'Retrospective v1'
- Level 3 Decisions: 2026-10-16 Platform = Responsive Web (Desktop + Mobile responsive · 현재 Wireframe의 Desktop / Mobile 구조 그대로) · v1 제외 = iOS Native App · Android Native App · 별도 Mobile App / 2026-10-16 Visual = 별도 Final Design 없음 · Wireframe = 구조 / UX / 정책 기준 · DESIGN.md = 구현 Visual Reference 출발점(REFERENCE ONLY) · Screen ID · Navigation · 기능 · Widget · Layout · Product Policy 변경 근거 아님 (같은 날 "Stage 5 ui-designer 진행" 결정을 정정)
- Active Agent: -
- Active Work Unit: -
- Blockers: none
- Skipped Stages: 1 Discovery — 제품 정의가 Claude Design 문서로 이미 확정됨 · 3 Prioritization — v1 범위가 각 Module Wireframe · IA v5에 확정되어 별도 우선순위 문서 불필요 · 5 Design — 별도 Final Design 산출물을 만들지 않고, Current Wireframe을 구조 / UX 기준으로, docs/design/references/DESIGN.md를 Visual Reference로 사용하여 구현 단계에서 디자인을 적용하기로 사용자 확정(2026-10-16) · Final Design Artifact · design-system.md · final.html 없음 · ui-designer 추가 작업 없음   <!-- 예: "3 Prioritization — 기능 1개". Manifest에는 Skip을 적지 않는다 -->
- Last Updated: 2026-12-09

## Source of Truth
<!-- 행은 프로젝트에 맞게 자유롭게 추가/분리한다 (예: IA, Dashboard, Dashboard Policy, Calendar, Finance Policy ...).
     Authority: PENDING | CURRENT | UNRESOLVED | HISTORY | REFERENCE ONLY | OLD  (정의: CLAUDE.md §4)
     PENDING 문서는 존재한다고 가정하고 읽지 않는다. 갱신은 CEO만 한다. -->

| Domain | Current Source | Authority | Note |
|---|---|---|---|
| Dashboard UI | docs/wireframe/Personal ERP Dashboard v3.dc.html | CURRENT | Dashboard Screen / UI (1-1 · 1-1-2~7 · 1-2-x · 1-3-x) · 1-1-1 = Hold · 구현 대상 아님 · 1-1-5/6/7 = Entry Reference (Canonical = Finance 4-1-2 · Memo 6-1 / 6-2) |
| Dashboard Policy | docs/wireframe/Personal ERP Dashboard Policy v2.dc.html | CURRENT | Widget / Layout / Size · Footprint · Content Density · KPI 이동 · Layout State (C절 = Widget System Spec) |
| Calendar | docs/wireframe/Personal ERP Calendar v2.dc.html | CURRENT | Calendar UX 2-x · v1 = MY.ERP 자체 일정 · Google Calendar = Phase 2 · D1–D17 |
| Finance | docs/wireframe/Personal ERP Finance v3 Wireframe.dc.html | CURRENT | Finance UX / Policy FIN-4-1 ~ FIN-4-5-1 (= IA 4-x) · F1–F54 |
| Memo | docs/wireframe/Personal ERP Memo v1 Wireframe.dc.html | CURRENT | Memo / Task UX 6-1 · 6-2 · 6-2-1 · M1–M21 |
| Mail | docs/wireframe/Personal ERP Mail v1 Wireframe.dc.html | CURRENT | Inbox Viewer 3-1 · 3-2 · E1–E22 · Gmail API = 후속 Integration (구현 범위 아님) |
| Settings | docs/wireframe/Personal ERP Settings v1 Wireframe.dc.html | CURRENT | Global Settings 5-1 · 5-1-1 · 5-2 · 5-3 · ST1–ST8 |
| IA | docs/wireframe/Personal ERP IA v5.dc.html | CURRENT | Structure / Navigation / Screen hierarchy / Canonical Screen ID / Cross-module route · 모듈 Wireframe 상세 UI를 덮어쓰지 않음 |
| Technical | docs/tech-design.md | CURRENT | Architecture · Routing · Data Model · Integration Boundary · Technical Decisions TD-D01~D22 · Assumptions TD-A01~25 · Work Unit 상세 = docs/development-checklist.md(22 DEV) · QA Coverage = docs/qa-checklist.md(237 Case) |
| Decision History | docs/wireframe/Personal ERP Decision Log v5.dc.html | HISTORY | 결정 이력 · 변경 이유 · 제외 대안만 · 구현 기준 아님 · 다음 번호 DB43– · F55– · M22– · E23– · ST9– |
| Design Reference | docs/design/references/Design_1.md | REFERENCE ONLY | VISUAL REFERENCE (DB42 · 2026-10-26 사용자 확정) · Calendly 계열 Navy ink / Signal Blue / Blue-tinted shadow · Color · Surface · Border · Radius · Shadow · Typography 톤 · Component 시각 처리만 참고 · Landing 전용 요소(Hero 대형 제목 · Logo Strip · 장식 Blob · Social Sign-in) 적용 금지 · 기능 / 정책 / Screen ID / Navigation / Widget / Layout / Density Authority 아님 · 원본 폰트 Gilroy(유료 · 한글 미지원) → 대체 폰트는 Technical Design |
| Design Reference (이전) | docs/design/references/DESIGN.md | OLD | Ease Health Visual Reference · DB42로 Design_1.md에 대체됨 · 구현 기준 사용 금지 |
| Design Concepts (미채택) | docs/design/시안1-그린하우스.html · 시안2-슬레이트.html · 시안3-워밍-그래파이트.html | OLD | 미채택 Draft (fc577e3) · 구현 기준 아님 · Final Design / Product Source로 승격하지 않음 |

**구현 해석 우선순위** (같은 내용을 여러 문서가 설명하면 상위 Authority 기준 · 새 충돌 해결 규칙 아님 · CURRENT끼리 실제 충돌 시 CEO Escalate)
1. 해당 기능을 소유한 최신 Module Wireframe + 적용되는 최신 Policy (CURRENT)
2. IA v5 — 구조 / Navigation / Canonical ID (CURRENT)
3. Decision Log v5 — History / Rationale (HISTORY)
4. Design Reference — Visual reference only (REFERENCE ONLY)
5. OLD / Archive / Prototype — 구현 기준 사용 금지 (현재 해당 = 미채택 Design Concepts 3종)

## Environment
<!-- Owner: dev-lead. 실제 저장소에서 확인한 값만. 없으면 "-" -->

- Runtime / Version: Node v20.18.1 · npm 10.8.2
- Package Manager: npm (pnpm 미설치)
- Install Command: npm install
- Dev Command: npm run dev (Vite --strictPort) · Preview: npm run preview (:4173)
- Test Command: npm run test (Vitest) · E2E: npm run test:e2e (Playwright 3 project: desktop 1280x800 / tablet 900x1000 / mobile 390x844 · chromium 설치됨)
- Typecheck / Lint Command: npm run typecheck · npm run lint · 통합: npm run check (typecheck→lint→test→build)
- Build Command: npm run build (dist/)
- Local URL / Port: http://localhost:5173
- Required Local Service: none (IndexedDB/Dexie 브라우저 내장)
- Default Branch: main · Remote: https://github.com/hohocho6084/personal-erp (Public)
- Preview Hosting: GitHub Pages https://hohocho6084.github.io/personal-erp/ (main push → Actions deploy-pages.yml · build:pages) · Known: Deep link 직접 접속은 404.html fallback이라 화면은 정상이나 HTTP 404 + Console 1건

## Last Handoff
<!-- 덮어쓴다. 누적하지 않는다. -->

- From: dev-lead
- To: CEO
- Stage / Work Unit: Stage 8 · FINAL-REGRESSION 재실행 PASS (main c8d47b2 + docs)
- Completed IDs: DEV-G-05 DONE · BUG-G-05-01/02 RESOLVED · QA-G-05-03/04 DONE · QA-REG-18 DONE · QA-REG-19(Pages smoke) DONE
- Changed Files: docs/qa-checklist.md · docs/qa-issues.md · docs/development-checklist.md · docs/design/screenshots/reskin/*.png(27장 갱신) · project-state
- Validation / Evidence: npm run check exit 0 (Vitest 246/246, build OK) · e2e 867: 782 pass/84 skip/1 fail(cal23 desktop timeout, 단독 20 PASS = flaky) · axe 24 PASS · build:pages exit 0 · Pages 로컬/실사이트 첫 화면·메뉴 이동 · sample-backup.json 가져오기 후 데이터 표시 OK(Console error 0)
- Open Issues / Blockers: 미해결 Critical/Major/Minor 0 · Known Issue KNOWN-PAGES-01(Minor, Pages deep link 404 Console 1건, 비차단) · Known Risk = cal23 간헐 flaky
- Next Entry Condition: Stage 9 Release Gate (CEO) · push는 CEO
