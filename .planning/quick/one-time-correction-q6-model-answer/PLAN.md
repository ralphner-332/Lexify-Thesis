---
task: one-time-correction-q6-model-answer
type: quick
created: 2026-11-15
status: in-progress
---

# Plan: One-Time Correction of Question 6 Model Answer

## Objective
Apply the attorney's official erratum correction directly to the existing `TEST1-Q06` database record, replacing the previous flawed model reference answer with the authoritative attorney-approved text while preserving all historical evaluations, student drafts, and research snapshots intact.

## Requirements
1. Back up SQLite database `prisma/dev.db` to a timestamped backup before any modifications.
2. Locate existing `TEST1-Q06` record and verify scenario matches Hidilyn Diaz and Vico Sotto.
3. Update ONLY `TEST1-Q06` with:
   - Corrected model reference answer (verbatim attorney text).
   - Four matching ARAC component fields (Answer, Rule, Application, Conclusion).
   - Supporting legal provisions: `Article 1778, Civil Code`, `Article 1771, Civil Code`, `Article 1773, Civil Code`.
   - Supporting statutory elements: 6 attorney-aligned criteria.
   - Legal sources: Verified RA 386 records for 1778, 1771, 1773.
4. Record an immutable audit log entry in `AuditLog` preserving the original model answer, reason for erratum, and timestamp.
5. Keep all existing student responses, evaluation records, and their question snapshots unchanged in SQLite.
6. Keep `TEST1-Q06` approved (`approvalStatus: 'APPROVED'`) and assigned to Test 1 (`testSet: 'TEST_1'`, `orderIndex: 6`).
7. Clean up the draft revision `TEST1-Q06-REV` that was created in the previous step if no longer needed, or keep it unassigned. (The user states: "Do not duplicate the question, create a revision, or change its question code. We only want to replace the incorrect model answer in the EXISTING Question Bank record.") We can remove `TEST1-Q06-REV` so the Question Bank remains clean with exactly 15 active Test 1 questions.
8. Maintain global edit protection in `QuestionService.updateQuestion` and frontend UI.
9. Do not rerun any Ollama evaluations.
10. Run backend and frontend verification tests.
