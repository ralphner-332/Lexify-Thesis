---
task: remove-audit-trail-version-history-rubrics-ui
type: quick
created: 2026-12-09
status: in-progress
---

# Plan: Remove Audit Trail and Version History from Rubrics UI

## Objective
Remove the **Audit Trail** and **Version History** buttons (and their exclusively associated modal/state/import code) from the **Shared Rubrics Management** header in `frontend/src/pages/admin/RubricBuilder.tsx`, while keeping **Iteration Rubrics (V1 / V2 / V3)**, saved rubric selection, and the five ARAC criteria untouched.

## Scope & Safety
- Frontend UI cleanup only (`frontend/src/pages/admin/RubricBuilder.tsx`).
- Zero changes to backend routes, Prisma schema, migrations, rubrics, weights, or the 945 official AI evaluations.

## Verification
1. Verify removed buttons and orphaned handlers are absent in `RubricBuilder.tsx`.
2. Run `npm --prefix frontend run build` and `npx --prefix frontend tsc --noEmit`.
3. Re-verify SQLite record counts (`945` official evaluations, `38` rubrics, `2046` audit logs, `105` expert evaluations).
