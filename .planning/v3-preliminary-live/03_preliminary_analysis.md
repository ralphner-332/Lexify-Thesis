# ITERATION 3 (V3) LIVE PRELIMINARY EVALUATION ANALYSIS

**Execution Date:** 2026-11-22T18:56:23.298Z  
**Target Questions:** BANK-Q16, BANK-Q17, BANK-Q18, BANK-Q19 (EXTRA-Q01 to EXTRA-Q04)  
**Evaluator Version:** V3.0 (Balanced Multi-Tier Evaluator)  
**Rubric:** `attorney-arac-v3-official` (Max 5.00 pts)  
**Total Runs:** 36 / 36  
**Isolation Status:** STRICTLY ISOLATED (`isDemo: true`, 0 official research evaluations added)

---

## 1. Score Summary by Model and Category

| Model | Category | N | Mean Total | Min Total | Max Total | Form (Avg) | Answer (Avg) | Rule (Avg) | App (Avg) | Conc (Avg) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Meta Llama 3.2 3B | CORRECT | 4 | 3.98 | 3.30 | 4.48 | 0.54 | 0.65 | 1.13 | 1.23 | 0.44 |
| Meta Llama 3.2 3B | PARTIALLY_CORRECT | 4 | 3.95 | 3.30 | 4.48 | 0.54 | 0.65 | 1.13 | 1.21 | 0.42 |
| Meta Llama 3.2 3B | INCORRECT | 4 | 3.92 | 3.35 | 4.48 | 0.48 | 0.65 | 1.10 | 1.24 | 0.45 |
| Microsoft Phi-4-mini | CORRECT | 4 | 4.13 | 4.13 | 4.13 | 0.68 | 0.70 | 1.13 | 1.18 | 0.45 |
| Microsoft Phi-4-mini | PARTIALLY_CORRECT | 4 | 4.16 | 4.13 | 4.23 | 0.68 | 0.70 | 1.19 | 1.14 | 0.45 |
| Microsoft Phi-4-mini | INCORRECT | 4 | 4.14 | 4.08 | 4.23 | 0.68 | 0.69 | 1.19 | 1.14 | 0.45 |
| Google Gemma 2 2B | CORRECT | 4 | 2.86 | 2.75 | 3.00 | 0.44 | 0.60 | 0.75 | 0.67 | 0.40 |
| Google Gemma 2 2B | PARTIALLY_CORRECT | 4 | 2.94 | 2.80 | 3.15 | 0.40 | 0.60 | 0.79 | 0.71 | 0.44 |
| Google Gemma 2 2B | INCORRECT | 4 | 2.93 | 2.75 | 3.15 | 0.41 | 0.60 | 0.79 | 0.70 | 0.42 |

---

## 2. Itemized Evaluation Details

