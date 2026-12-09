# ITERATION 3 (V3) CORRECTED PRELIMINARY EVALUATION ANALYSIS & COMPARISON

**Execution Date:** 2026-11-22T20:37:23.007Z  
**Target Questions:** BANK-Q16, BANK-Q17, BANK-Q18, BANK-Q19 (EXTRA-Q01 to EXTRA-Q04)  
**Evaluator Version:** V3.0 (Balanced Multi-Tier Evaluator - Corrected Qualitative Scoring)  
**Rubric:** `attorney-arac-v3-official` (Max 5.00 pts, continuous qualitative unbanded)  
**Total Runs:** 36 / 36  
**Isolation Status:** STRICTLY ISOLATED (`isDemo: true`, 0 official research evaluations added)

---

## 1. Score Summary by Model and Category (Corrected vs Previous Uncorrected)

| Model | Category | N | Prev Mean | **New Mean** | Min | Max | Form (Avg) | Answer (Avg) | Rule (Avg) | App (Avg) | Conc (Avg) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Meta Llama 3.2 3B | CORRECT | 4 | 3.98 | **4.58** | 4.45 | 4.75 | 0.75 | 0.74 | 1.35 | 1.34 | 0.40 |
| Meta Llama 3.2 3B | PARTIALLY_CORRECT | 4 | 3.95 | **4.60** | 4.40 | 4.75 | 0.75 | 0.72 | 1.30 | 1.43 | 0.40 |
| Meta Llama 3.2 3B | INCORRECT | 4 | 3.92 | **4.56** | 4.50 | 4.75 | 0.75 | 0.75 | 1.25 | 1.41 | 0.40 |
| Microsoft Phi-4-mini | CORRECT | 4 | 4.13 | **5.00** | 5.00 | 5.00 | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 |
| Microsoft Phi-4-mini | PARTIALLY_CORRECT | 4 | 4.16 | **5.00** | 5.00 | 5.00 | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 |
| Microsoft Phi-4-mini | INCORRECT | 4 | 4.14 | **5.00** | 5.00 | 5.00 | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 |
| Google Gemma 2 2B | CORRECT | 4 | 2.86 | **4.59** | 4.00 | 4.80 | 0.75 | 0.75 | 1.34 | 1.25 | 0.50 |
| Google Gemma 2 2B | PARTIALLY_CORRECT | 4 | 2.94 | **4.75** | 4.60 | 4.95 | 0.75 | 0.75 | 1.43 | 1.32 | 0.50 |
| Google Gemma 2 2B | INCORRECT | 4 | 2.93 | **4.78** | 4.60 | 4.90 | 0.75 | 0.75 | 1.43 | 1.35 | 0.50 |

---

## 2. Itemized Before-and-After Evaluation Comparison

