---
task: remove-test0-from-official-interface
type: quick
created: 2026-11-14
status: in-progress
---

# Plan: Remove Test 0 From the Official Testing Interface

## Objective
Transition the Lexify user interface from preliminary calibration (Test 0) to actual official student testing. Remove Test 0 from the visible Model Comparison interface and make Test 1 the default official testing view, while preserving all Test 0 historical records, exports, and calibration data in SQLite.

## Requirements
1. Remove Test 0 button/tab from Model Comparison page: display only [Test 1] [Test 2] [Test 3].
2. Default to Test 1 when visiting Model Comparison (`/admin/comparisons`).
3. Update headers, badges, and descriptions to reflect official student testing and V1.0 Attorney ARAC Scoring.
4. Keep Test 1 displaying the 7 official students and their 315 decimal evaluation results across Llama 3.2 3B, Phi-4-mini 3.8B, and Gemma 2 2B.
5. Strictly exclude Test 0 calibration records from Test 1, Test 2, and Test 3 results, statistics, and official exports.
6. Preserve all Test 0 records in SQLite dev.db (45 calibration records, Annie Castro historical records, etc.).
7. Ensure seamless tab switching between Test 1, Test 2, and Test 3 with proper empty states.
8. Align default export parameters to Test 1.
9. Pass full backend and frontend builds.

## Implementation Steps
1. Edit `frontend/src/pages/admin/ModelComparisonDashboard.tsx`:
   - Set `selectedTestSet` type to `'TEST_1' | 'TEST_2' | 'TEST_3'` with default `'TEST_1'`.
   - Update tab selector buttons to Test 1, Test 2, Test 3 only.
   - Clean up header titles, badges, and descriptions for official student testing.
   - Ensure strict filtering in `studentGroups` so no calibration records leak into Test 1/2/3.
2. Edit `frontend/src/pages/admin/ResearchExportReportPortal.tsx`:
   - Set default test to `TEST_1`.
   - Update test selector controls for official tests.
   - Update descriptions to reflect Test 1 official evaluations.
3. Edit `src/controllers/export.controller.ts` & `src/services/export.service.ts`:
   - Default fallback `testSet` parameter to `'TEST_1'`.
4. Verification & Builds:
   - Run `src/test-attorney-decimal-scoring.ts`.
   - Verify DB preserves 45 calibration records and 315 retest evaluations.
   - Run backend `tsc` and frontend `vite build`.
