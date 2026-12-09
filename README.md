# MY.ERP — 개인용 ERP (Personal ERP)

일정 · 메일 · 가계부 · 메모/할 일을 **하나의 대시보드**에서 확인하고 바로 입력하는 개인용 웹앱입니다.
기획부터 구현 · QA까지 AI(Claude Design · Claude Code)로 진행했고, 저는 **Product Owner**로서 제품 방향 · 범위 · 핵심 결정을 맡았습니다.

| Desktop (1280) | Mobile (390) |
|---|---|
| ![Dashboard Desktop](docs/design/screenshots/reskin/desktop-dashboard.png) | ![Dashboard Mobile](docs/design/screenshots/reskin/mobile-dashboard.png) |

## 🔗 바로 써보기

**https://hohocho6084.github.io/personal-erp/**

처음에는 데이터가 비어 있습니다. 샘플 데이터로 보려면:
1. [sample-backup.json](https://raw.githubusercontent.com/hohocho6084/personal-erp/main/docs/portfolio/sample-backup.json) 다운로드 (링크 우클릭 → 다른 이름으로 저장)
2. 사이트에서 **설정 → 데이터 관리 → 가져오기**로 파일 선택 → 복원

샘플은 2026-10 ~ 2027-01 기간 데이터입니다. 모든 데이터는 방문자 브라우저에만 저장되고 서버로 전송되지 않습니다.

## 한눈에 보기

| 항목 | 내용 |
|---|---|
| 무엇을 | 흩어진 개인 데이터(일정 · 메일 · 지출 · 메모)를 한 화면에서 요약 · 이동 · 입력하는 Responsive Web App |
| 어떤 도구로 | **Claude Design** — Wireframe · IA · Policy 문서 작성 / **Claude Code** — 멀티 에이전트(CEO · 기획 · 개발 리드 · 개발 · QA)로 설계 · 구현 · 검증 |
| 내 역할 | Product Owner — 문제 정의, v1 범위 확정, Level 3 결정(플랫폼 · 시각 방향 · 정책), AI 에이전트 운영 규칙(`CLAUDE.md`) 설계, 산출물 검수 |
| 기술 | Vite · React · TypeScript · Tailwind CSS v4 · Dexie(IndexedDB) · Zustand · react-hook-form + zod · Vitest · Playwright · axe-core |
| 규모 | 커밋 200+ · 소스 약 14.5k줄 · Work Unit 23개 · QA Case 248개 · 단위 테스트 245개 · E2E 867개(3 Viewport) |

## 문서

- [기획 요약](docs/portfolio/planning-summary.md) — 문제 · 타깃 · 핵심 기능 · 범위 · 진행 현황 · 남은 개발
- [AI 활용 과정 기록](docs/portfolio/ai-workflow.md) — Claude Code를 어떻게 운영했는지, 실제 사례
- 원본 기획 문서: [docs/wireframe/](docs/wireframe/) (IA v5 · Dashboard v3 · Calendar v2 · Finance v3 · Memo v1 · Mail v1 · Settings v1 · Decision Log v5)
- 기술 설계: [docs/tech-design.md](docs/tech-design.md) · 작업 단위: [docs/development-checklist.md](docs/development-checklist.md) · QA: [docs/qa-checklist.md](docs/qa-checklist.md) · [docs/qa-issues.md](docs/qa-issues.md)

## 진행 현황 (2026-12 기준)

- ✅ 기획(IA · Wireframe 7종 · Policy) → 기술 설계 → 구현(23 Work Unit) → 최종 회귀 검증 PASS
- ✅ 시각 디자인 교체(Re-skin, DB42) — 시각 결함 2건은 [Issue #1](https://github.com/hohocho6084/personal-erp/issues/1) → [PR #4](https://github.com/hohocho6084/personal-erp/pull/4)로 수정
- ✅ 최종 회귀 재실행 PASS → **v1 Release (2026-12-09, GitHub Pages)**
- 🔜 후속: Gmail API 연동 · Google Calendar 연동(Phase 2) · 번들 Code Splitting 등 → [기획 요약 §6](docs/portfolio/planning-summary.md#6-남은-개발-영역)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck → lint → test → build
npm run test:e2e   # Playwright (desktop / tablet / mobile)
```

서버가 없는 앱입니다. 모든 데이터는 브라우저(IndexedDB)에만 저장되고, 기기 간 이동은 설정 > 데이터의 JSON 백업/복원으로 합니다.
