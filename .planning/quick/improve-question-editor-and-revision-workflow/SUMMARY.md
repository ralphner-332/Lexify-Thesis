---
task: improve-question-editor-and-revision-workflow
type: quick
created: 2026-11-15
status: complete
---

# Summary: Improve Question Editor and Reference Answer Revision Workflow

## What Was Done
1. **Disabled Question Code Editing for Existing Questions:**
   - In `frontend/src/pages/admin/QuestionManager.tsx`, the `Question Code` input field is now disabled and styled with `bg-slate-100 cursor-not-allowed` when `editingQuestion` is present.
   - Prevents accidental desynchronization where an administrator edits the code field while the backend updates by persistent primary key UUID.
   - Added explanatory helper text: *"Question code is immutable to preserve foreign key linkages and evaluation lineage."*

2. **Display Current Question Code in Modal Header:**
   - The editor modal header now displays the active question code in a prominent high-contrast badge (`bg-slate-900 text-white rounded font-mono`).

3. **Created Historical Question Mapping (`questionMapping.ts`):**
   - Created `frontend/src/utils/questionMapping.ts` containing the verified historical cross-reference mapping for all 15 Test 1 questions.
   - Disclosed the specific historical numbering discrepancy:
     - **Active `TEST1-Q06`** (Universal Partnership: All Present Property - Hidilyn Diaz & Vico Sotto) corresponds to **Attorney Draft Questionnaire #8** (`TEST1-Q08` / `PHASE1-SET1-Q08`).
     - **Active `TEST1-Q08`** (Particular Partnership - Single Parcel Development) corresponds to **Attorney Draft Questionnaire #11** (`TEST2-Q01` / `TEST2-Q11`).
   - Integrated historical draft badges in both the Question Manager table view and the editor modal.

4. **Locked Model Reference Answer for Questions with Historical Evaluations:**
   - When a question has historical evaluation records (`editingQuestion.usageCount > 0`), the `scenario`, `modelAnswer`, and ARAC breakdown component textareas are now `readOnly` with clear `Locked Ground Truth` badges.
   - Explains that the reference answer is permanently locked to safeguard research integrity across completed student evaluations.

5. **Implemented "Create Revised Copy" Workflow:**
   - Added a prominent `Create Revised Copy` button inside the locked ground truth warning banner in the editor modal, as well as updating the table action tooltip.
   - Clicking `Create Revised Copy`:
     - Calls backend `api.questions.duplicate(sourceQ.id)`.
     - Creates a new revision in SQLite with a unique identifier (`${code}-REV`), unassigned (`testSet: null`, Question Bank only), and draft status (`approvalStatus: 'DRAFT'`).
     - Immediately switches the editor modal to the newly created revision so the administrator can input attorney-approved corrections without touching the original locked question.
     - Preserves all original V1 research records, snapshots, and 315 completed decimal evaluation scores.

6. **Verified Verification & Builds:**
   - Backend `tsc` passed with 0 errors.
   - Frontend `vite build` passed with 0 errors.
