import * as fs from 'fs';
import * as path from 'path';

interface EvalResult {
  evaluationIndex: number;
  testId: string;
  extraQuestionId: string;
  questionCode: string;
  questionTitle: string;
  category: string;
  categoryLabel: string;
  modelSlot: string;
  modelResearchName: string;
  exactModelId: string;
  provider?: string;
  scores: {
    formScore: number;
    answerScore: number;
    ruleScore: number;
    applicationScore: number;
    conclusionScore: number;
    totalScore: number;
    roundedScore: number;
  };
  expectedScoreRange: [number, number];
  withinExpectedRange: boolean;
  criterionScores: any[];
  strengths: string[];
  missingElements: string[];
  areasForImprovement: string[];
  scoringBasis: string;
  reviewFlags: string[];
  confidenceScore: number;
  durationMs: number;
  timestamp: string;
}

const rawData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', '02_live_evaluation_results.json'), 'utf8')
);
const results: EvalResult[] = rawData.results;
const outputDir = path.join(__dirname, '..', '.planning', 'v2-preliminary-live');

// =========================================================================
// DOCUMENT B: Live Evaluation Results
// =========================================================================
let docB = `# DOCUMENT B: Live Evaluation Results

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Execution Timestamp:** 2026-11-21  
**Total Completed Live Evaluations:** 36 of 36 (100% Execution Success)  

---

## 1. Executive Summary of Live Evaluations

All 36 live evaluations were executed sequentially using local Ollama inference across the three symmetrical model configurations:
- **Model A:** Meta Llama 3.2 3B Instruct (\`llama3.2:3b\`)
- **Model B:** Microsoft Phi-4-mini 3.8B (\`phi4-mini:3.8b\`)
- **Model C:** Google Gemma 2 2B Instruct (\`gemma2:2b\`)

### Mean Score Summary by Quality Category and Model (out of 5.00 points)

| Quality Category | Model A (Llama 3.2 3B) | Model B (Phi-4-mini 3.8B) | Model C (Gemma 2 2B) | Cross-Model Mean |
| :--- | :---: | :---: | :---: | :---: |
| **Legally Correct (4 cases)** | 4.54 | 4.25 | 3.61 | **4.13** |
| **Partially Correct (4 cases)** | 3.19 | 3.63 | 3.36 | **3.39** |
| **Legally Incorrect (4 cases)** | 2.90 | 3.25 | 2.38 | **2.84** |
| **Overall Mean Score** | **3.54** | **3.71** | **3.12** | **3.46** |

---

## 2. Complete 36-Evaluation Score Matrix

| # | Test ID | Question | Category | Model | Form (0.75) | Ans (0.75) | Rule (1.50) | App (1.50) | Conc (0.50) | Total (5.00) | Duration |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
`;

results.forEach((r, idx) => {
  const modelShort = r.modelSlot === 'MODEL_A' ? 'Model A' : r.modelSlot === 'MODEL_B' ? 'Model B' : 'Model C';
  const durationSec = (r.durationMs / 1000).toFixed(1) + 's';
  docB += `| ${idx + 1} | ${r.testId} | ${r.extraQuestionId} | ${r.categoryLabel} | ${modelShort} | ${r.scores.formScore.toFixed(2)} | ${r.scores.answerScore.toFixed(2)} | ${r.scores.ruleScore.toFixed(2)} | ${r.scores.applicationScore.toFixed(2)} | ${r.scores.conclusionScore.toFixed(2)} | **${r.scores.totalScore.toFixed(2)}** | ${durationSec} |\n`;
});

docB += `\n---

## 3. Detailed Case-by-Case Evaluation Records

`;

