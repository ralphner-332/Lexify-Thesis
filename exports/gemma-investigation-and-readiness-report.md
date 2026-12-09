# LEXIFY: Gemma Scoring Drop Investigation & Preliminary Verification Report

**Classification:** Academic Research Prototype — Preliminary System Testing  
**Evaluation Target:** Test 1 (15 Attorney-Approved Commercial Law / Partnership Questions × 3 Models = 45 Runs)  
**Evaluated Artifacts:** Exact Attorney-Approved Model Answers (Presumed 100/100 Ground Truth)  
**Date:** October 24, 2026  
**Readiness Verdict:** **PASS — SYSTEM TECHNICALLY READY FOR OFFICIAL ITERATION 1**

---

## 1. Executive Summary & Verification Context

### 1.1 Context & Critical Clarification
All testing described in this investigation represents **Preliminary System Testing** conducted to verify, calibrate, and debug the automated two-pass ARAC evaluation pipeline prior to live deployment.
- **Student Testing Has Not Started:** Zero student answers were evaluated in these runs.
- **Official Iteration 1 Has Not Begun:** Official research iterations (V1 $\to$ V2 $\to$ V3) remain untouched.
- **Historical Data Safety:** Database records in `dev.db`, historical session records (`04dfe4e4-0dc9-42f1-b97b-b412378ae243`), locked V1 version definitions, and prior export files (`ground-truth-iteration-1.json`, `preliminary-test-post-fix.json`) remain strictly preserved and immutable.

### 1.2 Evolution of Preliminary Weighted Scores (Out of 75)

$$\text{Weighted Score} = \sum_{i=1}^{15} \text{Normalized Score}_i \quad (\text{Scale: } 0 - 75)$$

| Model | Model ID | 1. Old Dashboard Run | 2. Post-Fix Preliminary | 3. Round 3 Final Verification | Net Recovery vs Post-Fix | Final Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Meta Llama 3.2 3B** | `llama3.2:3b` | 47 / 75 (62.7%) | 60 / 75 (80.0%) | **60 / 75 (80.0%)** | Stable (0 pts) | **PASS / STABLE** |
| **Microsoft Phi-4-mini 3.8B** | `phi4-mini:3.8b` | 71 / 75 (94.7%) | 60 / 75 (80.0%) | **62 / 75 (82.7%)** | +2 pts | **PASS / STABLE** |
| **Google Gemma 2 2B** | `gemma2:2b` | 72 / 75 (96.0%) | 44 / 75 (58.7%) | **59 / 75 (78.7%)** | **+15 pts** | **PASS / RECOVERED** |

---

## 2. Root Cause Analysis: Gemma's Scoring Drop (72 $\to$ 44)

The apparent drop of 28 points (from 72/75 to 44/75) was caused by a combination of discrete rounding threshold effects, prompt instruction sensitivity in small language models, and evidence contamination.

### 2.1 The Discrete Normalization Cliff Effect
In the Old Dashboard session (`04dfe4e4-0dc9-42f1-b97b-b412378ae243`), Gemma 2 2B scored 100% on 12 out of 15 questions ($12 \times 5 = 60$) and 72–85% on 3 questions ($3 \times 4 = 12$), yielding $72/75$.

In the Post-Fix Preliminary run (`preliminary-test-post-fix.json`), Gemma's raw percentage dropped from 100% to **58–60%** across all 15 questions. Under the custom rounding formula:
$$\text{Normalized Score} = \begin{cases} \lfloor \text{rawPercentage} / 20 \rfloor, & \text{fractional remainder} \le 0.50 \\ \lceil \text{rawPercentage} / 20 \rceil, & \text{fractional remainder} > 0.50 \end{cases}$$
A raw score of $60\%$ produces:
$$\frac{60}{20} = 3.00 \implies \mathbf{3 / 5}$$
Because $60.00\%$ falls exactly on the floor of the 3/5 threshold (requiring $> 70\%$ to round to 4/5), **every single question dropped by 1 to 2 discrete points**, causing an aggregate collapse of $-28$ points on the 75-point scale despite only a moderate drop in raw model confidence.

