---
task: final-frontend-cleanup
type: quick
created: 2026-11-28
status: in-progress
---

# Plan: Lexify Final Frontend Cleanup, Functionality Audit, and Design Consistency

## Objective
Finalize and polish the Lexify web application for research defense across all student-facing and administrator portals. Ensure clean educational language in the student feedback view, seamless inspect navigation from Admin Overview, canonical student ordering (Student-01 to Student-07), natural numerical question ordering (Q01 to Q15), removal of redundant test wave selectors (locking active research to Test 1), consolidation of PDF exports into the Exports portal, accurate V3 iteration lineage in the rubrics interface, unified design aesthetics, and complete data immutability preservation.

## Key Phases
1. **Student View Feedback Simplification (`FeedbackViewer.tsx`)**:
   - Rename feedback headers to educational phrasing: `Overall Feedback`, `What You Did Well`, `What You Missed`, `How You Can Improve`.
   - Remove technical flags badge (`Evaluation Flags: LIVE_LOCAL_MODEL`) from student view.
   - Sanitize machine-like string artifacts such as `conclusionScore: 0.50` appearing as diagnostic reasoning.
   - Retain raw evaluation data immutability while providing clean, readable text.
   - Audit and document AI inconsistencies/hallucinations (e.g. Q01 loan vs partnership) in the report.
2. **Admin Overview Inspect Fix (`AdminDashboard.tsx` & `SubmissionsExplorer.tsx`)**:
   - Enable "Inspect" action in the Recent Submissions table to directly open the specific selected student's submission modal with query param or state.
3. **Admin Submissions Cleanup & Ordering (`SubmissionsExplorer.tsx` & `MultiModelSubmissionsExplorer.tsx`)**:
   - Remove "Export Student Answers to PDF" header button and individual row "PDF" buttons.
   - Enforce canonical student ordering: `Student-01` through `Student-07`.
   - Enforce numerical question ordering: `TEST1-Q01` through `TEST1-Q15`.
   - Verify Inspect and Compare 3 Models actions.
4. **Model Comparison Cleanup (`ModelComparisonDashboard.tsx`)**:
   - Remove redundant Test 1 / Test 2 / Test 3 tabs; lock active test set to `'TEST_1'`.
   - Verify/reconcile "Export to Excel" button with Exports tab.
5. **Questions Page Cleanup (`QuestionManager.tsx`)**:
   - Focus view directly on the 15 official research questions (TEST1-Q01 to TEST1-Q15).
   - Remove unnecessary Test 2 / Test 3 selectors, draft-wave cards, and outdated wave descriptions.
   - Audit EVALS count, Elements, Provisions, Citations metadata in the report.
6. **Rubrics Interface Simplification (`RubricBuilder.tsx`)**:
   - Update V3 lineage card count to `315 Official Evaluations Completed - Research Frozen`.
   - Clean up layout hierarchy and audit tabs.
7. **Models Page (`ModelConfigConsole.tsx`)**:
   - Preserve all model identifiers and configurations strictly without changes. Check styling.
8. **Exports Consolidation (`ResearchExportReportPortal.tsx`)**:
   - Relocate "Student Answers PDF" download section to Exports tab. Remove unused Test 2/Test 3 selectors.
   - Verify all official export files.
9. **Design System Consistency**:
   - Unify typography, cards, buttons, modals, and spacing across Student and Admin pages.
10. **Verification & Deliverable**:
    - Build frontend and verify no regressions.
    - Run Puppeteer verification to capture live screenshots of updated UI.
    - Produce `LEXIFY FINAL FRONTEND CLEANUP AND FUNCTIONAL VERIFICATION REPORT`.
