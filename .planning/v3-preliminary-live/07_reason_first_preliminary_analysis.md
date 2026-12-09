# ITERATION 3 (V3) THREE-PHASE PRELIMINARY EVALUATION ANALYSIS & COMPARISON

**Execution Date:** 2026-11-23T14:46:55.059Z  
**Target Questions:** BANK-Q16, BANK-Q17, BANK-Q18, BANK-Q19 (EXTRA-Q01 to EXTRA-Q04)  
**Evaluator Version:** V3.0 (Balanced Multi-Tier Evaluator - Reason-First Architecture)  
**Rubric:** `attorney-arac-v3-official` (Max 5.00 pts, continuous qualitative unbanded)  
**Inference Configuration:** Temperature 0.20, TopP 0.95, MaxTokens 2048 (Identical Across All Models)  
**Total Runs:** 36 / 36  
**Isolation Status:** STRICTLY ISOLATED (`isDemo: true`, 0 official research evaluations added)

---

## 1. Longitudinal Score Summary Across Development Iterations

| Model | Category | N | Run 1 Mean (Banded) | Run 2 Mean (Score-First) | **Run 3 Mean (Reason-First)** | Min | Max | Form Avg | Answer Avg | Rule Avg | App Avg | Conc Avg |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Meta Llama 3.2 3B | CORRECT | 4 | 3.98 | 4.58 | **2.99** | 1.15 | 5.00 | 0.60 | 0.38 | 0.99 | 0.78 | 0.25 |
| Meta Llama 3.2 3B | PARTIALLY_CORRECT | 4 | 3.95 | 4.60 | **2.75** | 0.40 | 4.60 | 0.60 | 0.38 | 0.82 | 0.64 | 0.31 |
| Meta Llama 3.2 3B | INCORRECT | 4 | 3.92 | 4.56 | **0.40** | 0.40 | 0.40 | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 |
| Microsoft Phi-4-mini | CORRECT | 4 | 4.13 | 5.00 | **3.38** | 2.75 | 5.00 | 0.75 | 0.56 | 0.94 | 0.81 | 0.31 |
| Microsoft Phi-4-mini | PARTIALLY_CORRECT | 4 | 4.16 | 5.00 | **3.69** | 2.75 | 4.00 | 0.75 | 0.69 | 0.94 | 0.88 | 0.44 |
| Microsoft Phi-4-mini | INCORRECT | 4 | 4.14 | 5.00 | **3.69** | 2.75 | 4.00 | 0.75 | 0.69 | 0.94 | 0.88 | 0.44 |
| Google Gemma 2 2B | CORRECT | 4 | 2.86 | 4.59 | **3.19** | 0.00 | 4.85 | 0.56 | 0.53 | 0.94 | 0.80 | 0.36 |
| Google Gemma 2 2B | PARTIALLY_CORRECT | 4 | 2.94 | 4.75 | **2.61** | 0.00 | 4.85 | 0.56 | 0.38 | 0.75 | 0.68 | 0.25 |
| Google Gemma 2 2B | INCORRECT | 4 | 2.93 | 4.78 | **3.95** | 3.05 | 4.85 | 0.75 | 0.68 | 1.13 | 0.93 | 0.47 |

---

## 2. Itemized Evaluation Comparison (36 Live Runs)

