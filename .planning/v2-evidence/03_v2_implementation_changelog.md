# Iteration 2 (V2) Shared Refinement Implementation Changelog

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree:** Bachelor of Science in Computer Science (BSCS)  
**Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Domain:** Commercial Law I — Philippine Partnership Law (Republic Act No. 386)  
**Date:** 2026-11-21  
**Refinement Scope:** Symmetrical shared implementation across all three local models:
- Model A: Llama 3.2 3B Instruct
- Model B: Phi-4-mini 3.8B
- Model C: Gemma 2 2B Instruct

---

## 1. Executive Summary of Changes

The Iteration 1 (V1) error analysis revealed systematic failure modes in evidence extraction, negation handling, rigid score caps, and feedback repetition. To address these issues without introducing model-specific branching or violating the double-blind research protocol, six shared refinements (REF-01 through REF-06) were designed, implemented, and verified in the active codebase.

All changes maintain complete symmetry across the three models. Attorney benchmark scores remain 100% decoupled from AI evaluation prompts and runtime execution.

---

## 2. Refinement Specifications and Changes

### REF-01: Negation-Aware Contradiction Engine
- **Target File:** `src/services/text-analysis.service.ts`
- **Problem in V1:**
  V1 used naive substring matching for contradiction detection. When students correctly refuted erroneous legal propositions (e.g., Question 04: *"Kiefer never became a partner by virtue of the transfer"* or Question 09: *"the partnership had no separate existence is an erroneous defense"*), the system erroneously flagged the student response as asserting the contradiction and imposed severe score penalties.
- **V2 Implementation:**
  1. Implemented clause-level syntactic negation and refutation analysis (`isPropositionRefutedOrNegated`).
  2. Implemented affirmative contradiction detection (`hasAffirmativeContradiction`) that splits student answers into sentences and clauses.
  3. Detects refutational verb frames (e.g., `deny`, `refute`, `reject`, `unmeritorious`, `incorrect`, `untenable`, `baseless`, `erroneous`).
  4. Distinguishes between affirmative assertion of an error versus correct doctrinal refutation.
- **Verification:**
  - Test 1 (Q04 Delectus Personae refutation): 0 contradictions flagged (PASSED).
  - Test 2 (Affirmative assertion of error): Accurately flagged against Article 1804 & 1813 (PASSED).
  - Test 3 (Double negation / complex syntax): 0 contradictions flagged (PASSED).

---

### REF-02: Verified Evidence Extraction & Recovery Pipeline
- **Target File:** `src/services/ai-evaluator.service.ts`
- **Problem in V1:**
  Pass 1 extraction occasionally omitted embedded or multi-sentence rules in complex student paragraphs. When Pass 1 missed a rule quote, Pass 2 was forced into `[NO VALID EVIDENCE]`, triggering an automatic clamp to 0.00 points even when the student's text clearly contained the statutory rule.
- **V2 Implementation:**
  1. Updated `buildPass1ExtractionPrompt` to explicitly instruct the extraction model to capture compound sentences, embedded legal rules, and multi-sentence doctrinal explanations.
  2. Implemented a 4-tier evidence categorization system in `evaluateSubmission`:
     - `VERIFIED_EVIDENCE`: Pass 1 extracted exact verbatim quote from student answer.
     - `EXTRACTION_FAILURE_RECOVERED`: Bidirectional Pass 2 quote rescue and deterministic sentence scan matched student text.
     - `EVIDENCE_ABSENT`: Genuinely missing from student answer; clamped to 0.00 points.
     - `UNRESOLVED_UNCERTAINTY`: Flagged for review without arbitrary zeroing.
  3. Clamping to 0.00 points is now strictly restricted to verified `EVIDENCE_ABSENT` cases.
- **Verification:**
  - Test 4 (Multi-sentence rule extraction directives): Verified present (PASSED).
  - Test 6 (Missing evidence grounding isolation): Non-substantive text accurately isolated (PASSED).

---

### REF-03: Flexible Criterion-Based Scoring (Removal of Rigid Caps)
- **Target File:** `src/services/ai-evaluator.service.ts`
- **Problem in V1:**
  V1 enforced artificial, hardcoded caps in the deterministic scoring logic:
  - If a rule contradiction was flagged, Rule was capped at 0.25 and Application at 0.50.
  - Arbitrary percentage deductions were applied regardless of the severity of the legal error.
  - An error in Application frequently caused an automatic downward cascade into Rule.
