---
task: remove-export-pdf-from-inspect-modal
type: quick
created: 2026-11-28
status: complete
---

# Plan: Lexify Admin View — Remove Export PDF from Inspect Modal

## Objective
Remove the "Export PDF" button from the Inspect modal header in `Admin → Submissions → Inspect` (`SubmissionsExplorer.tsx`). Preserve the Overall Score display, the Close (X) button, and all modal inspection features (model switching, V1/V2/V3 iteration switching, question scores, criterion breakdowns, rationales, 3-model explorer link). Ensure PDF exports remain fully operational in the `Admin → Exports` portal and through the backend API.

## Requirements
1. In `SubmissionsExplorer.tsx`, remove the `<button ... onClick={() => handleExportSingle(selectedSubmission)}>...Export PDF...</button>` located beside the Overall Score display.
2. Remove the unused helper `handleExportSingle` if it is no longer referenced, ensuring strict `tsc` compilation with `noUnusedLocals: true`.
3. Keep the Overall Score card and Close (X) button cleanly aligned with balanced spacing (`gap-4` or `gap-3`).
4. Keep all existing inspection features intact:
   - AI model selection (Llama 3.2, Phi-4-mini, Gemma 2)
   - Iteration selection (V1, V2, V3)
   - Student written essay display
   - 5 ARAC criterion scores and diagnostic breakdown
   - Evaluation rationale, evidence, and flags
   - Full 3-Model Explorer link
5. Verify that PDF export functionality remains intact in `Admin → Exports` (`ResearchExportReportPortal.tsx`) and backend routes.
6. Verify zero impact on research data immutability (evaluations, scores, rubrics, questions).
