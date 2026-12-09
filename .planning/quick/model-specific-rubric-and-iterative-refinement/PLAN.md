---
task: model-specific-rubric-and-iterative-refinement
type: quick
created: 2026-10-24
status: in-progress
---

# Plan: Model-Specific Rubric Management & Iterative Refinement System

## Problem
1. Currently, Lexify uses a single active rubric across all 3 models with fixed 15/15/30/30/10 weights.
2. The empirical thesis study requires iterative refinement across 3 iterations (V1 -> V2 -> V3) to examine whether model-specific rubric refinements (e.g., tailoring prompt instructions and weights for Llama, Phi-4-mini, or Gemma 2) can close the scoring gap with attorney expert evaluations.
3. The system needs a full model-specific rubric management interface, editable criteria descriptions and weights (strictly validated to 100%), model and iteration assignment, version control/locking, agreement analysis against expert attorney evaluations, and dual comparison modes (Common Baseline vs. Model-Specific Refinement).

## Requirements & Scope
- **Task 1:** Dedicated Model-Specific Rubric Management UI (Model selector: All, Llama, Phi, Gemma; Iteration selector: V1, V2, V3; Status: Draft, Approved, Active, Locked, Archived; duplication/branching).
- **Task 2:** Editable criterion percentages (validation: all 5 criteria present, weights >= 0, sum == 100%, real-time counter, reject invalid, preserve original V1).
- **Task 3:** Editable criterion descriptions and detailed scoring instructions (full credit, partial credit, zero credit, acceptable variations, examples; preserved 5 core identities).
- **Task 4:** Model-specific rubric assignment (engine loads exact rubric for model + iteration; shared fallback; reject ambiguous/incomplete assignments before inference; display rubric version).
- **Task 5:** Preserved weighted scoring method (raw weighted percentage -> 5-point scale -> custom rounding <=0.50 down, >0.50 up; Test 1 denominator always 75; centralized utility).
- **Task 6:** Version control and iteration history (lineage, parent rubric, change justification, SHA-256 configHash, locking on official iteration start, locked V1 preserved).
- **Task 7:** Expert vs. LLM agreement analysis (MAE, bias, criterion-level deltas, tolerance agreement rates, iteration progression V1->V2->V3, attorney validation dataset with correct, partial, incorrect answers; no artificial score modifications).
- **Task 8:** Fair research comparison modes (Common Baseline Comparison vs. Model-Specific Refinement Comparison; clear labels).
- **Task 9:** Updated dashboard and exports (rubric version, model, iteration, weights, Total /5, Rounded /5, Weighted Score /75, rubric diff viewer, Excel and CSV exports).
- **Task 10:** Comprehensive automated test suite verifying all 13 test requirements.

## Implementation Steps
1. **Schema Migration:** Update `prisma/schema.prisma` with `targetModel`, `targetIteration`, `status`, `version`, `parentRubricId`, `changeJustification`, `configHash`, `isLocked`, `lockedAt`, `comparisonMode` on `Rubric`, and detailed instruction fields on `RubricCriterion`. Run migration / `prisma db push` / `prisma generate`.
2. **Scoring Utilities Extension:** Extend `src/utils/scoring.ts` & `frontend/src/utils/scoring.ts` to support dynamic criteria weights while preserving default 15/15/30/30/10 and Test 1 /75 maximum.
3. **Rubric Service & Controllers:** Update `src/services/rubric.service.ts` with model/iteration assignment, versioning, duplication, locking, hashing, validation, and diffing. Expose API routes in `rubric.controller.ts` & `rubric.routes.ts`.
4. **AI Evaluation Dynamic Engine:** Update `src/services/ai-evaluator.service.ts` to construct Pass 2 prompts and validate schemas dynamically based on the assigned rubric's criteria weights and detailed instructions. Update `EvaluationService` to resolve assigned rubric per model and iteration.
5. **Agreement Analysis Service & Controller:** Create `src/services/agreement-analysis.service.ts` and `agreement.controller.ts` computing MAE, bias, tolerance rates, criterion deltas, and iteration progression for Common Baseline and Model-Specific modes.
6. **Frontend UI Implementation:**
   - Update `frontend/src/pages/admin/RubricBuilder.tsx` with Model & Iteration selector, status management, dynamic weight validator, detailed criteria editors, duplicate/branch, version diff viewer.
   - Create `frontend/src/pages/admin/AgreementAnalysisDashboard.tsx` for Expert vs. LLM agreement analysis.
   - Update `frontend/src/pages/admin/ModelComparisonDashboard.tsx` with Comparison Mode toggle (Baseline vs Model-Specific) and rubric version indicators.
   - Update navigation and API client.
7. **Research Exports Update:** Update `src/services/export.service.ts` to output rubric version and comparison mode in Excel and CSV class records.
8. **Automated Verification Suite:** Write and execute `src/test-model-specific-rubric-and-refinement.ts` verifying all 13 Task 10 items.
9. **Build Verification:** Run `npm run build` in `frontend/`.
10. **Technical Report:** Generate final technical verification report.