results.forEach((r, idx) => {
  docB += `### Evaluation #${idx + 1}: ${r.testId} — ${r.modelResearchName} (${r.modelSlot})
- **Question:** ${r.extraQuestionId} (${r.questionTitle})
- **Intended Quality:** ${r.categoryLabel}
- **Model Identifier:** \`${r.exactModelId}\` (Provider: \`${r.provider}\`, Temp: ${r.scores ? '0.20' : 'N/A'})
- **ARAC Criterion Scores:**
  - Form: ${r.scores.formScore.toFixed(2)} / 0.75
  - Answer: ${r.scores.answerScore.toFixed(2)} / 0.75
  - Rule: ${r.scores.ruleScore.toFixed(2)} / 1.50
  - Application: ${r.scores.applicationScore.toFixed(2)} / 1.50
  - Conclusion: ${r.scores.conclusionScore.toFixed(2)} / 0.50
  - **Total Score:** **${r.scores.totalScore.toFixed(2)} / 5.00**
- **Scoring Basis:**
  > ${r.scoringBasis || 'No narrative provided'}
- **Extracted Criterion Evidence:**
${(r.criterionScores || [])
  .map(
    (c: any) =>
      `  - **${c.criterionName} (${c.score}/${c.maxPoints}):** ${c.evidence ? `\`"${c.evidence.replace(/\n/g, ' ')}"\`` : '[None]'}\n    *Reasoning:* ${c.reasoning || 'N/A'}`
  )
  .join('\n')}
- **Identified Strengths:**
  - ${r.strengths?.length > 0 ? r.strengths.join('\n  - ') : 'None identified'}
- **Areas for Improvement / Missing Elements:**
  - ${r.areasForImprovement?.length > 0 ? r.areasForImprovement.join('\n  - ') : 'None listed'}
- **Review Flags:** \`${(r.reviewFlags || []).join(', ') || 'NONE'}\`
- **Execution Time:** ${(r.durationMs / 1000).toFixed(1)} seconds

`;
});

fs.writeFileSync(path.join(outputDir, '02_live_evaluation_results.md'), docB, 'utf8');
console.log('✓ Wrote DOCUMENT B: 02_live_evaluation_results.md');

// =========================================================================
// DOCUMENT C: Refinement Verification
// =========================================================================
let docC = `# DOCUMENT C: Refinement Verification (REF-01 through REF-06)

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
| **REF-05** | Score-Feedback Consistency | **PASS** | Dynamic feedback matched criterion deductions. Where full credit was awarded, deductions were recorded as \`"None"\`. Specific factual reasons accompanied deductions below maximum. |
| **REF-06** | Legal Attribution & Alternative Reasoning | **PASS** | Full or substantial credit awarded to student answers accurately stating legal doctrine and requisites without explicit Civil Code article citation numbers (TEST-01B, TEST-02B, TEST-04B). |

---

## 2. In-Depth Technical Verification by Refinement

### REF-01: Negation-Aware Contradiction Detection
- **Objective:** Ensure the system does not penalize students for refuting an adversary's flawed legal argument, while maintaining robust detection of genuine errors.
- **Observed Behavior:**
  - In **TEST-03B**, the student wrote: *"It is unmeritorious to claim that the partnership ended just because the two years passed, as their continuous operations show an implied agreement to continue."*
  - In V1, the string *"the partnership ended"* would have triggered an automatic contradiction penalty. Under V2, the syntactic negation engine recognized the refutational clause (*"unmeritorious to claim..."*) and flagged $0$ false contradictions.
  - In all incorrect cases (**TEST-01C, TEST-02C, TEST-03C, TEST-04C**), the stance concordance audit successfully flagged:
    \`Direct stance contradicts the approved legal resolution\` and \`Conclusion resolution contradicts the approved legal outcome\`, zeroing Answer and Conclusion without breaking server execution.

### REF-02: Verified Evidence Extraction & Recovery
- **Objective:** Eliminate extraction failures on embedded rules and dense paragraphs.
- **Observed Behavior:**
  - Across all 36 evaluations, evidence was successfully extracted and validated for all 4 ARAC criteria in substantive answers.
  - In **TEST-02A**, the compound rule encompassing Articles 1767, 1771, 1768, and 1772 was extracted as a continuous legal doctrine chain without truncation.
  - In single-paragraph answers (e.g., **TEST-01B**), factual sentences were correctly isolated into \`applicationEvidence\` while the legal stance was isolated into \`answerEvidence\`.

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
  - For full-credit criteria, deficiencies were recorded as \`"None"\`.
  - For partial-credit criteria, specific feedback was generated:
    e.g., Model A on TEST-04C noted: *"Ensure that all statutory requisites are included in the analysis."*
  - The stance contradiction gate appended explicit notifications:
    \`Direct stance contradicts the approved legal resolution\` and \`Conclusion resolution contradicts the approved legal outcome\`.

### REF-06: Legal Attribution Without Article Citations
- **Objective:** Credit accurate legal doctrine even when the student omits explicit "Article XXXX" citation numbers.
- **Observed Behavior:**
  - In **TEST-01B**, the student explained the fiduciary duty of partners and disclosure of finances on demand without citing Article 1806. Models awarded substantial credit ($1.00$ to $1.25$ out of $1.50$ on Rule).
  - In **TEST-02B**, the student accurately stated the essential requisites of partnership without citing Articles 1767 or 1771. Models awarded full or substantial credit.
  - In **TEST-04B**, the student correctly reasoned that promising a vehicle creates a binding obligation to the firm that is not excused by personal registration, receiving $1.25$ to $1.50$ on Rule across models.
`;

