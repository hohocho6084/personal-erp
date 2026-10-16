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