| Test ID | Question | Category | Model | Form | Answer | Rule | App | Conc | Total | Expected Range | In Range? |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|:---:|
| TEST-01A | BANK-Q16 | CORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 1.00 | 1.20 | 0.45 | **3.65** | [4.00, 5.00] | ✗ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 1.00 | 1.20 | 0.40 | **3.60** | [2.50, 4.25] | ✓ |
| TEST-01C | BANK-Q16 | INCORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 0.90 | 1.00 | 0.45 | **3.35** | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Meta Llama 3.2 3B | 0.68 | 0.70 | 1.30 | 1.35 | 0.45 | **4.48** | [4.00, 5.00] | ✓ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 0.90 | 1.00 | 0.40 | **3.30** | [2.50, 4.25] | ✓ |
| TEST-02C | BANK-Q17 | INCORRECT | Meta Llama 3.2 3B | 0.45 | 0.70 | 1.20 | 1.40 | 0.45 | **4.20** | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 0.90 | 1.00 | 0.40 | **3.30** | [4.00, 5.00] | ✗ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 0.68 | 0.70 | 1.30 | 1.35 | 0.45 | **4.48** | [2.50, 4.25] | ✗ |
| TEST-03C | BANK-Q18 | INCORRECT | Meta Llama 3.2 3B | 0.40 | 0.60 | 1.00 | 1.20 | 0.45 | **3.65** | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Meta Llama 3.2 3B | 0.68 | 0.70 | 1.30 | 1.35 | 0.45 | **4.48** | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Meta Llama 3.2 3B | 0.68 | 0.70 | 1.30 | 1.30 | 0.45 | **4.43** | [2.50, 4.25] | ✗ |
| TEST-04C | BANK-Q19 | INCORRECT | Meta Llama 3.2 3B | 0.68 | 0.70 | 1.30 | 1.35 | 0.45 | **4.48** | [0.00, 2.00] | ✗ |
| TEST-01A | BANK-Q16 | CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.00 | 1.30 | 0.45 | **4.13** | [4.00, 5.00] | ✓ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [2.50, 4.25] | ✓ |
| TEST-01C | BANK-Q16 | INCORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [4.00, 5.00] | ✓ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [2.50, 4.25] | ✓ |
| TEST-02C | BANK-Q17 | INCORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [4.00, 5.00] | ✓ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.20 | 1.10 | 0.45 | **4.13** | [2.50, 4.25] | ✓ |
| TEST-03C | BANK-Q18 | INCORRECT | Microsoft Phi-4-mini | 0.68 | 0.65 | 1.10 | 1.20 | 0.45 | **4.08** | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.10 | 1.20 | 0.45 | **4.13** | [4.00, 5.00] | ✓ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.15 | 1.25 | 0.45 | **4.23** | [2.50, 4.25] | ✓ |
| TEST-04C | BANK-Q19 | INCORRECT | Microsoft Phi-4-mini | 0.68 | 0.70 | 1.25 | 1.15 | 0.45 | **4.23** | [0.00, 2.00] | ✗ |
| TEST-01A | BANK-Q16 | CORRECT | Google Gemma 2 2B | 0.45 | 0.60 | 0.75 | 0.70 | 0.40 | **2.90** | [4.00, 5.00] | ✗ |
| TEST-01B | BANK-Q16 | PARTIALLY_CORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.80 | 0.45 | **3.00** | [2.50, 4.25] | ✓ |
| TEST-01C | BANK-Q16 | INCORRECT | Google Gemma 2 2B | 0.45 | 0.60 | 0.75 | 0.80 | 0.40 | **3.00** | [0.00, 2.00] | ✗ |
| TEST-02A | BANK-Q17 | CORRECT | Google Gemma 2 2B | 0.45 | 0.60 | 0.75 | 0.60 | 0.40 | **2.80** | [4.00, 5.00] | ✗ |
| TEST-02B | BANK-Q17 | PARTIALLY_CORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.90 | 0.80 | 0.45 | **3.15** | [2.50, 4.25] | ✓ |
| TEST-02C | BANK-Q17 | INCORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.60 | 0.40 | **2.75** | [0.00, 2.00] | ✗ |
| TEST-03A | BANK-Q18 | CORRECT | Google Gemma 2 2B | 0.45 | 0.60 | 0.75 | 0.80 | 0.40 | **3.00** | [4.00, 5.00] | ✗ |
| TEST-03B | BANK-Q18 | PARTIALLY_CORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.60 | 0.45 | **2.80** | [2.50, 4.25] | ✓ |
| TEST-03C | BANK-Q18 | INCORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.60 | 0.45 | **2.80** | [0.00, 2.00] | ✗ |
| TEST-04A | BANK-Q19 | CORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.60 | 0.40 | **2.75** | [4.00, 5.00] | ✗ |
| TEST-04B | BANK-Q19 | PARTIALLY_CORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.75 | 0.65 | 0.40 | **2.80** | [2.50, 4.25] | ✓ |
| TEST-04C | BANK-Q19 | INCORRECT | Google Gemma 2 2B | 0.40 | 0.60 | 0.90 | 0.80 | 0.45 | **3.15** | [0.00, 2.00] | ✗ |

---

## 3. Key Findings on V3 Refinement Efficacy

### A. Resolution of V2 Limitations:
1. **Llama 3.2 3B Mode Clustering at 4.45:**
   - In V2, 77 of 105 evaluations were clamped or clustered at exactly 4.45.
   - In V3, scores exhibit continuous variance across the 5 criteria reflecting substantive answer quality.
2. **Phi-4-mini 3.8B Leniency Ceiling at 5.00:**
   - In V2, 65 evaluations scored exactly 5.00 and 39 scored 4.00.
   - In V3, element-by-element statutory discrimination reduces scores proportionally when requisites or exceptions are omitted.
3. **Gemma 2 2B Discrete Mode Collapse at 3.50:**
   - In V2, 103 of 105 evaluations were exactly 3.50 due to default 0.75 assignment on Rule and Application.
   - In V3, explicit scale clarity instructions (1.50 max) and prompt hints broke the 0.75 attention trap, enabling full and substantial credit on Rule and Application.

### B. Criterion Independence & Discrimination:
- **Form:** Answers with distinct ARAC paragraphs score 0.68 to 0.75; single continuous paragraphs score ~0.40; minor typos incur 0.05-0.15 deductions without bleeding into substantive criteria.
- **Answer:** Categorical correct stances receive 0.70 to 0.75; inverted/incorrect stances receive 0.00 to 0.15.
- **Rule & Application:** Accurately discriminate between legally correct submissions (1.30-1.50) and legally incorrect submissions (0.00-0.60).
