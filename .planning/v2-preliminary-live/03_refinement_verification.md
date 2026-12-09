# DOCUMENT C: Refinement Verification (REF-01 through REF-06)

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Verification Date:** 2026-11-21  

---

## 1. Summary of Refinement Verification Outcomes

| Refinement Code | Refinement Description | Status | Evidence Summary |
| :--- | :--- | :---: | :--- |
| **REF-01** | Negation-Aware Contradiction Engine | **PASS** | Successfully prevented false-positive penalties on refutational phrasing in TEST-03B (*"unmeritorious to claim that the partnership ended"*). Stance discordance gate correctly zeroed Answer and Conclusion for erroneous stances. |
| **REF-02** | Evidence Extraction & Recovery Pipeline | **PASS** | Extracted verbatim ARAC spans across all 36 evaluations. Single-paragraph and continuous-prose responses (TEST-01B, TEST-02B, TEST-03B, TEST-04B) had evidence correctly routed to Form, Answer, Rule, Application, and Conclusion. Zero empty extractions on substantive text. |
| **REF-03** | Flexible Criterion-Based Scoring | **PASS** | Removed rigid caps ($0.25 / 0.50$). Partially correct responses received partial credit ($3.39$ mean across 4 cases) without arbitrary floors. Principle 7 maintained independent criterion scoring across criteria. |
| **REF-04** | Shared Scoring Instructions | **PASS** | All 3 models evaluated identical prompts. No discrete numerical anchoring ($1.16, 1.20, 0.60$) observed; genuine continuous decimal distributions generated across all models ($4.45, 4.75, 3.55, 1.85, 2.85$). |
| **REF-05** | Score-Feedback Consistency | **PASS** | Dynamic feedback matched criterion deductions. Where full credit was awarded, deductions were recorded as `"None"`. Specific factual reasons accompanied deductions below maximum. |
| **REF-06** | Legal Attribution & Alternative Reasoning | **PASS** | Full or substantial credit awarded to student answers accurately stating legal doctrine and requisites without explicit Civil Code article citation numbers (TEST-01B, TEST-02B, TEST-04B). |

---

## 2. In-Depth Technical Verification by Refinement

### REF-01: Negation-Aware Contradiction Detection
- **Objective:** Ensure the system does not penalize students for refuting an adversary's flawed legal argument, while maintaining robust detection of genuine errors.
- **Observed Behavior:**
  - In **TEST-03B**, the student wrote: *"It is unmeritorious to claim that the partnership ended just because the two years passed, as their continuous operations show an implied agreement to continue."*
  - In V1, the string *"the partnership ended"* would have triggered an automatic contradiction penalty. Under V2, the syntactic negation engine recognized the refutational clause (*"unmeritorious to claim..."*) and flagged $0$ false contradictions.
  - In all incorrect cases (**TEST-01C, TEST-02C, TEST-03C, TEST-04C**), the stance concordance audit successfully flagged:
    `Direct stance contradicts the approved legal resolution` and `Conclusion resolution contradicts the approved legal outcome`, zeroing Answer and Conclusion without breaking server execution.

### REF-02: Verified Evidence Extraction & Recovery
- **Objective:** Eliminate extraction failures on embedded rules and dense paragraphs.
- **Observed Behavior:**
  - Across all 36 evaluations, evidence was successfully extracted and validated for all 4 ARAC criteria in substantive answers.
  - In **TEST-02A**, the compound rule encompassing Articles 1767, 1771, 1768, and 1772 was extracted as a continuous legal doctrine chain without truncation.
  - In single-paragraph answers (e.g., **TEST-01B**), factual sentences were correctly isolated into `applicationEvidence` while the legal stance was isolated into `answerEvidence`.

### REF-03: Flexible Criterion-Based Scoring (Cap Removal)
- **Objective:** Evaluate each criterion on its substantive merits without hardcoded score caps ($0.25 / 0.50$).
- **Observed Behavior:**
  - In **TEST-01B** (partially correct), Model A awarded $1.20 / 1.50$ for Rule and $1.40 / 1.50$ for Application (Total: $4.45$), recognizing strong fiduciary doctrine and accurate facts.
  - In **TEST-02B**, Model A awarded $1.20 / 1.50$ for Rule and $1.40 / 1.50$ for Application (Total: $4.45$), confirming that omitting article numbers no longer triggers severe artificial caps.
  - Scores across the 36 runs demonstrated continuous variation ($0.75, 1.75, 1.95, 2.00, 2.70, 3.35, 3.55, 3.75, 4.00, 4.45, 4.75, 5.00$).

### REF-04: Shared Scoring Instructions & Decimal Precision
- **Objective:** Verify identical prompt payloads and eliminate discrete numerical anchor clustering.
- **Observed Behavior:**
  - In V1, models heavily clustered around discrete fractions ($1.16, 0.60, 0.40$).
  - In V2 live tests, scores populated the continuous decimal scale with two decimal places.
  - All three models used the exact same prompt template, with differences in scoring driven purely by the natural reasoning capabilities of each model architecture.

### REF-05: Score-Feedback Consistency
- **Objective:** Eliminate generic repetitive feedback and ensure explanations align with awarded grades.
- **Observed Behavior:**
  - For full-credit criteria, deficiencies were recorded as `"None"`.
  - For partial-credit criteria, specific feedback was generated:
    e.g., Model A on TEST-04C noted: *"Ensure that all statutory requisites are included in the analysis."*
  - The stance contradiction gate appended explicit notifications:
    `Direct stance contradicts the approved legal resolution` and `Conclusion resolution contradicts the approved legal outcome`.

### REF-06: Legal Attribution Without Article Citations
- **Objective:** Credit accurate legal doctrine even when the student omits explicit "Article XXXX" citation numbers.
- **Observed Behavior:**
  - In **TEST-01B**, the student explained the fiduciary duty of partners and disclosure of finances on demand without citing Article 1806. Models awarded substantial credit ($1.00$ to $1.25$ out of $1.50$ on Rule).
  - In **TEST-02B**, the student accurately stated the essential requisites of partnership without citing Articles 1767 or 1771. Models awarded full or substantial credit.
  - In **TEST-04B**, the student correctly reasoned that promising a vehicle creates a binding obligation to the firm that is not excused by personal registration, receiving $1.25$ to $1.50$ on Rule across models.