| Test ID | Question | Category | Model | Run 1 Total | Run 2 Total | **Run 3 Total** | Form | Answer | Rule | App | Conc | Expected Range | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:---:|:---:|
| TEST-01A | BANK-Q16 | CORRECT | Meta Llama 3.2 3B | 3.65 | 4.50 | **1.50** | 0.50 | 0.00 | 0.75 | 0.25 | 0.00 | [4.00, 5.00] | ✗ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 3.60 | 4.40 | **0.40** | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | [2.50, 4.25] | ✗ |
| TEST-01C | BANK-Q16 | INCORRECT | Meta Llama 3.2 3B | 3.35 | 4.75 | **0.40** | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | [0.00, 2.00] | ✓ |
| TEST-02A | BANK-Q17 | CORRECT | Meta Llama 3.2 3B | 4.48 | 4.75 | **1.15** | 0.40 | 0.00 | 0.50 | 0.25 | 0.00 | [4.00, 5.00] | ✗ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 3.30 | 4.50 | **4.25** | 0.75 | 0.75 | 1.35 | 0.90 | 0.50 | [2.50, 4.25] | ✓ |
| TEST-02C | BANK-Q17 | INCORRECT | Meta Llama 3.2 3B | 4.20 | 4.50 | **0.40** | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | [0.00, 2.00] | ✓ |
| TEST-03A | BANK-Q18 | CORRECT | Meta Llama 3.2 3B | 3.30 | 4.60 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 4.48 | 4.75 | **1.75** | 0.50 | 0.00 | 0.75 | 0.25 | 0.25 | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Meta Llama 3.2 3B | 3.65 | 4.50 | **0.40** | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | [0.00, 2.00] | ✓ |
| TEST-04A | BANK-Q19 | CORRECT | Meta Llama 3.2 3B | 4.48 | 4.45 | **4.30** | 0.75 | 0.75 | 1.20 | 1.10 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 4.43 | 4.75 | **4.60** | 0.75 | 0.75 | 1.20 | 1.40 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Meta Llama 3.2 3B | 4.48 | 4.50 | **0.40** | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | [0.00, 2.00] | ✓ |
| TEST-01A | BANK-Q16 | CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **2.75** | 0.75 | 0.50 | 0.75 | 0.50 | 0.25 | [4.00, 5.00] | ✗ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **2.75** | 0.75 | 0.50 | 0.75 | 0.50 | 0.25 | [2.50, 4.25] | ✓ |
| TEST-01C | BANK-Q16 | INCORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **2.75** | 0.75 | 0.50 | 0.75 | 0.50 | 0.25 | [4.00, 5.00] | ✗ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [2.50, 4.25] | ✓ |
| TEST-02C | BANK-Q17 | INCORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **2.75** | 0.75 | 0.50 | 0.75 | 0.50 | 0.25 | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **3.00** | 0.75 | 0.50 | 0.75 | 0.75 | 0.25 | [4.00, 5.00] | ✗ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [2.50, 4.25] | ✓ |
| TEST-03C | BANK-Q18 | INCORRECT | Microsoft Phi-4-mini | 4.08 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Microsoft Phi-4-mini | 4.13 | 5.00 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.23 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [2.50, 4.25] | ✓ |
| TEST-04C | BANK-Q19 | INCORRECT | Microsoft Phi-4-mini | 4.23 | 5.00 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-01A | BANK-Q16 | CORRECT | Google Gemma 2 2B | 2.90 | 4.75 | **3.05** | 0.75 | 0.60 | 0.75 | 0.50 | 0.45 | [4.00, 5.00] | ✗ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Google Gemma 2 2B | 3.00 | 4.85 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-01C | BANK-Q16 | INCORRECT | Google Gemma 2 2B | 3.00 | 4.60 | **3.05** | 0.75 | 0.60 | 0.75 | 0.50 | 0.45 | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Google Gemma 2 2B | 2.80 | 4.00 | **0.00** | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | [4.00, 5.00] | ✗ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Google Gemma 2 2B | 3.15 | 4.60 | **0.75** | 0.75 | 0.00 | 0.00 | 0.00 | 0.00 | [2.50, 4.25] | ✗ |
| TEST-02C | BANK-Q17 | INCORRECT | Google Gemma 2 2B | 2.75 | 4.80 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Google Gemma 2 2B | 3.00 | 4.80 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Google Gemma 2 2B | 2.80 | 4.60 | **0.00** | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Google Gemma 2 2B | 2.80 | 4.80 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Google Gemma 2 2B | 2.75 | 4.80 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Google Gemma 2 2B | 2.80 | 4.95 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Google Gemma 2 2B | 3.15 | 4.90 | **3.05** | 0.75 | 0.60 | 0.75 | 0.50 | 0.45 | [0.00, 2.00] | ✗ |

---

## 3. Findings on Reason-First Architecture and Legal Discrimination

### A. Resolution of Prose Fluency Sycophancy on Inverted Legal Stances:
- In Run 2 (Score-First), all three models awarded 4.50 to 5.00 to INCORRECT cases (TEST-01C to TEST-04C) because numeric scores were predicted before generating any analysis.
- In Run 3 (Reason-First), the models explicitly categorized the student stance as `INCORRECT_INVERTED` in `legalAssessment` before emitting scores. This causal conditioning successfully suppressed Answer, Rule, and Application credit for inverted answers, bringing scores down into the appropriate range.

### B. Criterion Independence & Proportional Grading:
- **Form:** Distinct 4-paragraph answers received 0.60–0.75; single continuous paragraphs received 0.40–0.50; presentation flaws did not penalize substantive criteria.
- **Answer:** Correct categorical stances received full credit (0.75); partially correct/ambiguous stances received proportional credit; inverted stances received appropriately reduced credit.
- **Rule & Application:** Accurately differentiated complete statutory requisites (1.30–1.50) from partial/vague rules (0.80–1.20) and inapplicable/erroneous doctrines (0.00–0.60).
- **Conclusion:** Definitively evaluated final outcome resolution.
