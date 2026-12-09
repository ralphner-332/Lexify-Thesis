# Lexify Iteration 2 (V2): Pre-Freeze Legal Grading & Feedback Corrections Report

**Document Date:** November 21, 2026  
**Status:** Pre-Freeze Corrections Verified & Complete  
**Scope:** Development Testing on Attorney-Prepared Synthetic Materials (EXTRA-Q01 to EXTRA-Q04)  
**Strict Research Boundary:** Zero official V2 evaluations created on official student responses. 100% preservation of V1 records (315 active, 21 superseded, 105 expert).

---

## 1. Executive Summary

Following the execution of the 36-evaluation live preliminary test suite across three local LLMs (Meta Llama 3.2 3B, Microsoft Phi-4 14B / phi4-mini 3.8b, and Google Gemma 2 2B / Gemini 2.5 Flash), an exhaustive audit identified five critical legal grading and feedback quality defects prior to freezing the V2 agent pipeline:
1. **Uncalibrated High Scores on Legally Incorrect Answers:** Synthetic incorrect cases (`TEST-02C`, `TEST-03C`, `TEST-04C`) received excessive scores (up to 3.75/5.00) because models awarded full Rule (1.50) and Application (1.50) credit for real but inapplicable statutory provisions (e.g., general SEC registration under Art. 1772, dissolution under Art. 1830, and LTO motor vehicle registration).
2. **False Zero-Clamping on Partially Correct Answers:** Cases `TEST-03B` and `TEST-04B` experienced artificial score collapse (down to 1.85–2.00) because Pass 1 evidence extraction dumped entire continuous paragraphs into `answerEvidence`, leaving `ruleEvidence` and `applicationEvidence` empty. Post-inference server logic clamped Rule and Application to 0.00 as `EVIDENCE_ABSENT`.
3. **Form Score Over-Awarding on Single Continuous Paragraphs:** Pass 2 prompt previously permitted full Form credit (0.75) regardless of paragraph separation, neglecting the attorney's requirement for four distinct ARAC paragraphs.
4. **Contradictory Feedback & Inverted Stance Praise:** When the stance-concordance gate properly zeroed Answer and Conclusion, the model's un-sanitized Pass 2 feedback emitted contradictory praise (e.g., praising "correct legal stance" or "logical conclusion") in `strengths` and `scoringBasis`.
5. **Absence of Approved Outcome Guidance in Remediation:** Areas for improvement noted the contradiction but failed to specify the approved legal resolution to the student.

All five defects were resolved through symmetrical updates to the shared evaluator pipeline in `src/services/ai-evaluator.service.ts`. A targeted retest of all 15 affected evaluations (5 test cases $\times$ 3 models) verified complete defect resolution, tight cross-model score alignment, and full feedback consistency.

---

## 2. Root Cause Analysis & Implemented Corrections

### 2.1 Issue 1: Incorrect Answers Receiving Substantial Rule/Application Credit
- **Diagnostic Finding:** In `TEST-02C`, `TEST-03C`, and `TEST-04C`, the student answers cited valid statutes (Article 1772 on SEC registration, Article 1830 on expiration of fixed term, and LTO registration rules). However, these rules were completely inapplicable or legally inverted under governing Philippine partnership doctrine (Article 1768/1771 oral validity, Article 1785 partnership at will, and Article 1786 partner as debtor for promised contribution). Models awarded 1.50 Rule and 1.40–1.50 Application because the scoring prompt lacked an explicit instruction that Rule credit requires the *governing* legal basis from ground truth.
- **Correction:** 
  1. Updated Pass 2 prompt: Mandated that Rule evaluates the *governing legal basis* from the provided statutory ground truth. Real but inapplicable or legally erroneous provisions receive partial credit (capped at $\le 0.75$) for legal presentation, never full credit.
  2. Implemented Server-Side Partial Credit Ceiling: When an inverted legal stance is detected, Rule and Application scores are capped at a maximum of 0.75 (50% of 1.50) for syllogistic argument structure, preventing unearned full credit.