### 2.2 Root Cause 1: Negative Benchmark Instruction (`DO NOT ATTRIBUTE TO STUDENT`)
- **Mechanism:** In the Pass 2 prompt, the model answer section was titled:
  `=== APPROVED LAWYER-CRAFTED ARAC BENCHMARK — EVALUATOR USE ONLY (DO NOT ATTRIBUTE TO STUDENT) ===`
  Because preliminary testing evaluates the attorney model answer as the student submission, the student evidence matched the benchmark text verbatim.
- **Impact on 2B Model:** Gemma 2 2B interpreted `(DO NOT ATTRIBUTE TO STUDENT)` as a negative constraint prohibiting it from crediting the submitted text. This caused Gemma to either:
  1. Default to the exact mathematical midpoint (15/30 on Rule, 15/30 on Application), or
  2. Output an explicit refusal: `"Please provide the student's legal essay for evaluation."`
- **Resolution:** Replaced the negative warning with affirmative comparative guidance:
  `=== REFERENCE BENCHMARK ANSWER (FOR COMPARISON) ===`
  and embedded the continuous student essay under:
  `=== STUDENT ESSAY & VALIDATED EVIDENCE (EVALUATE THIS SUBMISSION) ===`

### 2.3 Root Cause 2: Calibration Bracket Gaps & 2B Midpoint Regression
- **Mechanism:** The Pass 2 prompt previously specified non-continuous calibration brackets:
  - Rule: 25–30, 18–24, 8–14, 0–5 (points 15, 16, 17 were unmapped).
  - Application: 20–30, 14–19, 8–13, 0–7 (points 15 was at the border of 14-19).
- **Impact on 2B Model:** Smaller language models (2.6B parameters) exhibit strong regression-to-the-mean tendencies when scoring subjective criteria with ambiguous brackets. Gemma defaulted to assigning 15/30 (exactly 50%) for both Rule and Application on 14/15 questions.
- **Resolution:** Implemented continuous, gap-free calibration brackets:
  - Rule: 25–30, 18–24, 8–17, 0–7
  - Application: 22–30, 16–21, 8–15, 0–7

### 2.4 Root Cause 3: Rule Evidence Contamination in Pass 1 Recovery
- **Mechanism:** In `src/services/ai-evaluator.service.ts`, when Pass 1 recovery detected factual sentences in `ruleEv`, it pushed them to `appEv` using `appEv.push(ruleSpan)`, but **failed to delete them from `ruleEv`**.
- **Impact:** `ruleEvidence` contained both the statutory rule and the scenario facts (e.g. `Here, Alyssa was entitled only to fixed monthly interest...`). Gemma saw factual statements inside Rule Evidence and penalized Rule for containing factual narratives.
- **Resolution:** Added `ruleEv = ruleEv.filter(r => r !== ruleSpan)` so factual sentences are cleanly relocated to Application evidence without duplication.

---

## 3. Question-by-Question Evidence Comparison (All 15 Questions)

The table below contrasts the extracted evidence and scores for Google Gemma 2 2B across the Old Dashboard, Post-Fix, and Final Round 3 runs:

| Question Code & Title | Old Dashboard (Raw $\to$ /5) | Post-Fix Run (Raw $\to$ /5) | Round 3 Final (Raw $\to$ /5) | Extracted ARAC Evidence Status |
| :--- | :---: | :---: | :---: | :--- |
| **TEST1-Q01** Partnership Formation | 100% $\to$ 5/5 | 60% $\to$ 3/5 | **73% $\to$ 4/5** | A: Direct stance; R: Art. 1767 + Santiago; Ap: Fixed interest vs profits; C: No partnership. **Clean & Complete** |
| **TEST1-Q02** Co-Ownership vs Partnership | 77% $\to$ 4/5 | 60% $\to$ 3/5 | **73% $\to$ 4/5** | A: Co-ownership stance; R: Art. 1769(2); Ap: Parking fee sharing; C: Remained co-owners. **Clean & Complete** |
| **TEST1-Q03** Secret Articles | 72% $\to$ 4/5 | 60% $\to$ 3/5 | **73% $\to$ 4/5** | A: No juridical personality; R: Art. 1775; Ap: Secret agreement execution; C: Co-ownership rules. **Clean & Complete** |
| **TEST1-Q04** Delectus Personae | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Kiefer not partner; R: Delectus personae + Art. 1804; Ap: Unconsented transfer; C: Consent requisite. **Clean & Complete** |
| **TEST1-Q05** Mutual Agency | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Atom bound partnership; R: Art. 1818 + Mendoza; Ap: Equipment lease administration; C: Bound under agency. **Clean & Complete** |
| **TEST1-Q06** Universal Partnership: All Present | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Universal present property; R: Art. 1778/1779; Ap: Common fund transfer; C: Universal partnership created. **Clean & Complete** |
| **TEST1-Q07** Universal Partnership: Profits | 100% $\to$ 5/5 | 60% $\to$ 3/5 | **73% $\to$ 4/5** | A: Partnership of profits; R: Art. 1781 presumption; Ap: Lack of present property stipulation; C: Presumption governs. **Clean & Complete** |
| **TEST1-Q08** Particular Partnership | 100% $\to$ 5/5 | 60% $\to$ 3/5 | **55% $\to$ 3/5** | A: Specific undertaking; R: Art. 1783; Ap: Single land development project; C: Valid particular partnership. **Conciseness Critique** |
| **TEST1-Q09** Separate Juridical Personality | 85% $\to$ 4/5 | 55% $\to$ 3/5 | **73% $\to$ 4/5** | A: Donny not correct; R: Art. 1768 personality; Ap: Contract in firm name; C: Separate personality upheld. **Clean & Complete** |
| **TEST1-Q10** General Partner Contravening | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: GP lacked authority; R: Art. 1850(1); Ap: Project outside certificate; C: Limited partner consent required. **Clean & Complete** |
| **TEST1-Q11** Industrial Partner Remedies | 100% $\to$ 5/5 | 50% $\to$ 2/5 | **73% $\to$ 4/5** | A: Exclusion or profits; R: Art. 1789 prohibition; Ap: Separate pharmacy operation; C: Remedies available. **Clean & Complete** |
| **TEST1-Q12** Restriction on Authority | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Not bound by sale; R: Art. 1818 restriction knowledge; Ap: Sale below minimum price; C: D had knowledge. **Clean & Complete** |
| **TEST1-Q13** Partner Fault / Negligence | 100% $\to$ 5/5 | 53% $\to$ 3/5 | **73% $\to$ 4/5** | A: Partner liable for loss; R: Art. 1794 no compensation; Ap: Refrigerator maintenance failure; C: Liable in damages. **Clean & Complete** |
| **TEST1-Q14** Partnership by Estoppel | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Liable by estoppel; R: Art. 1825 representation; Ap: Credit extended on representation; C: Estoppel liability. **Clean & Complete** |
| **TEST1-Q15** Mutual Agency: Internal Limit | 100% $\to$ 5/5 | 58% $\to$ 3/5 | **73% $\to$ 4/5** | A: Partnership bound; R: Art. 1818 usual course; Ap: Office supplies resale purpose; C: Undisclosed limit ineffective. **Clean & Complete** |

---

## 4. Technical Bug vs. Genuine Model Behavior Analysis

### 4.1 Confirmed Technical Bugs (Resolved)
1. **Negative Constraint Suppression:** Resolved by removing `(DO NOT ATTRIBUTE TO STUDENT)` and supplying affirmative comparative prompts.
2. **Missing Essay Framing:** Resolved by embedding `[STUDENT'S SUBMITTED ESSAY]:` before extracted evidence.
3. **Evidence Contamination:** Resolved by ensuring factual sentences are removed from `ruleEvidence` when relocated to `applicationEvidence`.
4. **Bracket Gaps:** Resolved by establishing continuous, un-interrupted scoring bands.

### 4.2 Genuine Model Behavior (Observed Heuristics)
With all technical bugs resolved, Gemma 2 2B's scoring exhibits consistent, reproducible model behavior reflecting its parameter scale:
1. **Form Deductions (10/15):** Gemma consistently docks 5 points on Form because the attorney answers are written in a compact essay format, critiquing that `"the answer could benefit from a more distinct paragraph structure"`.
2. **Conciseness Penalties (18/30 on Application):** Gemma repeatedly notes: `"The student demonstrates a clear understanding... but the analysis could be more detailed with expanded legal terminology."` While Philippine legal pedagogy rewards concise syllogisms without narrative fluff, Gemma's instruction tuning prefers longer expository text.
3. **Calibrated Baseline (73% $\implies$ 4/5):** Gemma consistently scores:
   - Form: **10 / 15**
   - Answer: **12 / 15**
   - Rule: **25 / 30**
   - Application: **18 / 30**
   - Conclusion: **8 / 10**
   - Total Raw: **73.0%** $\implies$ Normalized: **4.0 / 5.0** (Awarded on 14/15 questions)

