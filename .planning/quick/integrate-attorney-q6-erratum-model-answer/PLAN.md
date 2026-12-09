---
task: integrate-attorney-q6-erratum-model-answer
type: quick
created: 2026-11-15
status: in-progress
---

# Plan: Integrate Attorney's Official Q6 Erratum Model Answer

## Objective
Integrate the legal expert's official corrected model reference answer and aligned statutory ground truth for the Hidilyn Diaz and Vico Sotto scenario (`TEST1-Q06`) using a safe revision copy (`TEST1-Q06-REV`), while preserving all existing research datasets, historical evaluations, and original V1 snapshots.

## Requirements
1. Identify the correct question: `TEST1-Q06` (Universal Partnership of All Present Property, Hidilyn Diaz & Vico Sotto scenario, formerly Attorney Draft #8). Do not touch `TEST1-Q08`.
2. Add `Article 1773` to `src/data/ra386-statutory-sources.ts` so the Ground Truth Invariant Gate has verified Civil Code text.
3. Create official revised copy `TEST1-Q06-REV` via `QuestionService.duplicateQuestion`.
4. Update `TEST1-Q06-REV` with:
   - Full Model Reference Answer (exact attorney text).
   - Structured ARAC components (Answer, Rule, Application, Conclusion).
   - Relevant provisions: Articles 1778, 1771, and 1773.
   - Statutory elements: 6 attorney-aligned criteria.
   - Legal sources: Verified RA 386 records for 1778, 1771, and 1773.
   - Unassigned test set: `testSet: null` (Question Bank only, not in Test 1, 2, or 3).
5. Protect all historical research results:
   - Original `TEST1-Q06` remains locked and intact.
   - All 315 official V1.0 retest evaluations remain unchanged.
   - Student drafts and snapshots remain 100% immutable.
   - No AI evaluations are executed.
6. Verify and report on baseline comparability for V1–V3.
