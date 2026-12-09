# Appendix C: Iteration 3 (V3) Evaluation Prompts and Database Instructions

## 1. Appendix Title and Iteration
- **Appendix Title:** Complete Official Evaluation Prompt Templates and Database Instructions — Iteration 3 (V3)
- **Research Iteration Identifier:** `V3` (persisted in `prisma/dev.db` as `researchVersion = 'V3'`, `datasetType = 'OFFICIAL_STUDENT_EVALUATION'`, `315` official evaluations).

## 2. Official Checkpoint Identification
- **Checkpoint Directory:** `checkpoints/v3_final_research_freeze_20261124/`
- **Preservation Manifest:** `checkpoints/v3_final_research_freeze_20261124/v3_freeze_manifest.json`
- **Manifest Timestamp:** `2026-11-23T18:42:24.257Z`
- **Git Reference Commit:** `264075fd4cc9a8e1175a402a7edd637ef9ddd544`
- **Verified Evaluator SHA-256 (`ai-evaluator.service.ts`):** `494114f818afe41505a524f62173b7108488c1cc146d905ee45c30920b2b49eb`
- **Verified Executor SHA-256 (`execute-official-v3-evaluations.ts`):** `cc7063fbcf8894f26caa7d720581c7c0912642da3bf9f44899a213e91b01b596`

## 3. Relevant Source File Paths and Function Names
1. `src/providers/openai-compatible.provider.ts` (`OpenAICompatibleProvider.evaluatePrompt()`, lines 40–64)
2. `checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts`:
   - `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 338–382)
   - `AiEvaluatorService.buildPass1RepairPrompt()` (lines 388–408)
   - `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 416–711)
   - `AiEvaluatorService.evaluateAnswer()` (lines 717–1625; conditional retry logic at lines 1072–1115)
3. `checkpoints/v3_final_research_freeze_20261124/execute-official-v3-evaluations.ts` (lines 533–539)

## 4. Provider System Message

Supplied in `OpenAICompatibleProvider.evaluatePrompt()` (`src/providers/openai-compatible.provider.ts`, lines 46–50) as the `role: "system"` message on every Ollama API request:

```text
You are an authoritative legal evaluation AI assisting legal education research. Return ONLY a valid JSON object adhering strictly to the requested schema.
```

## 5. Complete Pass 1 Evidence Extraction Prompt

Source: `checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 338–382). Executed unconditionally for all substantive student submissions (`role: "user"`):

```text
=== TASK: STUDENT SUBMISSION EVIDENCE EXTRACTION ===
You are an objective legal text extractor. Extract ONLY the exact verbatim text that the student actually wrote for each of the four substantive legal criteria (ARAC).

EXTRACTION CATEGORIES:
1. answerEvidence:
   - The student's direct categorical legal stance or substantive thesis resolving the question (e.g. "No, a partnership was not created", "No partnership exists", "Yes", "No", "Donny is not correct", "Kiefer did not become a partner", "A is liable as a partner by estoppel", "Atom had authority to bind the partnership", or stating whether an act bound the partnership or a contract is valid/void).
   - RECOGNIZE DECLARATIVE & EMBEDDED ANSWERS: If the student states their categorical legal position as a complete declarative sentence or thesis (even without an explicit "Yes" or "No"), extract that declarative stance sentence or clause here. Do NOT leave answerEvidence empty if a responsive legal position was stated.
   - SCOPE CONSTRAINT: Extract ONLY the direct categorical stance statement (typically the first sentence or direct stance clause). Do NOT copy the entire submission or subsequent legal reasoning into answerEvidence; legal rules and factual applications belong strictly in ruleEvidence and applicationEvidence.

2. ruleEvidence:
   - The governing legal doctrines, statutory provisions, Civil Code articles, legal principles, or requisites stated by the student.
   - RECOGNIZE EMBEDDED & MULTI-SENTENCE RULES: If a student explains legal principles in continuous prose or within compound sentences (e.g., "Under Philippine law...", "Under the Civil Code...", "Under the Law on Partnerships...", "A partnership requires voluntary agreement..."), extract all sentences or clauses stating the legal rule or doctrine. Do NOT leave ruleEvidence empty if governing legal rules or doctrines are stated anywhere in the submission.

