---
task: attorney-arac-decimal-scoring
type: quick
created: 2026-11-14
status: completed
---

# Plan: Implement Attorney's ARAC Decimal Scoring System (5.00 Max, 2-Decimal Precision)

## Objective
Update Lexify's AI evaluation, rubric management, and scoring engine to support the Attorney's exact ARAC decimal point allocation (Form 0.75 / Answer 0.75 / Rule 1.50 / Application 1.50 / Conclusion 0.50 = 5.00 max) while strictly preserving all historical research records (Annie Castro's 45 evaluations, Test 0 calibration, and historical baseline snapshots).

## Ground Truth Point Allocation
| Criterion | Weight | Maximum Score |
|---|---|---|
| Form | 15% | 0.75 |
| Answer | 15% | 0.75 |
| Rule | 30% | 1.50 |
| Application | 30% | 1.50 |
| Conclusion | 10% | 0.50 |
| **TOTAL** | **100%** | **5.00** |

- Formula: Final Score = Form + Answer + Rule + Application + Conclusion (e.g. 0.64 + 0.75 + 1.36 + 1.38 + 0.46 = 4.59/5.00)
- Weighted Percentage = (Final Score / 5.00) * 100 = 91.80%
- No integer rounding for decimal scoring (4.59 stays 4.59, never rounded to 5)
- Overall score across 15 questions = sum of 15 final scores out of 75.00

## Architecture & Preservation Strategy
1. **Backward Compatibility & Immutability:**
   - Differentiate evaluation mode using `maxScore <= 5.01` or criterion max points.
   - Historical records (`maxScore: 100.0`, 15/15/30/30/10) retain their original scoring method, custom rounding rule (<= .50 down, > .50 up), and integer scores without alteration.
   - New decimal records (`maxScore: 5.00`, 0.75/0.75/1.50/1.50/0.50) calculate exact decimal sum out of 5.00 and weighted percentage.
2. **Versioned Rubric:**
   - Add new versioned shared rubric configuration: "Attorney Decimal Scoring V1.1" with the exact 5.00 allocation.
   - Keep locked baseline intact.

## Affected Components
1. `src/utils/scoring.ts` & `frontend/src/utils/scoring.ts`:
   - Implement `isDecimalScoring`, decimal-safe scoring calculations, criterion max point extractors, and overall 75.00 sum calculations.
2. `src/dto/evaluation.dto.ts`:
   - Support both decimal (max 5.00) and historical (max 100) scoring transparently in `toStudentDTO` and `toAdminDTO`.
3. `src/services/ai-evaluator.service.ts`:
   - Update `buildPass2ScoringPrompt` to support decimal scoring instructions and ranges (0.75, 0.75, 1.50, 1.50, 0.50).
   - Update post-inference parsing, clamping, contradiction penalties, and scoring formula when evaluating with decimal rubrics.
   - Relax `roundedScore` schema in `EvaluationOutputSchema` to accept decimals.
4. `src/services/rubric.service.ts`:
   - Support `maxPoints` in `saveShared` and seeding the "Attorney Decimal Scoring V1.1" rubric.
5. `src/services/export.service.ts`:
   - Update Excel, CSV, and summary exports to detect decimal scoring vs historical scoring and output exact columns.
6. `frontend/src/pages/admin/ModelComparisonDashboard.tsx`:
   - Update column headers and row cells: Form (/0.75), Answer (/0.75), Rule (/1.50), Application (/1.50), Conclusion (/0.50), Weighted Total (%), Final Score (/5.00).
   - Display overall score out of 75.00 for decimal evaluations.
7. `frontend/src/pages/admin/MultiModelSubmissionsExplorer.tsx`, `SubmissionsExplorer.tsx`, `FeedbackViewer.tsx`:
   - Dynamic criterion denominators (/0.75, /1.50, /0.50 vs /15, /30, /10).
8. Automated Verification Suite (`src/test-attorney-decimal-scoring.ts`):
   - Verify all 13 required test conditions.