- **V2 Implementation:**
  1. Completely removed hardcoded caps (`ruleCap = 0.25`, `appCap = 0.50`) and automatic percentage cuts from `evaluateSubmission`.
  2. Replaced rigid caps with flexible proportional scoring guidance: LLMs evaluate each criterion within its valid continuous decimal range ($0.00 \le \text{Score} \le \text{Max}$).
  3. Implemented Principle 7 (Independent ARAC Evaluation): An error in application must not automatically invalidate an accurately stated legal rule, and vice versa.
- **Verification:**
  - Test 7 (Independent ARAC evaluation directive): Verified present in prompt (PASSED).
  - Test 8 (Cap removal & proportional guidance): Verified no rigid caps, proportional guidance enforced (PASSED).

---

### REF-04: Shared Scoring Instructions & Continuous Decimal Evaluation
- **Target File:** `src/services/ai-evaluator.service.ts`
- **Problem in V1:**
  Scoring prompts provided discrete numerical examples (e.g., 0.40, 0.60, 1.20, 1.16). Smaller LLMs (especially Gemma 2 2B and Llama 3.2 3B) anchored heavily onto these exact fractional values, producing unnatural score clustering and reducing correlation with expert grades.
- **V2 Implementation:**
  1. Symmetrically updated `buildPass2ScoringPrompt` across all three models.
  2. Removed discrete fractional anchor examples (0.40, 0.60, 1.20, 1.16).
  3. Instructed models to assign continuous decimal scores reflecting substantive legal merit within the allowable maximum points for each criterion, maintaining exact two-decimal precision.
  4. Enforced strict prompt parity across all three model evaluation pipelines.
- **Verification:**
  - Test 5 (Shared prompt symmetrical parity): Byte-for-byte identical payloads across models (PASSED).
  - Test 12 (Removal of discrete anchors): All discrete anchors eliminated; continuous decimal evaluation confirmed (PASSED).

---

### REF-05: Score-Feedback Consistency & Deduction Explanations
- **Target File:** `src/services/ai-evaluator.service.ts`
- **Problem in V1:**
  V1 feedback generators frequently output boilerplate text like *"The student provides a good analysis"* even when 0.00 or near-zero points were awarded, or conversely complained about missing elements when full credit was awarded.
- **V2 Implementation:**
  1. Updated `buildDeduction` and `buildReasoning` helper functions to dynamically synchronize qualitative explanations with actual awarded scores.
  2. Mandated specific factual/legal explanations in Pass 2 prompts whenever points are deducted below the criterion maximum.
  3. Standardized full-credit notation: when maximum points are awarded, deductions are explicitly recorded as `"None"`.
- **Verification:**
  - Test 11 (Score-feedback consistency & deduction explanations): Mandatory deduction explanation directive verified (PASSED).

---

### REF-06: Legal Attribution & Alternative Reasoning Recognition
- **Target File:** `src/services/ai-evaluator.service.ts`
- **Problem in V1:**
  V1 models frequently penalized students who correctly stated the statutory doctrine and requisites but omitted the formal Civil Code article citation number (e.g., stating the rule on assignment without citing "Article 1813"). Additionally, valid alternative legal arguments were penalized.
- **V2 Implementation:**
  1. Explicitly instructed Pass 2 prompt: substantial to full credit MUST be awarded when a student accurately states the governing legal doctrine, legal requisites, and legal consequences, even if the exact "Article XXXX" citation number is omitted.
  2. Explicitly instructed models to recognize legally defensible alternative reasoning and arguments when supported by sound Philippine statutory doctrine.
- **Verification:**
  - Test 9 (Legal attribution without article numbers): Substantial credit directive verified (PASSED).
  - Test 10 (Defensible alternative reasoning): Recognition directive verified (PASSED).

---

## 3. Database Invariance Verification

- Total net active official V1 evaluations: **315** (105 per model) — **UNTOUCHED**.
- Total superseded historical records: **21** — **UNTOUCHED**.
- Total independent attorney evaluations: **105** — **UNTOUCHED**.
- Total official V2 evaluations executed: **0** (Zero contamination).
- Database integrity: `PRAGMA integrity_check` = `ok`.