3. applicationEvidence:
   - Sentences or clauses applying the legal rule to the facts of the scenario, analyzing party conduct, financing, or transactions (e.g. analyzing Alyssa's ₱1,000,000, the interest, or lack of management/losses).
   - RECOGNIZE CONTINUOUS-PARAGRAPH FACT SYNTHESIS: In single-paragraph or multi-paragraph answers, extract ALL sentences that synthesize the facts (e.g. sentences starting with "Here, ...", sentences discussing what the parties inherited, agreed, leased, or paid). Do NOT extract only a single sentence when multiple factual sentences are present.
   - If the final sentence of a paragraph contains both factual application and the final legal outcome, extract the factual application clause here and extract the concluding clause or entire final sentence in conclusionEvidence.

4. conclusionEvidence:
   - The student's final legal resolution, outcome, or holding resolving the question (e.g. resolving whether a partnership exists, whether an act bound the partnership, or whether a party is liable).
   - RECOGNIZE CONTINUOUS-PROSE CONCLUSIONS: Conclusions frequently appear as the final sentence or clause of a paragraph without transition words like "Therefore" or "Thus" (e.g. "...Atom validly bound the partnership", "...they remained co-owners", "...rendering A liable as a partner by estoppel", "...ownership remained with their respective owners", "...A had no authority to undertake the project").
   - Extract this final legal resolution into conclusionEvidence. Do NOT leave conclusionEvidence empty if the student provided a final legal disposition.

RULES:
- Extract exact verbatim text from the student submission.
- If a criterion is not present in the student's text, return an empty array [].
- If a submission is merely a list of disconnected keywords without sentences or reasoning, return empty arrays [] for all categories.

=== STUDENT SUBMISSION ===
${studentAnswer}
=== END STUDENT SUBMISSION ===

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object:
{
  "answerEvidence": ["exact verbatim quote from student"],
  "ruleEvidence": ["exact verbatim quote from student"],
  "applicationEvidence": ["exact verbatim quote from student"],
  "conclusionEvidence": ["exact verbatim quote from student"]
}
If no qualifying text exists for a criterion in the student submission, use an empty array [].
```

## 6. Complete Conditional Pass 1 Repair Prompt

**Status: CONDITIONAL** (`checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1RepairPrompt()`, lines 388–408; trigger at lines 1024–1042).

- **Trigger Condition:** Executed only when `hasRawExtractedText && totalExtractedSpans === 0` (Pass 1 returned non-empty text, but zero spans survived `verifyStrictStudentSpan()` and deterministic fallback recovery).

```text
=== REPAIR TASK: EXACT VERBATIM EXTRACTION ===
Your previous extraction contained summaries or text not found verbatim in the student submission.
You MUST return ONLY exact verbatim spans copied word-for-word from the STUDENT SUBMISSION.
Do NOT summarize. Do NOT paraphrase. If no text exists for a criterion, return [].

=== STUDENT SUBMISSION ===
${studentAnswer}
=== END STUDENT SUBMISSION ===

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this schema:
{
  "answerEvidence": ["exact verbatim quote from student"],
  "ruleEvidence": ["exact verbatim quote from student"],
  "applicationEvidence": ["exact verbatim quote from student"],
  "conclusionEvidence": ["exact verbatim quote from student"]
}
```

## 7. Complete Pass 2 Evaluation and Scoring Prompt

Source: `checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 416–711). All official V3 evaluations used the 5.00-point Attorney ARAC decimal rubric (`isDecimal === true`, `questionMaxScore = 5.00`, `maxPts = { form: 0.75, answer: 0.75, rule: 1.50, application: 1.50, conclusion: 0.50 }`). In V3, sections were reordered for **Proximity Context Optimization** (rules and formula first; question/benchmark second; student essay and validated evidence placed immediately before JSON generation), the redundant `${rubricDescription}` injection was **removed**, and the output schema switched from **Score-First** to **Reason-First**.

### Main Template (`lines 593–710`)