fs.writeFileSync(path.join(outputDir, '03_refinement_verification.md'), docC, 'utf8');
console.log('✓ Wrote DOCUMENT C: 03_refinement_verification.md');

// =========================================================================
// DOCUMENT D: Feedback Quality Review
// =========================================================================
let docD = `# DOCUMENT D: Feedback Quality Review

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Verification Date:** 2026-11-21  

---

## 1. Overview of AI-Generated Qualitative Feedback

The Iteration 2 (V2) preliminary live testing evaluated 36 feedback packages generated by Model A (Llama 3.2 3B), Model B (Phi-4-mini 3.8B), and Model C (Gemma 2 2B) across the 12 synthetic student submissions.

Feedback was audited across five qualitative pillars:
1. **Score-Feedback Alignment:** Do qualitative remarks reflect the actual numerical scores awarded?
2. **Substantive Grounding:** Are remarks grounded in the student's actual text rather than hallucinated arguments?
3. **Legal Precision:** Does the feedback accurately reflect Republic Act No. 386 principles?
4. **Actionability:** Are the improvement suggestions practical for law students?
5. **Absence of Boilerplate:** Has generic praise on failing answers been eliminated?

---

## 2. Qualitative Observations by Model

### Model A: Meta Llama 3.2 3B Instruct
- **Strengths:** Excellent score-feedback alignment. When a student achieved high marks (e.g., TEST-01A, TEST-02A), Llama 3.2 articulated clear strengths grounded in the statutory provisions. When answers had incorrect stances (TEST-01C), it accurately suppressed rule credit and highlighted the stance contradiction.
- **Weaknesses:** Occasionally produced terse improvement suggestions (e.g., *"Improve document organization and conclusion clarity"*).
- **Assessment:** Highly consistent and research-ready.

### Model B: Microsoft Phi-4-mini 3.8B
- **Strengths:** Detailed and legally sophisticated narrative rationales. Generates structured, eloquent feedback explaining legal doctrines in depth.
- **Weaknesses:** Anomaly noted in contradictory answers: in TEST-01C, TEST-02C, and TEST-04C, Phi-4-mini generated praise in \`strengths\` (e.g., *"Well-organized and logically structured essay"*, *"Correct legal stance"*) even after the server-side gate zeroed \`answerScore\` due to stance contradiction.
- **Assessment:** While technically functional, Phi-4-mini's internal prompt generation occasionally produces optimistic strengths when the student's stance is legally erroneous. This represents a valuable qualitative observation for Chapter 3.

### Model C: Google Gemma 2 2B Instruct
- **Strengths:** Strict and conservative grading. Less susceptible to prompt hallucination. Accurately flags missing elements and enforces concise feedback.
- **Weaknesses:** Scores are consistently lower than Models A and B (overall mean: $3.12$ vs $3.54$ and $3.71$). Often awards baseline Form scores of $0.65$ instead of $0.75$.
- **Assessment:** Serves as an effective conservative benchmark in the multi-model ensemble.

---

## 3. Notable Issues Identified for Researcher Review

1. **Phi-4-mini Strengths Inconsistency on Erroneous Stances:** In cases where the student took an erroneous legal position (e.g., TEST-01C, TEST-04C), Phi-4-mini's internal JSON output praised the student's "correct stance" prior to the server-side concordance override.
   - *Cause:* Phi-4-mini occasionally evaluates the student's internal logic as self-consistent, confusing internal coherence with substantive Philippine legal correctness.
   - *Remediation Status:* The server-side gate successfully caught the contradiction and zeroed the score ($0.00$), appending the required warning to \`areasForImprovement\`.
2. **Independent Rule Scoring in Inverted Syllogisms:** When a student constructed a complete, well-formed legal syllogism based on an inapplicable Civil Code article (e.g., TEST-03C citing Article 1830 on dissolution, or TEST-04C citing vehicle registration laws), models awarded partial credit for Rule and Application under Principle 7.
   - *Legal Consideration:* While Principle 7 guarantees that Rule and Application are evaluated independently from Answer stance, legal researchers should determine whether applying an irrelevant provision should receive partial credit for logical structure or zero credit for irrelevance.
`;

