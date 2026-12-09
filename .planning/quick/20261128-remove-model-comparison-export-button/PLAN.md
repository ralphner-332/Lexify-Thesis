---
task: remove-model-comparison-export-button
type: quick
created: 2026-11-28
status: complete
---

# Plan: Lexify Admin View — Remove Export to Excel Button from Model Comparison

## Objective
Remove the redundant green "Export to Excel" button from the top-right controls of the "Three-Model Legal Assessment Analytics" section on the Admin Model Comparison page (`ModelComparisonDashboard.tsx`). Maintain clean header spacing and alignment with the iteration selectors, test set badge, evaluator version badge, and student search bar. Retain all underlying Excel and CSV export functionality exclusively under `Admin → Exports` (`ResearchExportReportPortal.tsx`).

## Scope & Requirements
1. In `ModelComparisonDashboard.tsx`:
   - Remove the `<button onClick={handleExportExcel}>...Export to Excel...</button>`.
   - Remove unused state `exportingExcel`.
   - Remove unused function `handleExportExcel`.
   - Remove unused import `FileSpreadsheet`.
2. Keep all existing features:
   - Iteration 1 (V1), Iteration 2 (V2), and Iteration 3 (V3) selectors.
   - Test 1 (Official 15 Questions) indicator.
   - Dynamic Evaluator Version badge (`V1.0`, `V2.0`, `V3.0`).
   - Student/question search input.
   - 7 canonical students (Student-01 through Student-07) and 15 official questions (TEST1-Q01 through TEST1-Q15).
   - Three-model evaluation matrix with 5 ARAC criteria and weighted totals.
3. Keep exports centralized in `Admin → Exports`:
   - Do not remove or alter backend export endpoints (`/api/exports/class-record-excel`, etc.) or export services.
4. Verify:
   - Button is absent from Model Comparison.
   - Header is clean, balanced, and responsive.
   - Iteration switching, search filtering, and evaluation matrix function properly.
   - Excel export remains fully functional under Admin &rarr; Exports.
   - Zero modifications to evaluation records, rubrics, questions, or scores (100% research immutability).
