# LEXIFY: Adviser Ground-Truth Evaluation — Iteration 1 Baseline Report

> **Academic Study:** AI-Assisted Legal Essay Assessment & Research Platform (FSUU College of Law)
> **Adviser Methodology:** The lawyer’s actual approved answer for each question is the ONLY ground truth. Expected score is strictly 100/100 (5.00/5.00).
> **Evaluation Scope:** 15 Test 1 Questions × 3 Independent Models = 45 Independent Evaluations
> **Rubric State:** Uncalibrated Candidate V2 Rubric (Baseline Invariant)
> **Execution Timestamp:** 2026-10-23T10:23:04.104Z

## 1. Executive Summary & Model Baseline Averages

| Model Slot | Model Architecture | Expected Score | Mean Actual Score | Mean Five-Point | Mean Absolute Error (MAE vs 100) | Min Score | Max Score |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **[MODEL_A]** | **Meta Llama 3.2 3B** | **100.0%** | **76.93%** | **3.85/5.00** | **23.07%** | 65% | 89% |
| **[MODEL_B]** | **Microsoft Phi-4-mini 3.8B** | **100.0%** | **85.47%** | **4.27/5.00** | **14.53%** | 85% | 87% |
| **[MODEL_C]** | **Google Gemma 2 2B** | **100.0%** | **72.47%** | **3.62/5.00** | **27.53%** | 65% | 73% |
| **COMBINED** | **All 3 Models (45 Runs)** | **100.0%** | **78.29%** | **3.91/5.00** | **21.71%** | 65% | 89% |

## 2. Criterion-Level Scoring Gaps (Deductions from Perfect Benchmark)

| Criterion | Max Points | Meta Llama 3.2 3B (Avg / Gap) | Microsoft Phi-4-mini (Avg / Gap) | Google Gemma 2 2B (Avg / Gap) | Combined Avg Gap |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Form** | 15 pts | 11.6 / -3.4 pts | 12 / -3 pts | 10 / -5 pts | **-3.8 pts** |
| **Answer** | 15 pts | 9.8 / -5.2 pts | 15 / -0 pts | 12 / -3 pts | **-2.73 pts** |
| **Rule** | 30 pts | 25 / -5 pts | 25.4 / -4.6 pts | 24.67 / -5.33 pts | **-4.98 pts** |
| **Application** | 30 pts | 22.47 / -7.53 pts | 24 / -6 pts | 17.8 / -12.2 pts | **-8.58 pts** |
| **Conclusion** | 10 pts | 8.07 / -1.93 pts | 9.07 / -0.93 pts | 8 / -2 pts | **-1.62 pts** |

## 3. Question-by-Question Score Matrix (All 15 Lawyer Answers)

| Question Code | Topic / Provision | Llama 3.2 3B | Phi-4-mini 3.8B | Gemma 2 2B | Question Mean | Average Gap from 100 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **TEST1-Q01** | Article 1767, Civil Code | 82% | 87% | 73% | **80.67%** | **-19.33%** |
| **TEST1-Q02** | Article 1769(2), Civil Code | 82% | 85% | 73% | **80%** | **-20%** |
| **TEST1-Q03** | Article 1775, Civil Code | 77% | 85% | 73% | **78.33%** | **-21.67%** |
| **TEST1-Q04** | Article 1804, Civil Code, Article 1813, Civil Code | 77% | 85% | 73% | **78.33%** | **-21.67%** |
| **TEST1-Q05** | Article 1818, Civil Code | 65% | 86% | 73% | **74.67%** | **-25.33%** |
| **TEST1-Q06** | Article 1778, Civil Code, Article 1779, Civil Code | 70% | 85% | 73% | **76%** | **-24%** |
| **TEST1-Q07** | Article 1780, Civil Code, Article 1781, Civil Code | 75% | 87% | 73% | **78.33%** | **-21.67%** |
| **TEST1-Q08** | Article 1783, Civil Code | 75% | 85% | 73% | **77.67%** | **-22.33%** |
| **TEST1-Q09** | Article 1768, Civil Code | 67% | 85% | 73% | **75%** | **-25%** |
| **TEST1-Q10** | Article 1850(1), Civil Code | 89% | 87% | 73% | **83%** | **-17%** |
| **TEST1-Q11** | Article 1789, Civil Code | 77% | 85% | 73% | **78.33%** | **-21.67%** |
| **TEST1-Q12** | Article 1818, Civil Code | 77% | 85% | 65% | **75.67%** | **-24.33%** |
| **TEST1-Q13** | Article 1794, Civil Code | 82% | 85% | 73% | **80%** | **-20%** |
| **TEST1-Q14** | Article 1825, Civil Code | 77% | 85% | 73% | **78.33%** | **-21.67%** |
| **TEST1-Q15** | Article 1818, Civil Code | 82% | 85% | 73% | **80%** | **-20%** |

## 4. Root-Cause Analysis: Why Models Deducted Points from the Gold Standard

Detailed audit of the models' verbatim rationales revealed four primary causes for point deductions:

1. **Form Deductions (-2 to -5 pts across all models):**
   - Models consistently awarded 10 to 12 out of 15 for Form, claiming the essay "could provide more extensive introductory background" or "could feature more elaborate stylistic transitions", penalizing the concise, direct IRAC structure favored by Philippine bar exam examiners.

2. **Rule Deductions (-3 to -6 pts):**
   - Even when the lawyer cited the exact controlling Civil Code article and Supreme Court landmark ruling, models deducted points claiming that "the student did not discuss related statutory provisions" (e.g. demanding Article 1769 discussion when Article 1767 was already fully articulated).

3. **Application Deductions (-4 to -8 pts):**
   - Models frequently deducted 4 to 6 points for Application on the grounds that the lawyer answer was "too concise" or "could provide further factual illustrations", failing to recognize that in legal practice, crisp application directly to the decisive operative facts is the gold standard.

4. **Conclusion Deductions (-1 to -3 pts):**
   - Models deducted points from 10/10 for Conclusion when the conclusion was one direct sentence, claiming it "could be more comprehensive in summarizing the legal reasoning".

## 5. Identified Opportunities for Iteration 2 Rubric Refinement

Based on Iteration 1 findings, Iteration 2 should refine the rubric instructions in the following ways (without altering lawyer answers or forcing scores):

1. **Form Criterion Calibration:** Explicitly define that a 4-part ARAC/IRAC response with direct, professional clarity qualifies for the full 15/15 points, and prohibit deducting points for conciseness.
2. **Rule Criterion Calibration:** Explicitly state that when the stated rule identifies the decisive governing statute and landmark jurisprudence matching the benchmark, full credit (30/30) must be awarded without penalizing the omission of uncalled-for peripheral articles.
3. **Application Criterion Calibration:** Define that concise, deductive fact-rule synthesis directly resolving the core dispute constitutes exemplary application (30/30) and should not be penalized for brevity.
4. **Conclusion Criterion Calibration:** Clarify that a definitive conclusion resolving the call of the question in one or two clear sentences satisfies full credit (10/10).

