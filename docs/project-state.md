# Project State
<!-- Owner: CEO. Compact Current State만 유지한다. History는 Git / decision-log에서 본다.
     Stage 6~8 동안 dev-lead가 Active Agent / Active Work Unit / Environment / Last Handoff를 갱신한다(Current Stage는 CEO만).
     다른 Agent는 이 파일을 수정하지 않고 결과를 반환한다. -->

- Current Stage: 5 Design
- Stage Status: IN_PROGRESS · ui-designer 시안 작성 → 사용자 확정 전 Final 아님 · Stage 6 Technical Design 미시작
- Level 3 Decisions: 2026-10-16 Platform = Responsive Web (Desktop + Mobile responsive · 현재 Wireframe의 Desktop / Mobile 구조 그대로) · v1 제외 = iOS Native App · Android Native App · 별도 Mobile App / 2026-10-16 Visual = Stage 5 Design을 ui-designer로 진행(A안) · DESIGN.md는 REFERENCE ONLY · Screen ID · Navigation · 기능 · Layout · Responsive 구조 변경 없음
- Active Agent: ui-designer
- Active Work Unit: -
- Blockers: none
- Skipped Stages: 1 Discovery — 제품 정의가 Claude Design 문서로 이미 확정됨 · 3 Prioritization — v1 범위가 각 Module Wireframe · IA v5에 확정되어 별도 우선순위 문서 불필요   <!-- 예: "3 Prioritization — 기능 1개". Manifest에는 Skip을 적지 않는다 -->
- Last Updated: 2026-10-16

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
| Visual | - | PENDING | design-system · final design 미작성 (Stage 5). DESIGN.md는 아래 Design Reference |
| Technical | - | PENDING | tech-design · Environment는 Stage 6 dev-lead가 작성 |
| Decision History | docs/wireframe/Personal ERP Decision Log v5.dc.html | HISTORY | 결정 이력 · 변경 이유 · 제외 대안만 · 구현 기준 아님 · 다음 번호 DB42– · F55– · M22– · E23– · ST9– |
| Design Reference | docs/design/references/ | REFERENCE ONLY | DESIGN.md = 시각 참고 자료 (타 서비스 스타일 레퍼런스) · 기능 / 정책 / Screen ID / Navigation Authority 아님 |

**구현 해석 우선순위** (같은 내용을 여러 문서가 설명하면 상위 Authority 기준 · 새 충돌 해결 규칙 아님 · CURRENT끼리 실제 충돌 시 CEO Escalate)
1. 해당 기능을 소유한 최신 Module Wireframe + 적용되는 최신 Policy (CURRENT)
2. IA v5 — 구조 / Navigation / Canonical ID (CURRENT)
3. Decision Log v5 — History / Rationale (HISTORY)
4. Design Reference — Visual reference only (REFERENCE ONLY)
5. OLD / Archive / Prototype — 구현 기준 사용 금지 (현재 저장소에 해당 파일 없음)

## Environment
<!-- Owner: dev-lead. 실제 저장소에서 확인한 값만. 없으면 "-" -->

- Runtime / Version: -
- Package Manager: -
- Install Command: -
- Dev Command: -
- Test Command: -
- Typecheck / Lint Command: -
- Build Command: -
- Local URL / Port: -
- Required Local Service: -
- Default Branch: -

## Last Handoff
<!-- 덮어쓴다. 누적하지 않는다. -->

- From: CEO
- To: ui-designer (Stage 5 Design)
- Stage / Work Unit: Stage 5 진입 · Visual System 시안
- Completed IDs: -
- Changed Files: docs/project-state.md
- Validation / Evidence: Stage 4 Exit = Manifest 확정(47e0401) · Platform / Visual 진행 방식 사용자 확정(2026-10-16)
- Open Issues / Blockers: none
- Next Entry Condition: 시안 중 사용자 선택 → design-system · final design 사용자 확정 → Manifest Visual CURRENT → Stage 6 dev-lead