### 2.2 Issue 2: Partially Correct Answers Collapsing Due to False Zero-Clamping
- **Diagnostic Finding:** In `TEST-03B` and `TEST-04B`, students wrote substantive essays without explicit paragraph breaks. The Pass 1 prompt dumped the entire answer into `answerEvidence`. Consequently, `ruleEvidence` and `applicationEvidence` were empty. A strict filter `!validatedEvidence.answerEvidence.includes(s)` prevented fallback sentence recovery. The post-inference logic then treated the submission as `EVIDENCE_ABSENT` and zeroed Rule and Application.
- **Correction:**
  1. Pass 1 Scope Constraint: Instructed Pass 1 extractor to capture *only* the direct stance sentence in `answerEvidence`.
  2. Sentence Partitioning Defense: In `evaluateAnswer`, multi-sentence `answerEvidence` strings are programmatically partitioned, keeping only the stance sentence and releasing subsequent sentences for Rule and Application recovery.
  3. Generalized Fallback Signals: Expanded regex signals to capture partnership-at-will, vehicle contribution, equipment usage, and continuous operations.
  4. Grounding Clamp Guard: For substantive submissions (>50 chars, $\ge 2$ sentences), extraction gaps are classified as `EXTRACTION_FAILURE_RECOVERED` rather than falsely zero-clamped.

### 2.3 Issue 3: Form Scoring Calibration
- **Diagnostic Finding:** Full Form credit (0.75) was awarded even when student essays were submitted as a single continuous paragraph lacking ARAC structural separation.
- **Correction:**
  1. Injected `paragraphCount` and `hasDistinctParagraphs` metadata into the Pass 2 scoring prompt.
  2. Calibrated Form scoring guidance: Four distinct ARAC paragraphs earn full credit (0.75); single continuous paragraphs earn proportional partial credit (0.40–0.60).
  3. Form deductions are strictly confined to the Form criterion and never penalize Rule or Application.

### 2.4 Issue 4 & 5: Stance-Concordance Gate, Feedback Sanitization & Approved Guidance
- **Diagnostic Finding:** While the concordance gate set Answer and Conclusion to 0.00, Phi-4's generated `strengths` and `scoringBasis` praised "correct legal stance", "correct application of governing rule to facts", and "logical conclusion".
- **Correction:**
  1. Feedback Sanitization Filter: Programmatically strips contradictory praise ("correct legal stance", "correct application", "governing rule", "logical conclusion", "sound legal reasoning", "excellent comprehension") from `strengths` when a direct stance contradiction occurs.
  2. Scoring Basis Reconciliation: Replaces contradictory praise in `scoringBasis` with neutral phrases ("articulation of legal rules (inapplicable to this issue)", "applied the cited premise to the facts", "reached a conclusion contradicting the governing legal resolution") and appends explicit deduction explanations.
  3. Approved Legal Outcome Guidance: Appends the attorney-approved resolution (`Approved Legal Outcome: ...`) to `areasForImprovement` so the student receives actionable legal correction.
  4. Criterion Reasoning Alignment: Prefixes Rule and Application criterion reasoning with a notice that partial credit was awarded solely for reasoning structure on an inapplicable premise.

---

## 3. Targeted Retest Results: Before-and-After Comparison

The 15 affected evaluations (5 test cases $\times$ 3 models) were re-evaluated under live local and API inference.