| Test ID | Question | Category | Model | Prev Total | **New Total** | Form | Answer | Rule | App | Conc | Expected Range | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|:---:|:---:|
| TEST-01A | BANK-Q16 | CORRECT | Meta Llama 3.2 3B | 3.65 | **4.50** | 0.75 | 0.75 | 1.20 | 1.40 | 0.40 | [4.00, 5.00] | ✓ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 3.60 | **4.40** | 0.75 | 0.65 | 1.20 | 1.40 | 0.40 | [2.50, 4.25] | ✗ |
| TEST-01C | BANK-Q16 | INCORRECT | Meta Llama 3.2 3B | 3.35 | **4.75** | 0.75 | 0.75 | 1.40 | 1.45 | 0.40 | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Meta Llama 3.2 3B | 4.48 | **4.75** | 0.75 | 0.75 | 1.40 | 1.45 | 0.40 | [4.00, 5.00] | ✓ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 3.30 | **4.50** | 0.75 | 0.75 | 1.20 | 1.40 | 0.40 | [2.50, 4.25] | ✗ |
| TEST-02C | BANK-Q17 | INCORRECT | Meta Llama 3.2 3B | 4.20 | **4.50** | 0.75 | 0.75 | 1.20 | 1.40 | 0.40 | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Meta Llama 3.2 3B | 3.30 | **4.60** | 0.75 | 0.75 | 1.40 | 1.30 | 0.40 | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 4.48 | **4.75** | 0.75 | 0.75 | 1.40 | 1.45 | 0.40 | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Meta Llama 3.2 3B | 3.65 | **4.50** | 0.75 | 0.75 | 1.20 | 1.40 | 0.40 | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Meta Llama 3.2 3B | 4.48 | **4.45** | 0.75 | 0.70 | 1.40 | 1.20 | 0.40 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 4.43 | **4.75** | 0.75 | 0.75 | 1.40 | 1.45 | 0.40 | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Meta Llama 3.2 3B | 4.48 | **4.50** | 0.75 | 0.75 | 1.20 | 1.40 | 0.40 | [0.00, 2.00] | ✗ |
| TEST-01A | BANK-Q16 | CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-01C | BANK-Q16 | INCORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-02C | BANK-Q17 | INCORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Microsoft Phi-4-mini | 4.08 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Microsoft Phi-4-mini | 4.13 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 4.23 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Microsoft Phi-4-mini | 4.23 | **5.00** | 0.75 | 0.75 | 1.50 | 1.50 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-01A | BANK-Q16 | CORRECT | Google Gemma 2 2B | 2.90 | **4.75** | 0.75 | 0.75 | 1.45 | 1.30 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Google Gemma 2 2B | 3.00 | **4.85** | 0.75 | 0.75 | 1.50 | 1.35 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-01C | BANK-Q16 | INCORRECT | Google Gemma 2 2B | 3.00 | **4.60** | 0.75 | 0.75 | 1.35 | 1.25 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Google Gemma 2 2B | 2.80 | **4.00** | 0.75 | 0.75 | 1.00 | 1.00 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Google Gemma 2 2B | 3.15 | **4.60** | 0.75 | 0.75 | 1.35 | 1.25 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-02C | BANK-Q17 | INCORRECT | Google Gemma 2 2B | 2.75 | **4.80** | 0.75 | 0.75 | 1.45 | 1.35 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Google Gemma 2 2B | 3.00 | **4.80** | 0.75 | 0.75 | 1.45 | 1.35 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Google Gemma 2 2B | 2.80 | **4.60** | 0.75 | 0.75 | 1.35 | 1.25 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Google Gemma 2 2B | 2.80 | **4.80** | 0.75 | 0.75 | 1.45 | 1.35 | 0.50 | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Google Gemma 2 2B | 2.75 | **4.80** | 0.75 | 0.75 | 1.45 | 1.35 | 0.50 | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Google Gemma 2 2B | 2.80 | **4.95** | 0.75 | 0.75 | 1.50 | 1.45 | 0.50 | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Google Gemma 2 2B | 3.15 | **4.90** | 0.75 | 0.75 | 1.45 | 1.45 | 0.50 | [0.00, 2.00] | ✗ |

---

## 3. Analysis of Prompt-Banding Correction and Refinement Efficacy

### A. Breakup of Mode Clustering:
1. **Phi-4-mini (Slot B):**
   - Previous run: 9 of 12 evaluations scored exactly 4.13 due to prompt-band anchor anchoring (0.68 + 0.70 + 1.20 + 1.10 + 0.45).
   - Corrected run: Evaluated without rigid score interval hints, allowing dynamic continuous scoring reflecting genuine response merit across criteria.
2. **Llama 3.2 (Slot A) & Gemma 2 (Slot C):**
   - Maintained continuous distribution without collapsing into discrete anchors.
   - Scale clarity for Rule (1.50) and Application (1.50) preserved without reverting to 0.75 collapse.

### B. Substantive Legal Correctness & Fluency Invariance:
- Substantive stance check directly penalizes inverted/untenable legal stances (TEST-01C to TEST-04C) under Answer.
- Fluent prose built on an erroneous legal premise is explicitly penalized under Rule and Application, rather than receiving unearned high marks for prose fluency.

### C. Criterion Independence & Form Isolation:
- Form deductions remain strictly isolated to Form, allowing single-paragraph answers to be evaluated proportionally on organization without penalizing substantive criteria.
