---
task: remove-test0-from-official-interface
type: quick
created: 2026-11-14
status: completed
---

# Summary: Remove Test 0 From the Official Testing Interface

## Outcome
Successfully transitioned the Lexify user interface from preliminary calibration (Test 0) to actual official student testing. Test 0 has been removed from the visible Model Comparison interface and Research Export test selection controls, making Test 1 the default official testing view. All historical Test 0 calibration records (45 evaluations, attorney session data, exports) remain strictly preserved and immutable in SQLite.

## Key Changes
1. **Model Comparison Dashboard (`frontend/src/pages/admin/ModelComparisonDashboard.tsx`):**
   - Removed the `Test 0` tab button from the test selector. The visible tabs are now strictly `[Test 1] [Test 2] [Test 3]`.
   - Set `initialTestSet` and `selectedTestSet` default to `'TEST_1'`.
   - Updated header badge to `Empirical Multi-LLM Evaluation · Official Student Testing`.
   - Updated title to `Three-Model Legal Assessment Analytics`.
   - Updated version badge to `V1.0 (Official Attorney ARAC Scoring)`.
   - Strictly filtered `studentGroups` to exclude any preliminary calibration or demo records.
   - Cleaned up table headers and hierarchy labels for official student test evaluation.
   - Added automatic fallback so legacy URL queries referencing `?testSet=TEST_0` gracefully redirect to `TEST_1`.
2. **Research Export Report Portal (`frontend/src/pages/admin/ResearchExportReportPortal.tsx`):**
   - Changed default export test selection from `TEST_0` to `TEST_1`.
   - Updated visible test buttons for Class Records and Q&A packets to `[T1] [T2] [T3] [All]`.
   - Added a dedicated "Historical Research Archive (Test 0)" section at the bottom for researchers who need to download historical calibration Excel or PDF files.
3. **Backend Export Controllers & Services (`src/controllers/export.controller.ts`, `src/services/export.service.ts`):**
   - Updated default `testSet` query parameter fallback from `'TEST_0'` to `'TEST_1'`.
   - Ensured official test exports include both `OFFICIAL_STUDENT_EVALUATION` and `OFFICIAL_STUDENT_RETEST` records, with the latest decimal retests taking precedence.
   - Strictly excluded Test 0 calibration records from Test 1, Test 2, and Test 3 exports.

## Verification
- `scripts/verify-test0-removal-acceptance.ts`: 9 / 9 passed.
- `src/test-attorney-decimal-scoring.ts`: 16 / 16 passed.
- Backend build (`tsc`): 0 errors.
- Frontend build (`tsc && vite build`): 0 errors.
- SQLite `dev.db` audit:
  - 45 `PRELIMINARY_CALIBRATION` records preserved intact.
  - 315 `OFFICIAL_STUDENT_RETEST` records preserved intact.
  - 315 `OFFICIAL_STUDENT_EVALUATION` historical records preserved intact.