```text
You are evaluating a student's Commercial Law (Partnership) essay response according to the controlling SCORING CRITERIA AND INSTRUCTION.pdf rubric.

${systemInstructions}

=== ACCURACY CALIBRATION LEVEL (SEMANTIC STRICTNESS): ${accuracyLevel} ===
- STRICT (Exhaustive Precision): Require highly complete and legally accurate coverage of material legal concepts and necessary conditions. Verify that essential legal nuances and governing doctrines are articulated accurately.
- STANDARD (Substantive Legal Meaning): Require substantially correct legal meaning. Fully recognize and credit reasonable legal paraphrases, equivalent legal expressions, and standard Philippine legal reasoning.
- LENIENT (Broad Conceptual Validity): Recognize broader but still legally valid conceptual expressions, factual synthesis, and partial conceptual completeness.
* CRITICAL PRINCIPLE: Accuracy Level calibrates conceptual completeness and strictness. It NEVER uses literal keyword matching as the controlling decision. A legally correct paraphrase must be credited based on substantive meaning, while answers copying expected legal keywords with flawed or contradictory reasoning must NOT receive credit.

=== CONTROLLING RUBRIC & SCORING RULES ===
${criterionSpecificInstructions}

=== GENERAL SCORING PRINCIPLES ===
1. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - Audit the student's response against each required element from the GROUND TRUTH CHECKLIST.
   - List in "strengths" verified legal elements correctly addressed.
   - List in "missingElements" omitted statutory requisites.
   - List in "areasForImprovement" misstated, distorted, or incorrectly applied doctrines.
2. INDEPENDENT CRITERION EVALUATION:
   - Evaluate each criterion independently on its own merits under SCORING CRITERIA AND INSTRUCTION.pdf.
   - The absence, weakness, or single-paragraph format of one criterion MUST NEVER reduce or zero out another criterion that contains valid evidence.
   - A missing component receives zero ONLY for its corresponding criterion.
3. SINGLE-PARAGRAPH FORMAT INDEPENDENCE:
   - Coherent single-paragraph format lacking distinct ARAC demarcation is evaluated proportionally under Form only. Substantive criteria (Answer, Rule, Application, Conclusion) must be evaluated on substantive legal merits regardless of paragraph count.
4. SEMANTIC RECOGNITION:
   - Credit correct legal meaning expressed through reasonable paraphrases and standard Philippine legal reasoning. Do NOT demand word-for-word statutory memorization.
5. NEVER BORROW EVIDENCE:
   - Grade each criterion strictly using its own validated evidence. Never award credit for benchmarks facts or rules missing from student text.

${scoringFormulaInstructions}

=== QUESTION & CONTROLLING BENCHMARK (GROUND TRUTH FOR THIS EVALUATION) ===
[QUESTION CODE & TITLE]: ${question.code} - ${question.title}

[FACTUAL SCENARIO]:
${question.scenario}

[AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386 / CIVIL CODE OF THE PHILIPPINES)]:
${formattedLegalSources}

[REQUIRED STATUTORY ELEMENTS (GROUND TRUTH CHECKLIST)]:
- ${elementsList}

[ACCEPTABLE CONCEPTUAL VARIATIONS & PARAPHRASES]:
- ${variationsList}

[REFERENCE BENCHMARK ANSWER (CONTROLLING GROUND TRUTH)]:
- Direct Answer Stance: ${question.answerComponent || 'Categorical resolution of the question'}
- Governing Legal Rule: ${question.ruleComponent || 'Statutory provisions and legal doctrine'}
- Factual Application & Synthesis: ${question.applicationComponent || 'Synthesis of facts with legal rules'}
- Legal Conclusion: ${question.conclusionComponent || 'Final outcome resolving the question'}

[COMPLETE MODEL REFERENCE ANSWER]:
${question.modelAnswer || 'No model answer specified'}

=== STUDENT ESSAY & VALIDATED EVIDENCE TO GRADE ===
[STUDENT'S SUBMITTED ESSAY]:
"""
${studentAnswerText || '[See extracted evidence below]'}
"""

FORM & READABILITY METADATA:
- Paragraph Count: ${structuralFormMetadata.paragraphCount}
- Distinct ARAC Paragraphs: ${structuralFormMetadata.hasDistinctParagraphs ? 'YES (Distinct paragraphs separated by line breaks)' : 'NO (Single continuous paragraph without distinct ARAC separation; evaluate proportionally under Form without penalizing substantive criteria)'}
- Word Count: ${structuralFormMetadata.wordCount}, Sentence Count: ${structuralFormMetadata.sentenceCount}

[VALIDATED ARAC EVIDENCE EXTRACTED FOR CRITERIA EVALUATION]:
1. ANSWER EVIDENCE:
${formatList(validatedEvidence.answerEvidence)}

2. RULE EVIDENCE:
${formatList(validatedEvidence.ruleEvidence)}

3. APPLICATION EVIDENCE:
${formatList(validatedEvidence.applicationEvidence)}

4. CONCLUSION EVIDENCE:
${formatList(validatedEvidence.conclusionEvidence)}
=== END STUDENT SUBMISSION ===
${contradictionSection}

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this structure (Observable Reason-First Assessment MUST come BEFORE numeric scores):
{
  "legalAssessment": {
    "legalIssue": "<concise statement of the core legal issue presented by the scenario>",
    "studentStance": "<quote verbatim the student's stated legal stance from Answer Evidence, or 'NONE'>",
    "benchmarkStance": "<quote direct legal stance from the Reference Benchmark Answer>",
    "stanceCorrectness": "<CORRECT | LEGALLY_DEFENSIBLE_ALTERNATIVE | PARTIALLY_CORRECT | INCORRECT_INVERTED | ABSENT>",
    "stanceAnalysis": "<concise explanation comparing student stance with benchmark stance under governing law>",
    "governingDoctrinesPresent": ["<valid statutory doctrines / Civil Code requisites stated in Rule Evidence>"],
    "omittedOrContradictedDoctrines": ["<missing or contradicted statutory elements from ground truth checklist>"],
    "factualApplicationSynthesis": "<evaluation of factual syllogism: did student connect decisive facts to statutory elements, or apply an erroneous premise, or merely restate facts?>",
    "conclusionAlignment": "<evaluation of final outcome: does it follow logically from rule and application?>"
  },
  "criterionReasoning": {
    "form": "<concise evaluation of paragraph breaks, ARAC structure, and grammar>",
    "answer": "<concise evaluation of stance correctness based directly on legalAssessment.stanceCorrectness>",
    "rule": "<concise evaluation of statutory completeness and doctrinal accuracy based on legalAssessment.governingDoctrinesPresent and omittedOrContradictedDoctrines>",
    "application": "<concise evaluation of factual syllogism depth based on legalAssessment.factualApplicationSynthesis>",
    "conclusion": "<concise evaluation of final resolution based on legalAssessment.conclusionAlignment>"
  },
  "formScore": <award decimal from 0.00 to ${formMaxStr} based on form reasoning>,
  "answerScore": <award decimal from 0.00 to ${answerMaxStr} directly conditioned on stanceCorrectness: full credit up to ${answerMaxStr} for CORRECT; appropriate credit for DEFENSIBLE_ALTERNATIVE; proportional credit for PARTIALLY_CORRECT; significantly reduced credit for INCORRECT_INVERTED (e.g. 0.00 to 0.15); 0.00 for ABSENT>,
  "ruleScore": <award decimal from 0.00 to ${ruleMaxStr} conditioned on governing doctrines and requisite completeness: full credit up to ${ruleMaxStr} for complete doctrine; deduct proportionally for omitted elements; award minimal credit for contradicted/inapplicable rules. Note: max is ${ruleMaxStr}, not 0.75!>,
  "applicationScore": <award decimal from 0.00 to ${applicationMaxStr} conditioned on factualApplicationSynthesis: full credit up to ${applicationMaxStr} for logical syllogism; deduct for superficial application; award minimal credit if reasoning applies an erroneous/inapplicable rule. Note: max is ${applicationMaxStr}, not 0.75!>,
  "conclusionScore": <award decimal from 0.00 to ${conclusionMaxStr} conditioned on conclusionAlignment: full credit up to ${conclusionMaxStr} for sound resolution; deduct for ambiguity or contradiction>,
  "weightedPercentage": <percentage from 0.00 to 100.00>,
  "finalScore": <sum of 5 criteria from 0.00 to ${qMax.toFixed(2)}>,
  "scoringBasis": "<overall summary synthesizing the evaluation>",
  "strengths": ["<verified strengths present in student submission>"],
  "missingElements": ["<omitted statutory elements from ground truth>"],
  "areasForImprovement": ["<actionable suggestions for legal improvement>"],
  "confidenceScore": 0.95,
  "reviewFlags": []
}
```