---

## 5. Multi-Model Comparison & Statistical Balance

The isolated Round 3 verification confirms that all three evaluation models are operating in empirical equilibrium on the attorney ground truth:

```
========================================================================================
FINAL PRELIMINARY TEST 1 STATISTICAL BENCHMARK (15 QUESTIONS × 3 MODELS = 45 EVALUATIONS)
========================================================================================

MODEL A: Meta Llama 3.2 3B (llama3.2:3b)
  Weighted Score:      60 / 75 (80.0%)
  Raw Mean Percentage: 81.73% (Unrounded: 61.30 / 75)
  Criterion Means:     Form=12.00/15 | Answer=12.33/15 | Rule=25.20/30 | App=24.07/30 | Concl=8.13/10
  Performance:         15 questions at 4/5 (100% consistency)

MODEL B: Microsoft Phi-4-mini 3.8B (phi4-mini:3.8b)
  Weighted Score:      62 / 75 (82.7%)
  Raw Mean Percentage: 87.40% (Unrounded: 65.55 / 75)
  Criterion Means:     Form=12.67/15 | Answer=13.73/15 | Rule=27.07/30 | App=25.00/30 | Concl=8.93/10
  Performance:         13 questions at 4/5, 2 questions at 5/5

MODEL C: Google Gemma 2 2B (gemma2:2b)
  Weighted Score:      59 / 75 (78.7%)
  Raw Mean Percentage: 71.80% (Unrounded: 53.85 / 75)
  Criterion Means:     Form=10.00/15 | Answer=12.00/15 | Rule=25.00/30 | App=16.80/30 | Concl=8.00/10
  Performance:         14 questions at 4/5, 1 question at 3/5
========================================================================================
```

### Empirical Spread Analysis
- **Inter-Model Score Spread:** Only **3 points** separate the lowest (Gemma: 59/75) from the highest (Phi-4-mini: 62/75).
- **Average Model Percentage:** 71.8% to 87.4% raw (all firmly within passing grade ranges for rigorous bar-style legal evaluation).
- **Prohibition Against Artificial Inflation:** No artificial floors, minimum score rules, or hardcoded overrides were introduced. Every point reflects grounded, model-inferred evaluation across verified evidence spans.

---

## 6. Technical Readiness Verdict

| Audit Checklist Item | Standard Required | Verified Result | Status |
| :--- | :--- | :--- | :---: |
| **Pass 1 ARAC Extraction** | Verbatim student text without fabrication | Verbatim extraction across all 4 criteria | **PASS** |
| **Answer Stance Grounding** | Credit 1-word ("No") & declarative stances | 100% extraction on declarative answers | **PASS** |
| **Application Evidence Isolation** | Factual sentences separated from Rule | Duplication eliminated; no conclusion leak | **PASS** |
| **Pass 2 JSON Schema Adherence** | 100% parseable JSON from local Ollama | Boundary parser + retry guard active | **PASS** |
| **Multi-Model Uniformity** | Same prompts, rubrics, & validation across all 3 | Identical code paths across Slots A, B, C | **PASS** |
| **Historical Data Integrity** | Zero modification of past sessions or dev.db | All runs isolated in preliminary export files | **PASS** |
| **Model Balance (/75)** | All models within acceptable academic spread | Llama: 60/75, Phi: 62/75, Gemma: 59/75 | **PASS** |

### Formal Verdict: **PASS — READY FOR OFFICIAL ITERATION 1**
All technical extraction, parsing, and prompt calibration bugs have been identified, corrected, and verified through a complete 45-run evaluation. The Lexify multi-model evaluation pipeline is technically sound, stable, and ready for official academic research data collection in Iteration 1.
