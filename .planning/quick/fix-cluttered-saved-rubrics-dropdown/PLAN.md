# Quick Task: Fix Cluttered Saved Rubrics Dropdown

## Problem Statement
The Saved Rubrics dropdown currently displays 34 rubric records, including 31 automated test fixtures (e.g. `Test Partnership Rubric <timestamp>`, `Experimental 3-Criterion Rubric <timestamp>`, `Locked Rubric <timestamp>`, `Automated Test Rubric <model>`), 1 legacy model-specific rubric (`Llama 3.2 V2 Rubric`), and 1 attorney reference rubric (`attorney-approved-partnership-rubric`).
The administrator dropdown should display ONLY:
1. Original Official Locked Baseline (`default-criminal-law-rubric`)
2. Administrator-created shared rubrics (e.g., `Iteration 1.1`, `Iteration 1.2`, `Iteration 2.1`)

All 34 existing records must be preserved in the SQLite database for historical and academic research integrity (never deleted).
Saving a draft must NOT automatically activate it or replace existing evaluation assignments.

## Proposed Steps

1. **Schema & Classification Migration:**
   - Add optional field `category String? @default("ADMIN_SHARED")` to `Rubric` in `prisma/schema.prisma` (`ORIGINAL_BASELINE`, `ADMIN_SHARED`, `LEGACY_MODEL_SPECIFIC`, `TEST_FIXTURE`, `ATTORNEY_REFERENCE`).
   - Run `npx prisma db push` non-destructively.
   - Run a migration script to categorize all 34 existing records.

2. **Backend Service Adjustments (`src/services/rubric.service.ts`):**
   - Update `listSharedRubrics(options?: { includeAll?: boolean })`:
     - Default query returns ONLY `category: 'ORIGINAL_BASELINE'` and `category: 'ADMIN_SHARED'`, filtering out `TEST_FIXTURE`, `LEGACY_MODEL_SPECIFIC`, and `ATTORNEY_REFERENCE`.
     - Ensures `default-criminal-law-rubric` is always first in the list as `Original Baseline (Philippine Partnership Law)`.
   - Update `saveSharedRubric`:
     - Creates/updates rubric with `category: 'ADMIN_SHARED'`.
     - Remove automatic assignment/activation into `RubricAssignment` upon saving draft (satisfying Requirement 12).
   - Add `getRubricsAuditBreakdown()` to return the exact counts and audit history across categories.

3. **Frontend UI Updates (`frontend/src/pages/admin/RubricBuilder.tsx`):**
   - Main dropdown displays only:
     - `Original Baseline (Philippine Partnership Law) [Locked Baseline]`
     - Administrator-created shared rubric drafts and versions
   - Add a "View All Historical & Test Records" modal / drawer in the UI:
     - Shows the full breakdown of all 34 records categorized with badges.
     - Displays historical context explaining why test fixtures exist and confirming they are preserved for audit evidence.
   - Add visual badge distinguishing `Original Locked Baseline` vs `Administrator Shared Rubric`.

4. **Test Fixture Hygiene (`scripts/test-*.ts` & `src/test-*.ts`):**
   - Ensure all test scripts set `category: 'TEST_FIXTURE'` and strictly clean up in `finally` blocks.
   - Update `scripts/test-rubric-management-system.ts` to clean up its test fixtures.

5. **Automated Verification:**
   - Write a verification script `scripts/test-rubric-dropdown-filtering.ts` that validates:
     - Total rubrics in DB = 34+
     - Main dropdown returns ONLY the original baseline + admin shared rubrics
     - All 31 test fixtures + 1 legacy + 1 attorney reference are hidden from main dropdown
     - Creating a draft does NOT activate it in `RubricAssignment`
     - All 52 historical evaluations remain intact
   - Run `npx ts-node scripts/test-rubric-dropdown-filtering.ts`
   - Run `npm run build` across frontend and backend.