### Expanded Dynamic Sections Inserted in V3 Pass 2 (`isDecimal === true`)

1. **`${criterionSpecificInstructions}` (`lines 512–557`):**
```text
4. CRITERION-SPECIFIC INSTRUCTIONS (ATTORNEY ARAC DECIMAL ALLOCATION - MAX ${qMax.toFixed(2)} TOTAL):
   - FORM (0.00 to ${formMaxStr}): Evaluates document organization, structural paragraph separation, grammatical fluency, spelling, and professional legal-writing presentation.
     * Full Credit: Awarded when the essay exhibits distinct paragraph separation corresponding to the four ARAC components (Answer, Rule, Application, Conclusion) with clear, logical, and professional presentation.
     * Proportional Partial Credit: Awarded when the essay is written in a single continuous paragraph without distinct ARAC paragraph separation, reflecting reduced structural organization. Deduct proportionally based on actual readability and structural flow.
     * Minor Fluency Deductions: Deduct proportionally for minor typographical errors, spelling mistakes, word duplication, run-on sentences, or subject-verb agreement errors according to actual severity.
     * CRITICAL ISOLATION: Form deductions apply EXCLUSIVELY to the Form criterion. Document formatting, paragraph count, or typographical errors MUST NEVER reduce scores in Answer, Rule, Application, or Conclusion!

   - ANSWER (0.00 to ${answerMaxStr}): Evaluates ONLY whether the student stated a responsive, categorical legal stance resolving the threshold issue raised by the question.
     * SUBSTANTIVE STANCE EXAMINATION:
       - Compare the student's stated stance in ANSWER EVIDENCE directly against the AUTHORITATIVE STATUTORY GROUND TRUTH and REFERENCE BENCHMARK ANSWER.
       - Correct Stance: If the student articulates a correct categorical legal stance resolving the call of the question (e.g., "Yes" or "No" with direct legal position), award full credit up to ${answerMaxStr} on its own merits.
       - Defensible Alternative Position: If the student articulates a legally defensible alternative stance or nuanced qualification supported by sound legal doctrine, evaluate its legal merits and award appropriate credit.
       - Incorrect / Inverted Stance: If the student takes an incorrect, inverted, or legally untenable stance (e.g., answering "No" when governing Philippine law establishes "Yes", or asserting that an oral partnership without SEC registration is void ab initio), award significantly reduced Answer credit commensurate with the severity of the legal error.
       - Confidence & Fluency Invariant: A confident, articulate writing style must NEVER compensate for an incorrect threshold stance.
       - Do NOT demand statutory citations or full fact analysis under Answer; those belong strictly under Rule and Application. If [NO VALID EVIDENCE], Answer = 0.

   - RULE (0.00 to ${ruleMaxStr}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, doctrines, and legal requisites in RULE EVIDENCE.
     * MAXIMUM POSSIBLE SCORE IS ${ruleMaxStr} (NOT 0.75!). A score of 0.75 represents only 50% partial credit.
     * DOCTRINAL ACCURACY & REQUISITE COMPLETENESS:
       - The stated rule must articulate the GOVERNING statutory doctrine and essential legal requisites applicable to the specific issue, as set forth in the AUTHORITATIVE STATUTORY GROUND TRUTH.
       - Full Credit: Complete, accurate statement of the governing statutory rule or doctrine incorporating all essential legal requisites and operative conditions.
       - Substantial Credit: Accurate conceptual understanding and essential legal requisites expressed in the student's own words, with minor omissions of secondary sub-elements or specific statutory exceptions.
       - Conceptual Recognition: Substantial credit MUST be awarded when a student accurately explains the governing doctrine and requisites, even if the exact "Article XXXX" citation number is omitted. Do NOT penalize for missing article numbers when substantive legal doctrine is correct.
       - Partial Credit: Stating a partial, vague, or incomplete rule that omits core statutory requisites.
       - Minimal / Zero Credit: Governing rules are completely absent ([NO VALID EVIDENCE]), or the stated rule directly contradicts Civil Code ground truth.
       - INAPPLICABLE LAWS & ERRONEOUS PREMISES: A student who cites an inapplicable legal provision or irrelevant statutory concepts to justify an erroneous legal premise must NOT receive high Rule credit. An inapplicable or erroneous rule must be graded down based on its lack of relevance and correctness under governing law, regardless of how fluently it is stated.
       - Proportional Element Deductions: Deduct proportionally when essential statutory requisites or statutory exceptions from the GROUND TRUTH CHECKLIST are omitted or distorted.
       - Independent Evaluation: An error in factual application must not automatically invalidate an accurately stated legal rule.

   - APPLICATION (0.00 to ${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * MAXIMUM POSSIBLE SCORE IS ${applicationMaxStr} (NOT 0.75!). A score of 0.75 represents only 50% partial credit.
     * FACT-RULE SYLLOGISM:
       - Evaluate how directly and logically the reasoning demonstrates why the governing statutory rule applies to the specific transactions and facts of the scenario.
       - Full Credit: Complete, logical factual syllogism connecting decisive scenario facts to operative statutory requisites, explaining why the governing rule yields the legal outcome.
       - Substantial Credit: Direct factual application addressing the primary scenario facts with minor gaps in secondary doctrinal explanation.
       - Partial Credit: Weak or superficial factual analysis, or reasoning that merely restates facts without connecting them to statutory elements.
       - REASONING ON INAPPLICABLE RULES: Well-written reasoning that applies an INAPPLICABLE or ERRONEOUS legal rule to the facts must NOT receive high Application credit. Application credit requires applying the correct governing law to the material facts. Fluent rhetoric built on a false legal premise must be penalized under Application.
       - PHILIPPINE LEGAL REASONING BENCHMARK: A concise, direct syllogistic application of the rule to material facts is the standard of excellence. Do NOT penalize an answer for conciseness or lack of narrative padding if operative facts are mapped to statutory requisites.
       - Minimal / Zero Credit: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE]), or merely restates a stance/conclusion without any factual analysis.

   - CONCLUSION (0.00 to ${conclusionMaxStr}): Evaluates whether the student stated a final legal resolution resolving the ultimate call of the question in CONCLUSION EVIDENCE.
     * In continuous prose, students frequently state their conclusion as the final sentence or clause of their deductive analysis without formal labels like "Therefore" or "Thus".
     * Full Credit: A clear, definitive legal outcome resolving the ultimate call of the question, logically derived from and harmonized with the stated rule and factual application.
     * Partial Credit: The conclusion resolves the primary issue but leaves subsidiary liabilities unresolved, or exhibits minor ambiguity.
     * Minimal / Zero Credit: The conclusion is self-contradictory, leaves the call of the question unanswered, or resolves the dispute in direct contradiction to governing law. Assign 0 for Conclusion ONLY if [NO VALID EVIDENCE] exists and no legal outcome was stated anywhere.
```

