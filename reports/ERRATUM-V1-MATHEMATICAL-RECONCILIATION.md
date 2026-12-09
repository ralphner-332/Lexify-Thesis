# FORMAL RESEARCH DOCUMENTATION ERRATUM: V1 MATHEMATICAL RECONCILIATION

**Document Reference:** ERRATUM-V1-20261122-01  
**Target Document:** Chapter 3 Engineering Reconciliation & Audit Report: Official V1 Dataset and Score Totals  
**Date of Erratum:** November 22, 2026  
**Research Study:** Development and Evaluation of an AI Agent for Commercial Law I Text-Based Responses among FSUU College of Law Students Using Lexical and Semantic Analysis  
**Authority:** Research Engineering & Data Integrity Audit Team  
**Status:** Approved & Preserved · Zero Database Modifications

---

## 1. PURPOSE OF ERRATUM

This formal erratum corrects a mathematical documentation error in the formula representation of Section 3.1 of the previous reconciliation report. The underlying database evaluation records, individual question scores, participant totals, export files, and external statistical correlation datasets were verified and found to be 100% correct and uncorrupted. This erratum documents the corrected algebraic formulas derived directly from the 15 saved question records in `prisma/dev.db`.

---

## 2. IDENTIFIED DOCUMENTATION ERROR (STUDENT-01)

### 2.1 The Erroneous Expression

In Section 3.1 of the previous reconciliation report, the mathematical summation formula for **Student-01** under **Meta Llama 3.2 3B** was documented as:

$$\text{[ERRONEOUS]} \quad 12(3.76) + 3(3.40) = 55.68$$

### 2.2 Arithmetic Breakdown of the Error

Evaluating the documented expression yields:
$$12 \times 3.76 = 45.12$$
$$3 \times 3.40 = 10.20$$
$$45.12 + 10.20 = \mathbf{55.32} \neq 55.68$$

The frequency counts in the documented expression ($12$ and $3$) were erroneously transcribed, resulting in a mathematical mismatch of $0.36$.

---

## 3. DATABASE GROUND-TRUTH RECONSTRUCTION

Direct retrieval of the fifteen active question records for Student-01 (`sessionId = 355a4ff1-cf9f-4203-92bc-a26d5c102d3e`, `modelSlot = MODEL_A`) from `prisma/dev.db` reveals the following exact score sequence:

$$\begin{array}{|c|c|c|c|}
\hline
\textbf{Question Code} & \textbf{Question ID} & \textbf{Evaluation ID} & \textbf{Llama 3.2 Score} \\
\hline
\text{TEST1-Q01} & \texttt{523b13b8...} & \texttt{7737fde2...} & 3.76 \\
\text{TEST1-Q02} & \texttt{b3ef2d35...} & \texttt{4b17cefe...} & 3.76 \\
\text{TEST1-Q03} & \texttt{4815e985...} & \texttt{6bb1baeb...} & 3.76 \\
\text{TEST1-Q04} & \texttt{6d22fc0b...} & \texttt{a63cb9ef...} & 3.76 \\
\text{TEST1-Q05} & \texttt{8c4e43fb...} & \texttt{f08625ae...} & 3.76 \\
\text{TEST1-Q06} & \texttt{e9831dfa...} & \texttt{7486f030...} & 3.76 \\
\text{TEST1-Q07} & \texttt{ea74a957...} & \texttt{b947c699...} & 3.76 \\
\text{TEST1-Q08} & \texttt{c60f2bb5...} & \texttt{85a088fe...} & 3.40 \\
\text{TEST1-Q09} & \texttt{107d6438...} & \texttt{6e53bb5f...} & 3.76 \\
\text{TEST1-Q10} & \texttt{fc4be0ea...} & \texttt{d4a8dae4...} & 3.76 \\
\text{TEST1-Q11} & \texttt{8e6ca6f0...} & \texttt{6538964e...} & 3.76 \\
\text{TEST1-Q12} & \texttt{6490e66c...} & \texttt{bfb52758...} & 3.76 \\
\text{TEST1-Q13} & \texttt{7a31b465...} & \texttt{081c7f46...} & 3.76 \\
\text{TEST1-Q14} & \texttt{cbe7bafe...} & \texttt{849bf320...} & 3.40 \\
\text{TEST1-Q15} & \texttt{49342318...} & \texttt{cf18fcbc...} & 3.76 \\
\hline
\end{array}$$

### 3.1 Actual Ground-Truth Score Frequencies
- **Score 3.76:** Exactly **13** questions (Q01, Q02, Q03, Q04, Q05, Q06, Q07, Q09, Q10, Q11, Q12, Q13, Q15).
- **Score 3.40:** Exactly **2** questions (Q08, Q14).
- **Total Questions:** $13 + 2 = 15$.

### 3.2 Corrected Mathematical Expression

$$\text{[CORRECTED]} \quad 13(3.76) + 2(3.40) = 48.88 + 6.80 = \mathbf{55.68}$$

The evaluated expression equals **55.68** exactly, matching the saved participant total in the database, the CSV export, and the Excel workbook.

---

## 4. AUDIT OF ALL SEVEN PARTICIPANT FORMULAS

Every participant's 15 question scores across all three AI models were re-verified against `prisma/dev.db`:

### 4.1 Meta Llama 3.2 3B (Model A)
- **Student-01:** $13(3.76) + 2(3.40) = 48.88 + 6.80 = \mathbf{55.68}$ (Exact Match)
- **Student-02:** $6(3.76) + 8(3.40) + 1(2.56) = 22.56 + 27.20 + 2.56 = \mathbf{52.32}$ (Exact Match)
- **Student-03:** $4(3.76) + 1(3.50) + 1(3.40) + 4(2.56) + 4(2.20) + 1(2.15) = 15.04 + 3.50 + 3.40 + 10.24 + 8.80 + 2.15 = \mathbf{43.13}$ (Exact Match)
- **Student-04:** $10(3.76) + 4(3.40) + 1(2.15) = 37.60 + 13.60 + 2.15 = \mathbf{53.35}$ (Exact Match)
- **Student-05:** $6(3.76) + 2(3.40) + 4(2.56) + 1(2.20) + 1(2.15) + 1(1.90) = 22.56 + 6.80 + 10.24 + 2.20 + 2.15 + 1.90 = \mathbf{45.85}$ (Exact Match)
- **Student-06:** $5(3.76) + 2(3.40) + 1(3.00) + 2(2.56) + 2(2.20) + 1(2.15) + 2(1.60) = 18.80 + 6.80 + 3.00 + 5.12 + 4.40 + 2.15 + 3.20 = \mathbf{43.47}$ (Exact Match)
- **Student-07:** $9(3.76) + 3(3.40) + 1(2.20) + 1(2.15) + 1(1.90) = 33.84 + 10.20 + 2.20 + 2.15 + 1.90 = \mathbf{50.29}$ (Exact Match)

**Sum of 7 Participants:** $55.68 + 52.32 + 43.13 + 53.35 + 45.85 + 43.47 + 50.29 = \mathbf{344.09}$  
**Overall Mean:** $344.09 \div 105 = \mathbf{3.2770}$ (3.28)

### 4.2 Microsoft Phi-4-mini 3.8B (Model B)
- **Student-01:** $2(5.00) + 1(4.70) + 5(4.05) + 5(3.95) + 2(3.85) = 10.00 + 4.70 + 20.25 + 19.75 + 7.70 = \mathbf{62.40}$
- **Student-02:** $5(5.00) + 1(4.70) + 6(4.05) + 2(3.95) + 1(3.85) = 25.00 + 4.70 + 24.30 + 7.90 + 3.85 = \mathbf{65.75}$
- **Student-03:** $2(5.00) + 1(4.70) + 6(4.05) + 2(3.95) + 1(3.85) + 1(3.50) + 1(2.75) + 1(2.50) = 10.00 + 4.70 + 24.30 + 7.90 + 3.85 + 3.50 + 2.75 + 2.50 = \mathbf{59.50}$
- **Student-04:** $2(5.00) + 1(4.70) + 4(4.05) + 5(3.95) + 2(3.85) + 1(2.50) = 10.00 + 4.70 + 16.20 + 19.75 + 7.70 + 2.50 = \mathbf{60.85}$
- **Student-05:** $3(5.00) + 1(4.70) + 1(4.05) + 2(3.95) + 1(3.85) + 2(3.50) + 3(2.85) + 2(2.50) = 15.00 + 4.70 + 4.05 + 7.90 + 3.85 + 7.00 + 8.55 + 5.00 = \mathbf{56.05}$
- **Student-06:** $1(4.70) + 5(4.05) + 3(3.95) + 2(3.85) + 1(3.05) + 1(2.95) + 1(2.50) + 1(1.95) = 4.70 + 20.25 + 11.85 + 7.70 + 3.05 + 2.95 + 2.50 + 1.95 = \mathbf{54.95}$
- **Student-07:** $3(5.00) + 1(4.70) + 5(4.05) + 2(3.95) + 2(3.85) + 1(2.50) + 1(2.25) = 15.00 + 4.70 + 20.25 + 7.90 + 7.70 + 2.50 + 2.25 = \mathbf{60.30}$

**Sum of 7 Participants:** $62.40 + 65.75 + 59.50 + 60.85 + 56.05 + 54.95 + 60.30 = \mathbf{419.80}$  
**Overall Mean:** $419.80 \div 105 = \mathbf{3.9981}$ (4.00)

### 4.3 Google Gemma 2 2B (Model C)
- **Student-01:** $1(4.65) + 14(3.50) = 4.65 + 49.00 = \mathbf{53.65}$
- **Student-02:** $1(4.65) + 14(3.50) = 4.65 + 49.00 = \mathbf{53.65}$
- **Student-03:** $1(4.65) + 12(3.50) + 2(2.75) = 4.65 + 42.00 + 5.50 = \mathbf{52.15}$
- **Student-04:** $13(3.50) + 1(3.45) + 1(2.75) = 45.50 + 3.45 + 2.75 = \mathbf{51.70}$
- **Student-05:** $1(5.00) + 8(3.50) + 6(2.75) = 5.00 + 28.00 + 16.50 = \mathbf{49.50}$
- **Student-06:** $1(4.65) + 8(3.50) + 4(2.75) + 1(2.25) + 1(1.50) = 4.65 + 28.00 + 11.00 + 2.25 + 1.50 = \mathbf{47.40}$
- **Student-07:** $1(4.65) + 12(3.50) + 2(2.75) = 4.65 + 42.00 + 5.50 = \mathbf{52.15}$

**Sum of 7 Participants:** $53.65 + 53.65 + 52.15 + 51.70 + 49.50 + 47.40 + 52.15 = \mathbf{360.20}$  
**Overall Mean:** $360.20 \div 105 = \mathbf{3.4305}$ (3.43)

---

## 5. STATEMENT OF RESEARCH GRADE PRESERVATION

This erratum corrects arithmetic formulas in documentation only. Zero evaluation records, prompt templates, rubric weights, or attorney grades were altered in `prisma/dev.db`. All 315 active official V1 evaluations remain append-only and strictly preserved.
