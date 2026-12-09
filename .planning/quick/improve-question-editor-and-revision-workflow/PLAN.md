---
task: improve-question-editor-and-revision-workflow
type: quick
created: 2026-11-15
status: in-progress
---

# Plan: Improve Question Editor and Reference Answer Revision Workflow

## Objective
Safely enhance the Question Manager interface and reference answer revision workflow to protect research reproducibility, eliminate the TEST1-Q06 vs TEST1-Q08 numbering confusion, prevent accidental attempts to overwrite locked ground truth in-place, and provide an intuitive "Create Revised Copy" workflow for preparing attorney-approved corrections.

## Requirements
1. Disable editing of the Question Code field for existing questions. Original UUID and question code remain unchanged.
2. Display the current question code clearly in the editor modal title with distinct visual badge.
3. Where verified historical mapping exists, display the previous attorney questionnaire number separately from the current database code (specifically resolving TEST1-Q06 vs TEST1-Q08).
4. When an administrator attempts to modify a question with historical evaluations, explain clearly that the model reference answer is locked for research integrity.
5. Add a "Create Revised Copy" action that duplicates the question into a draft revision with its own unique identifier and preserves historical evaluations uncorrupted.
6. Any revised copy must:
   - Have its own unique internal identifier (`${code}-REV`).
   - Preserve the original scenario and model-answer history.
   - Require explicit attorney approval (`approvalStatus: 'DRAFT'`).
   - Record its relationship to the original question in the audit log and title.
   - Remain outside official evaluation runs until explicitly approved and selected.
7. Do not automatically assign a revised question to Test 2 or Test 3 (`testSet: null`, Question Bank only).
8. Do not change the active 15-question research benchmark, student responses, existing snapshots, or completed V1 scores.
9. Do not rerun AI evaluations.
10. Keep all original V1 research records immutable.
11. Verify the specific TEST1-Q06 and TEST1-Q08 historical numbering discrepancy.
12. Run frontend and backend verification tests.
13. Report whether changing reference answers would require a new V1 baseline to maintain a fair V1–V3 comparison.

## Implementation Steps
1. Add `HISTORICAL_QUESTION_MAPPINGS` in `frontend/src/utils/questionMapping.ts` or `QuestionManager.tsx` mapping active Test 1 codes (TEST1-Q01 through TEST1-Q15) to their original attorney draft questionnaire numbers (e.g. TEST1-Q06 -> Draft #8, TEST1-Q08 -> Draft #11).
2. Enhance `frontend/src/pages/admin/QuestionManager.tsx`:
   - Disable Question Code input when `editingQuestion` is present.
   - Prominently display active Question Code and Attorney Draft cross-reference in modal header and table view.
   - When `editingQuestion.usageCount > 0`:
     - Lock `scenario` and `modelAnswer` textareas with a clear visual lock banner and explanation.
     - Add a one-click "Create Revised Copy" button directly in the lock banner.
   - Implement `handleCreateRevisedCopy` that duplicates the question, opens the newly created revision in the editor, and prompts the user to input the attorney's approved modifications.
3. Verify backend `QuestionService.duplicateQuestion`:
   - Ensure duplicated question is strictly `testSet: null`, `orderIndex: 0`, and `approvalStatus: 'DRAFT'`.
4. Run verification tests (frontend build `npm run build`, backend build `npx tsc`).