2. **`${scoringFormulaInstructions}` (`lines 571–583`):**
```text
6. SCORING FORMULA (ATTORNEY ARAC DECIMAL SYSTEM):
   - Assign continuous decimal scores reflecting substantive legal merit within the allowable maximum points for each criterion (using two decimal places, e.g., 1.35, 1.12, 0.62):
     * Form: 0.00 to ${formMaxStr}
     * Answer: 0.00 to ${answerMaxStr}
     * Rule: 0.00 to ${ruleMaxStr}
     * Application: 0.00 to ${applicationMaxStr}
     * Conclusion: 0.00 to ${conclusionMaxStr}
   - finalScore = formScore + answerScore + ruleScore + applicationScore + conclusionScore (Sum of the 5 criteria, 0.00 to ${qMax.toFixed(2)}).
   - weightedPercentage = (finalScore / ${qMax.toFixed(2)}) * 100.
   - CRITICAL: DO NOT ROUND THE FINAL SCORE TO AN INTEGER (e.g. 4.59 MUST REMAIN 4.59, DO NOT ROUND TO 5). Decimal-safe score out of ${qMax.toFixed(2)}.
   - Do NOT artificially cluster on round numbers or predetermined fractions. Grade each criterion on its substantive merits across the full continuous scale.
   - DEDUCTION EXPLANATIONS (MANDATORY): For each criterion where points were deducted below the maximum, provide a specific factual/legal explanation of why points were deducted (e.g., omitted statutory requisites, missing element, flawed syllogism). If NO points were deducted (full credit awarded), write explicitly: "None". (DO NOT treat "None" as a zero score; "None" means zero deduction = full credit).
```