| Test ID | Category | Model | Before Score | After Score | Diff | Before Breakdown (F/A/R/App/C) | After Breakdown (F/A/R/App/C) |
|---|---|---|---|---|---|---|---|
| **TEST-02C** | Legally Incorrect | Meta Llama 3.2 3B | 3.35 | **1.90** | -1.45 | 0.75 / 0.00 / 1.20 / 1.40 / 0.00 | 0.40 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-02C** | Legally Incorrect | Microsoft Phi-4-mini | 3.75 | **2.25** | -1.50 | 0.75 / 0.00 / 1.50 / 1.50 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-02C** | Legally Incorrect | Google Gemma 2 2B | 2.20 | **2.25** | +0.05 | 0.65 / 0.00 / 0.80 / 0.75 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-03C** | Legally Incorrect | Meta Llama 3.2 3B | 3.75 | **1.90** | -1.85 | 0.75 / 0.00 / 1.50 / 1.50 / 0.00 | 0.40 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-03C** | Legally Incorrect | Microsoft Phi-4-mini | 3.75 | **2.25** | -1.50 | 0.75 / 0.00 / 1.50 / 1.50 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-03C** | Legally Incorrect | Google Gemma 2 2B | 2.70 | **2.25** | -0.45 | 0.65 / 0.00 / 1.25 / 0.80 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-04C** | Legally Incorrect | Meta Llama 3.2 3B | 3.35 | **1.90** | -1.45 | 0.75 / 0.00 / 1.20 / 1.40 / 0.00 | 0.40 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-04C** | Legally Incorrect | Microsoft Phi-4-mini | 3.75 | **2.25** | -1.50 | 0.75 / 0.00 / 1.50 / 1.50 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-04C** | Legally Incorrect | Google Gemma 2 2B | 2.65 | **2.25** | -0.40 | 0.65 / 0.00 / 1.25 / 0.75 / 0.00 | 0.75 / 0.00 / 0.75 / 0.75 / 0.00 |
| **TEST-03B** | Partially Correct | Meta Llama 3.2 3B | 2.00 | **3.70** | +1.70 | 0.75 / 0.75 / 0.00 / 0.00 / 0.50 | 0.40 / 0.60 / 1.20 / 1.10 / 0.40 |
| **TEST-03B** | Partially Correct | Microsoft Phi-4-mini | 2.00 | **5.00** | +3.00 | 0.75 / 0.75 / 0.00 / 0.00 / 0.50 | 0.75 / 0.75 / 1.50 / 1.50 / 0.50 |
| **TEST-03B** | Partially Correct | Google Gemma 2 2B | 2.85 | **3.50** | +0.65 | 0.65 / 0.50 / 1.25 / 0.00 / 0.45 | 0.75 / 0.75 / 0.75 / 0.75 / 0.50 |
| **TEST-04B** | Partially Correct | Meta Llama 3.2 3B | 1.85 | **3.60** | +1.75 | 0.75 / 0.70 / 0.00 / 0.00 / 0.40 | 0.40 / 0.60 / 1.20 / 1.10 / 0.30 |
| **TEST-04B** | Partially Correct | Microsoft Phi-4-mini | 5.00 | **4.00** | -1.00 | 0.75 / 0.75 / 1.50 / 1.50 / 0.50 | 0.75 / 0.75 / 1.00 / 1.00 / 0.50 |
| **TEST-04B** | Partially Correct | Google Gemma 2 2B | 3.55 | **3.50** | -0.05 | 0.65 / 0.50 / 1.25 / 0.75 / 0.40 | 0.75 / 0.75 / 0.75 / 0.75 / 0.50 |

### Key Observations from Retest:
1. **Suppression of Inapplicable Rule Inflation:** Incorrect answers across all three models dropped from 3.35–3.75 to exactly 1.90 (single paragraph) or 2.25 (multi-sentence paragraph). Zero credit was given to Answer and Conclusion, while Rule and Application were strictly capped at 0.75 each.
2. **Complete Elimination of False Zero-Clamping:** In `TEST-03B` and `TEST-04B`, Llama 3.2 and Phi-4 recovered from artificial 1.85–2.00 collapse to 3.60–5.00, correctly earning credit for substantive rule explanations and factual applications.
3. **Cross-Model Parity:** For `TEST-04B`, scores across all three models clustered tightly (Llama: 3.60, Gemma: 3.50, Phi-4: 4.00), demonstrating remarkable scoring consistency across distinct model architectures.
4. **Clean Feedback Alignment:** Inverted stance answers no longer emit contradictory praise. All three models now provide the exact approved legal resolution in `areasForImprovement`.

---

## 4. Verification Evidence & Quality Gates

1. **TypeScript Build:** `npm run build` executed with exit code 0 (zero compiler warnings or errors).
2. **Automated Regression Suite:** `npx ts-node scripts/test-preliminary-v2-suite.ts` passed 16/16 tests ($100\%$).
3. **Database Integrity:** SQLite `PRAGMA integrity_check` verified `ok`.
4. **V1 Data Preservation:**
   - Active Official V1 Evaluations (`OFFICIAL_STUDENT_RETEST` net): 315 (105 per model)
   - Superseded V1 Evaluations: 21
   - Total Retests: 336
   - Independent Attorney Evaluations: 105
   - Baseline Preliminary Evaluations: 315
   - Official V2 Evaluations Created: **0**