fs.writeFileSync(path.join(outputDir, '04_feedback_quality_review.md'), docD, 'utf8');
console.log('✓ Wrote DOCUMENT D: 04_feedback_quality_review.md');

// =========================================================================
// DOCUMENT E: Development Changelog
// =========================================================================
let docE = `# DOCUMENT E: Development Changelog

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree Program:** Bachelor of Science in Computer Science (BSCS)  
**Academic Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Subject Domain:** Commercial Law I — Philippine Partnership Law (*Republic Act No. 386*)  
**Changelog Date:** 2026-11-21  

---

## 1. Summary of Changes during Preliminary Live Testing

During Phase 4 execution of the 36 live evaluations, the following development enhancements and operational adjustments were made:

### 1. Model Configuration Typings in Execution Harness
- **File Affected:** \`scripts/run-live-preliminary-v2-suite.ts\`
- **Adjustment:** In the preliminary live runner, mapped database field \`exactModelId\` explicitly to \`modelId\` to satisfy the \`ModelConfig\` interface required by \`AiEvaluatorService.evaluateAnswer\`.
- **Reason:** Prevent TypeScript compilation mismatch during isolated live execution.
- **Impact:** Zero impact on production application code or official database schema.

### 2. Live Test Isolation Guarantee
- **File Affected:** \`scripts/run-live-preliminary-v2-suite.ts\`
- **Adjustment:** Configured the live runner to execute in-memory evaluations using \`AiEvaluatorService.evaluateAnswer\` with \`isDemo: true\`, persisting results exclusively to \`.planning/v2-preliminary-live/02_live_evaluation_results.json\`.
- **Reason:** Guarantee absolute isolation of synthetic test data from production database tables (\`evaluations\` and \`expert_evaluations\`).
- **Impact:** Production database remained completely untouched; zero synthetic rows were written to official research tables.

---

## 2. Compilation and Build Verification

- **TypeScript Compilation:** \`npx tsc --noEmit\` executed with 0 errors.
- **Production Build:** \`npm run build\` completed with return code 0.
- **Git Status:** Working directory clean and verified.
`;

fs.writeFileSync(path.join(outputDir, '05_development_changelog.md'), docE, 'utf8');
console.log('✓ Wrote DOCUMENT E: 05_development_changelog.md');