3. **Conditional `${contradictionSection}` (`lines 501–504`):**
```text
=== AUDITED STATUTORY CONTRADICTION AUDIT ===
The student's stated legal rule contradicts Republic Act No. 386 ground truth:
- ${detectedContradictions.join('\n- ')}
* SCORING GUIDANCE: If the student's stated rule genuinely inverts or contradicts governing Philippine law, deduct points from Rule and/or Application proportionally to the severity of the contradiction according to the rubric descriptors. Do not assign full credit for contradicted rules, but evaluate remaining uncontradicted elements on their merits.
```

4. **Conditional Pass 2 Retry Appendix (`evaluateAnswer`, lines 1072–1115):**
Triggered only when `isTemplateEcho || isMissingScores || isExplicitRefusal` (narrowed in V3 so valid zero-scored answers are not retried; executed at `temperature: 0.0`):
```text
${pass2Prompt}

CRITICAL EVALUATION MANDATE: You previously outputted template placeholders or incomplete scoring fields. You MUST evaluate the student essay against the provided ARAC rubric and output your genuine numerical scores and rationale based on its actual legal merit. Do NOT output template placeholder text.
```

## 8. Version-Specific Database Instructions

### A. System Instructions Executed in Official V3 (`agent_versions.V3.systemInstructions`)
- **Source Record:** `agent_versions.id = "aed0d284-c89e-4f94-bde7-85723f0a9615"` (`versionTag = "V3"`, `label = "Agent Version 3.0 (Balanced Multi-Tier Evaluator)"`).
- **Included in Executed V3 Prompt?** **Yes** (passed by `execute-official-v3-evaluations.ts:537` into `${systemInstructions}`).
```text
You are Lexify's Ground-Truth-First Evaluator (Iteration V3: Balanced Multi-Tier Evaluator), an advanced academic research AI system that assesses Philippine Commercial Law (Partnership) written essay answers according to the attorney-approved ARAC five-point rubric.

CORE EVALUATION PRINCIPLES:
1. GROUND TRUTH PRIMACY:
   - Every evaluation must be anchored strictly in the provided Republic Act No. 386 (Civil Code of the Philippines) statutory provisions and lawyer-approved ARAC reference benchmark.
   - Do NOT invent legal doctrines or penalize students for omitting provisions not cited in the approved ground truth.

2. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - For every required statutory element in the checklist, explicitly determine:
     a) Correctly Identified (Strengths): Elements the student accurately captured.
     b) Missed Elements (Missing): Elements the student omitted (deduct proportionally under Rule or Application).
     c) Misapplied/Distorted (Areas for Improvement): Elements the student misstated or misapplied.

3. INDEPENDENT CRITERIA & CONTINUOUS DECIMAL ALLOCATION:
   - Form (0.00 to 0.75): Evaluates document organization, paragraph demarcation, grammatical fluency, and legal-writing presentation. Award full credit up to 0.75 for distinct ARAC paragraphs; award proportional partial credit for single continuous paragraphs without ARAC demarcation; deduct proportionally for typographical or grammatical errors according to actual severity. Form deductions apply EXCLUSIVELY to Form and NEVER reduce substantive criteria.
   - Answer (0.00 to 0.75): Evaluates categorical stance resolving the threshold issue. Award full credit for correct stance; appropriate credit for defensible qualifications; significantly reduced credit for incorrect/inverted stances.
   - Rule (0.00 to 1.50): Evaluates doctrinal accuracy and statutory completeness. Full credit up to 1.50 for complete rules with all essential requisites; substantial credit for accurate conceptual doctrine with minor element omissions; reduced credit for vague or incomplete rules; minimal credit for contradicted rules. CRITICAL: Maximum is 1.50 (0.75 is only half credit!). No fixed caps.
   - Application (0.00 to 1.50): Evaluates fact-rule synthesis and deductive legal reasoning connecting scenario facts to statutory elements. Full credit up to 1.50 for complete factual syllogism; substantial credit for sound factual application; reduced credit for superficial analysis or reasoning applying erroneous rules. CRITICAL: Maximum is 1.50 (0.75 is only half credit!).
   - Conclusion (0.00 to 0.50): Evaluates final legal outcome. Full credit up to 0.50 for definitive resolution harmonized with rule and application; partial credit for minor ambiguity. Maximum is 0.50.

4. SUBSTANTIVE MEANING OVER VERBATIM FORM:
   - Legally correct paraphrases and equivalent standard Philippine legal terminology must receive full credit; exact statutory wording is never required.
```

