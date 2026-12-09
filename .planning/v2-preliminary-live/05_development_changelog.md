# DOCUMENT E: Development Changelog

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Changelog Date:** 2026-11-21  

---

## 1. Summary of Changes during Preliminary Live Testing

During Phase 4 execution of the 36 live evaluations, the following development enhancements and operational adjustments were made:

### 1. Model Configuration Typings in Execution Harness
- **File Affected:** `scripts/run-live-preliminary-v2-suite.ts`
- **Adjustment:** In the preliminary live runner, mapped database field `exactModelId` explicitly to `modelId` to satisfy the `ModelConfig` interface required by `AiEvaluatorService.evaluateAnswer`.
- **Reason:** Prevent TypeScript compilation mismatch during isolated live execution.
- **Impact:** Zero impact on production application code or official database schema.

### 2. Live Test Isolation Guarantee
- **File Affected:** `scripts/run-live-preliminary-v2-suite.ts`
- **Adjustment:** Configured the live runner to execute in-memory evaluations using `AiEvaluatorService.evaluateAnswer` with `isDemo: true`, persisting results exclusively to `.planning/v2-preliminary-live/02_live_evaluation_results.json`.
- **Reason:** Guarantee absolute isolation of synthetic test data from production database tables (`evaluations` and `expert_evaluations`).
- **Impact:** Production database remained completely untouched; zero synthetic rows were written to official research tables.

---

## 2. Pre-Freeze Legal Grading & Feedback Pipeline Refinements

Prior to freezing V2, five critical grading and feedback defects diagnosed during live synthetic testing were corrected in `src/services/ai-evaluator.service.ts`:

1. **Governing Rule Grounding Enforcement (Pass 2 Prompt & Server Ceiling):**
   - Mandated that Rule credit requires articulation of the *governing legal basis* from the provided statutory ground truth.
   - Implemented a server-side Partial Credit ceiling ($\le 0.75$ / 50% max) for Rule and Application when an answer asserts an inverted legal stance based on an inapplicable provision, preventing unearned full credit (1.50) on incorrect essays (TEST-02C, TEST-03C, TEST-04C).
2. **Pass 1 Extraction Scope & Sentence Partitioning Defense:**
   - Constrained Pass 1 extraction to capture only the direct stance in `answerEvidence`.
   - Programmatically partitioned multi-sentence `answerEvidence` strings to release subsequent sentences for Rule and Application recovery.
   - Expanded regex fallback signals and added an `EXTRACTION_FAILURE_RECOVERED` guard for substantive submissions (>50 chars, $\ge 2$ sentences), completely eliminating false zero-clamping (`EVIDENCE_ABSENT`) on partially correct answers (TEST-03B, TEST-04B).
3. **Form Scoring Calibration:**
   - Injected `paragraphCount` and `hasDistinctParagraphs` metadata into Pass 2 prompt.
   - Calibrated scoring guidance: Four distinct ARAC paragraphs earn full credit (0.75); single continuous paragraphs receive proportional partial credit (0.40–0.60).
   - Form deductions apply strictly to Form and never reduce Rule or Application marks.
4. **Stance Concordance Feedback Sanitization:**
   - Programmatically filtered contradictory praise from `strengths` when a direct stance contradiction occurs.
   - Reconciled `scoringBasis` to state neutral terms and append explicit deduction explanations.
   - Prefixed Rule and Application criterion reasoning with a notice explaining that partial credit was awarded solely for reasoning structure on an inapplicable premise.
5. **Actionable Legal Outcome Guidance:**
   - Injected the attorney-approved legal resolution (`Approved Legal Outcome: ...`) into `areasForImprovement` whenever a student's answer contradicts the approved stance.

---

## 3. Compilation, Regression Testing, and Data Preservation

- **TypeScript Compilation:** `npx tsc --noEmit` and `npm run build` executed with 0 errors.
- **Preliminary Test Suite:** `npx ts-node scripts/test-preliminary-v2-suite.ts` passed 16/16 tests ($100\%$).
- **Targeted Retest:** 15 live evaluations re-executed across all 3 models with verified score improvements.
- **Data Preservation:** Active official V1 evaluations: 315; Superseded V1: 21; Expert evaluations: 105; Official V2 evaluations: 0. Database integrity: ok.
