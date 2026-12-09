---
task: fix-model-comparison-and-scoring
type: quick
created: 2026-10-24
status: complete
---

# Plan: Fix Model Comparison Dashboard & Implement Exact Weighted Scoring Method

## Problem
1. Model Comparison Dashboard currently displays historical preliminary results (Llama: 47/75, Phi: 71/75, Gemma: 72/75) from database session `04dfe4e4-0dc9-42f1-b97b-b412378ae243`. The latest preliminary verification results (Llama: 60/75, Phi: 62/75, Gemma: 59/75) were stored in `exports/preliminary-test-post-fix-v2.json` and are not directly selectable in the dashboard.
2. The evaluation matrix "Total" column displayed the raw percentage out of 100 (e.g. 68.00, 85.00) instead of the mandatory converted 5-point scale (e.g. 3.40, 4.25, 5.00).
3. The custom rounding rule (decimal portion <= 0.50 rounds DOWN, > 0.50 rounds UP) must be strictly and consistently enforced across all components using a single source of truth.

## Requirements
- Task 1: Identify root cause of old results display; preserve historical DB records; add clearly labeled "Preliminary Testing" dataset option (labeled "Attorney Ground Truth Calibration"); preserve existing filters; verify target scores: Llama 60/75, Phi 62/75, Gemma 59/75.
- Task 2: Implement exact weighted scoring method: 5 criteria (15/15/30/30/10 = 100); converted 5-point score = (raw % / 100) * 5; custom rounding rule strictly > 0.50 rounds UP, <= 0.50 rounds DOWN; matrix Total column displays /5.00, Rounded displays /5, Weighted Score is sum of 15 Rounded scores /75.
- Task 3: Apply single source of truth across dashboard, exports, feedback viewer, reports, and services.
- Task 4: Verify with automated tests covering all 13 required test cases plus floating-point edge cases.

## Execution Steps
1. Update `src/utils/scoring.ts` and `frontend/src/utils/scoring.ts` with standard, strictly validated 5-point conversion, epsilon-safe custom rounding, and test 1 weighted scoring.
2. Update backend `EvaluationService.getAdminEvaluations`, `EvaluationController`, and API client to support `dataset=PRELIMINARY` returning the 45 verified calibration evaluations from `exports/preliminary-test-post-fix-v2.json` without modifying `dev.db`.
3. Update `export.service.ts` to support `dataset: 'PRELIMINARY'`, update Excel and CSV columns to display Total on 5-point scale (/5.00) and Rounded (/5), and ensure Weighted Score /75.
4. Update `ModelComparisonDashboard.tsx` to add "Preliminary Testing" dataset button, label records as "Attorney Ground Truth Calibration", format Total column on 5-point scale (/5.00), and display Weighted Score /75.
5. Update `FeedbackViewer.tsx` and `SubmissionsExplorer.tsx` to align with the 5-point scale and Test 1 /75 maximum.
6. Write and run automated test suite `src/test-weighted-scoring-method.ts` verifying all 13 test cases.
7. Run frontend build verification.
8. Deliver comprehensive report.