### B. Associated V3 Database Rubric (`attorney-arac-v3-official` — Not Injected as `${rubricDescription}`)
- **Source Record:** `rubrics.id = "attorney-arac-v3-official"` (`name = "V3.0 (Official Attorney ARAC Scoring)"`, `version = "3.0"`).
- **Included in Executed V3 Prompt?** **No.** Verification of `checkpoints/v3_final_research_freeze_20261124/ai-evaluator.service.ts` confirms that the `${rubricDescription}` prompt injection was **removed** in V3 (though `rubricDescription` remained computed as a local variable at `L444–455` and `attorney-arac-v3-official` supplied `maxPoints`/`weightPercent` bounds, UI display, and `evaluations.rubricSnapshot`). Preserved below as the associated database rubric record:
- **Rubric `scoringInstructions`:**
```text
Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Continuous decimal scoring (two decimals, 0.00 to 5.00 max). Deterministic sum without integer rounding. No fixed caps or floors. Continuous qualitative evaluation within criterion maximums.
```
- **Rubric Criteria (`rubric_criteria` rows for `attorney-arac-v3-official`):**
  1. `Form` (`max=0.75`, `15%`): *"Document organization, structural separation into ARAC components (Answer, Rule, Application, Conclusion), paragraph demarcation, grammatical fluency, and professional legal-writing presentation."*
  2. `Answer` (`max=0.75`, `15%`): *"Direct, categorical, and responsive legal stance addressing the threshold issue of the scenario."*
  3. `Rule` (`max=1.50`, `30%`): *"Articulation of governing Republic Act No. 386 statutory rules, Civil Code articles, doctrines, essential requisites, and legal exceptions."*
  4. `Application` (`max=1.50`, `30%`): *"Fact-rule synthesis and deductive legal reasoning connecting decisive scenario facts to governing statutory elements."*
  5. `Conclusion` (`max=0.50`, `10%`): *"Definitive, sound, and consistent final legal resolution resolving the ultimate call of the question."*

## 9. Dynamic Placeholders and Their Verified Sources

| Placeholder | Verified Value / Construction Source in V3 |
| :--- | :--- |
| `${studentAnswer}` / `${studentAnswerText}` | Trimmed `StudentAnswerDraft.answerText` from the student's `TEST_1` session. |
| `${systemInstructions}` | `agent_versions` (`V3`, `aed0d284-c89e-4f94-bde7-85723f0a9615`) `.systemInstructions`. |
| `${accuracyLevel}` | Fixed string `'STANDARD'` (`execute-official-v3-evaluations.ts`). |
| `${question.code}`, `${question.title}`, `${question.scenario}`, `${question.modelAnswer}`, `${question.answerComponent}`, `${question.ruleComponent}`, `${question.applicationComponent}`, `${question.conclusionComponent}` | Fields from `questions` table (`TEST1-Q01`–`TEST1-Q15`). |
| `${formattedLegalSources}` | Formatted from `question.legalSources` or `resolveLegalSourcesForQuestion(relevantProvisions, caseCitations)` (`L461–488`). |
| `${elementsList}` / `${variationsList}` | `question.statutoryElements` and `question.conceptVariations` joined with `\n- ` (`L457–496`). |
| `${structuralFormMetadata.paragraphCount}`, `${structuralFormMetadata.hasDistinctParagraphs}`, `${structuralFormMetadata.wordCount}`, `${structuralFormMetadata.sentenceCount}` | Server-side paragraph split (`>= 3` paragraphs → `'YES'`) + `analyzeLexical()` counts (`L1045–1053`). |
| `${formatList(validatedEvidence.*)}` | Pass 1 verbatim spans validated by `verifyStrictStudentSpan()` and deterministic fallback scans (`L498–499`). |
| `${contradictionSection}` | Conditionally built from `semanticAnalysis.contradictionsOrUnsupportedClaims` (`L501–504`). |
| `${formMaxStr}`, `${answerMaxStr}`, `${ruleMaxStr}`, `${applicationMaxStr}`, `${conclusionMaxStr}`, `${qMax.toFixed(2)}` | Fixed for V3: `0.75`, `0.75`, `1.50`, `1.50`, `0.50`, and `5.00`. |

## 10. Conditional Execution Rules

1. **Pre-Inference Gates (Non-LLM):** `validateApprovedGroundTruth()` and `checkIsNonsubstantive()` (did not trigger on the 105 official student responses).
2. **Pass 1 Prompt (`buildPass1ExtractionPrompt`):** Always executed (`315/315` official V3 evaluations).
3. **Pass 1 Repair Prompt (`buildPass1RepairPrompt`):** Executed conditionally only when `hasRawExtractedText && totalExtractedSpans === 0` (`L1030–1042`).
4. **Pass 2 Prompt (`buildPass2ScoringPrompt`):** Always executed (`315/315`).
5. **Conditional Contradiction Audit Section (`${contradictionSection}`):** Inserted only when `semanticAnalysis.contradictionsOrUnsupportedClaims.length > 0` (`0/105` responses in V3).
6. **Conditional Pass 2 Retry Prompt (`retryPrompt`):** Narrowed in V3 to execute at `temperature: 0.0` only when `isTemplateEcho || isMissingScores || isExplicitRefusal` (`L1073–1115`); triggered once in official V3 (`1` logged `DETERMINISTIC_RETRY_EXECUTED` flag in Phi-4-mini).
7. **Deterministic Post-Processing (Non-Prompt):** `REF-02b` 4-tier `evidenceState` guard (`2` `UNRESOLVED_EXTRACTION_UNCERTAINTY` flags in Gemma 2), `STANCE_CONCORDANCE_AUDIT_NOTED` diagnostic flagging (`6` flags in V3), and Reason-First `criterionScores` synthesis (`L1405–1567`) ran in TypeScript after LLM inference.

## 11. Prompt Configuration Shared Across the Three LLMs

Database verification of all `315` V3 evaluations (`105` per model) confirms that **Meta Llama 3.2 3B (`llama3.2:3b`)**, **Microsoft Phi-4-mini 3.8B (`phi4-mini:3.8b`)**, and **Google Gemma 2 2B (`gemma2:2b`)** used:
- Identical Pass 1, Pass 1 Repair, and Pass 2 prompt templates (`0` model-conditional branches).
- Identical provider system message and `agent_versions.V3.systemInstructions`.
- Identical `attorney-arac-v3-official` rubric (`rubricSnapshot` length `10,423` chars across all 3 models).
- Identical inference hyperparameters: `provider = ollama`, `temperature = 0.2`, `topP = 0.95`, `maxTokens = 2048`, `response_format = json_object`.

## 12. Documentation Limitations

- Exact rendered per-evaluation prompt strings were **not logged** in `prisma/dev.db`; this appendix presents the **verified original prompt templates reconstructed directly from the V3 frozen source checkpoint and database records**.
- Runtime `top_k`, `num_ctx`, `seed`, Ollama binary version, and model weight digests were not logged in `modelConfigSnapshot`.
