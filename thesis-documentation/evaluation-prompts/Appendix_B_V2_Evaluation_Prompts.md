# Appendix B: Iteration 2 (V2) Evaluation Prompts and Database Instructions

## 1. Appendix Title and Iteration
- **Appendix Title:** Complete Official Evaluation Prompt Templates and Database Instructions — Iteration 2 (V2)
- **Research Iteration Identifier:** `V2` (persisted in `prisma/dev.db` as `researchVersion = 'V2'`, `datasetType = 'OFFICIAL_STUDENT_EVALUATION'`, `315` official evaluations).

## 2. Official Checkpoint Identification
- **Checkpoint Directory:** `checkpoints/v2_final_research_freeze_20261122_reconciled/`
- **Preservation Manifest:** `checkpoints/v2_final_research_freeze_20261122_reconciled/manifest.json`
- **Manifest Timestamp:** `2026-11-21T20:08:22.899Z`
- **Git Reference Commit:** `264075fd4cc9a8e1175a402a7edd637ef9ddd544`
- **Verified Evaluator SHA-256 (`ai-evaluator.service.ts`):** `57d3417dea5974ba6bc5a62719dbf4e0d894ff3ceec2d53aff1473da575f236b`
- **Verified Executor SHA-256 (`execute-official-v2-evaluations.ts`):** `fbe30a94ea20bbf11202d06a7acede57e7a92d735b0c7232d0f550c70583e8bc`

## 3. Relevant Source File Paths and Function Names
1. `src/providers/openai-compatible.provider.ts` (`OpenAICompatibleProvider.evaluatePrompt()`, lines 40–64)
2. `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts`:
   - `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 336–380)
   - `AiEvaluatorService.buildPass1RepairPrompt()` (lines 386–406)
   - `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 414–751)
   - `AiEvaluatorService.evaluateAnswer()` (lines 756–1584; conditional retry logic at lines 1112–1130)
3. `checkpoints/v2_final_research_freeze_20261122_reconciled/execute-official-v2-evaluations.ts` (lines 552–557)

## 4. Provider System Message

Supplied in `OpenAICompatibleProvider.evaluatePrompt()` (`src/providers/openai-compatible.provider.ts`, lines 46–50) as the `role: "system"` message on every Ollama API request:

```text
You are an authoritative legal evaluation AI assisting legal education research. Return ONLY a valid JSON object adhering strictly to the requested schema.
```

## 5. Complete Pass 1 Evidence Extraction Prompt

Source: `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 336–380). Executed unconditionally for all substantive student submissions (`role: "user"`):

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

**Status: CONDITIONAL** (`checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1RepairPrompt()`, lines 386–406; trigger at lines 1063–1081).

- **Trigger Condition:** Executed only when `hasRawExtractedText && totalExtractedSpans === 0` (Pass 1 returned non-empty text, but zero spans passed `verifyStrictStudentSpan()` and deterministic fallback scans).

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

Source: `checkpoints/v2_final_research_freeze_20261122_reconciled/ai-evaluator.service.ts`, `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 414–751). All official V2 evaluations used the 5.00-point Attorney ARAC decimal rubric (`isDecimal === true`, `questionMaxScore = 5.00`, `maxPts = { form: 0.75, answer: 0.75, rule: 1.50, application: 1.50, conclusion: 0.50 }`).

### Main Template (`lines 589–750`)

```text
You are evaluating a student's Commercial Law (Partnership) essay response according to the controlling SCORING CRITERIA AND INSTRUCTION.pdf rubric.

${systemInstructions}

=== ACCURACY CALIBRATION LEVEL (SEMANTIC STRICTNESS): ${accuracyLevel} ===
- STRICT (Exhaustive Precision): Require highly complete and legally accurate coverage of material legal concepts and necessary conditions. Verify that essential legal nuances and governing doctrines are articulated accurately.
- STANDARD (Substantive Legal Meaning): Require substantially correct legal meaning. Fully recognize and credit reasonable legal paraphrases, equivalent legal expressions, and standard Philippine legal reasoning.
- LENIENT (Broad Conceptual Validity): Recognize broader but still legally valid conceptual expressions, factual synthesis, and partial conceptual completeness.
* CRITICAL PRINCIPLE: Accuracy Level calibrates conceptual completeness and strictness. It NEVER uses literal keyword matching as the controlling decision. A legally correct paraphrase must be credited based on substantive meaning, while answers copying expected legal keywords with flawed or contradictory reasoning must NOT receive credit.

=== QUESTION / SCENARIO ===
[QUESTION CODE & TITLE]: ${question.code} - ${question.title}

[FACTUAL SCENARIO]:
${question.scenario}

=== AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386 / CIVIL CODE OF THE PHILIPPINES) ===
${formattedLegalSources}

=== REFERENCE BENCHMARK ANSWER (FOR COMPARISON) ===
[DIRECT ANSWER STANCE]:
${question.answerComponent || 'Categorical resolution of the question'}

[GOVERNING LEGAL RULE]:
${question.ruleComponent || 'Statutory provisions and legal doctrine'}

[FACTUAL APPLICATION & SYNTHESIS]:
${question.applicationComponent || 'Synthesis of facts with legal rules'}

[LEGAL CONCLUSION]:
${question.conclusionComponent || 'Final outcome resolving the question'}

[COMPLETE MODEL REFERENCE ANSWER]:
${question.modelAnswer || 'No model answer specified'}

=== REQUIRED STATUTORY ELEMENTS (GROUND TRUTH CHECKLIST) ===
- ${elementsList}

=== ACCEPTABLE CONCEPTUAL VARIATIONS & PARAPHRASES ===
- ${variationsList}

=== CONTROLLING RUBRIC (CONFIGURED FOR THIS EVALUATION) ===
${rubricDescription}

=== STUDENT ESSAY & VALIDATED EVIDENCE (EVALUATE THIS SUBMISSION) ===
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

=== CRITICAL CRITERION ISOLATION & SCORING RULES ===
0. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT (MANDATORY):
   - In your scoringBasis and criterion reasoning, you MUST audit the student's response against each required element from the GROUND TRUTH CHECKLIST:
     * Explicitly list in "strengths": which legal elements the student correctly identified or addressed.
     * Explicitly list in "missingElements": which legal elements the student omitted or missed.
     * Explicitly list in "areasForImprovement": which legal elements the student misstated, distorted, or applied incorrectly.

1. INDEPENDENT CRITERION EVALUATION:
   - You MUST evaluate each of the 5 criteria independently on its own merits under SCORING CRITERIA AND INSTRUCTION.pdf.
   - The absence, weakness, or single-paragraph format of one criterion MUST NEVER cause you to reduce or zero out another criterion that contains valid evidence.
   - A missing component receives zero ONLY for its corresponding criterion. Valid independent criteria must still receive appropriate credit.
   - Do NOT introduce automatic score floors, minimum grades, or artificial score adjustments.

2. SINGLE-PARAGRAPH ARAC VALIDITY:
   - Students are fully permitted to write their legal answers in a single paragraph without explicit ARAC headings.
   - A single-paragraph response that satisfies the substantive requirements of the rubric can receive FULL MARKS (up to 100% / 5.00).
   - Under NO circumstances may you assign zero (or reduce scores) for Answer, Rule, Application, or Conclusion because the student wrote a single paragraph.

3. SEMANTIC RECOGNITION & SUBSTANTIVE MEANING:
   - Credit correct legal meaning expressed through different words, standard Philippine legal reasoning, acceptable legal terminology, and conceptual paraphrases.
   - Do NOT demand word-for-word memorization of Republic Act No. 386 or exact model answer phrasing.
   - Do NOT rely on literal keyword matching. An answer copying legal buzzwords without coherent reasoning must NOT receive credit, whereas a student's own explanation that correctly applies the legal rule must receive credit.

${criterionSpecificInstructions}

5. NEVER BORROW EVIDENCE:
   - Grade each criterion strictly using its own validated evidence section.
   - NEVER award credit for rules or facts from the Reference Benchmark if they are missing from the student's validated evidence.

${scoringFormulaInstructions}

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this structure:
{
  "formScore": <award decimal from 0.00 to ${formMaxStr}>,
  "answerScore": <award decimal from 0.00 to ${answerMaxStr}>,
  "ruleScore": <award decimal from 0.00 to ${ruleMaxStr}>,
  "applicationScore": <award decimal from 0.00 to ${applicationMaxStr}>,
  "conclusionScore": <award decimal from 0.00 to ${conclusionMaxStr}>,
  "weightedPercentage": <percentage from 0.00 to 100.00>,
  "finalScore": <sum of 5 criteria from 0.00 to ${qMax.toFixed(2)}>,
  "scoringBasis": "<write your overall evaluation rationale here>",
  "criterionScores": [
    {
      "criterionName": "Form",
      "score": <award decimal from 0.00 to ${formMaxStr}>,
      "maxPoints": ${formMaxStr},
      "reasoning": "<write your detailed analysis of document organization>",
      "evidence": "Structural document organization",
      "deficiencies": "None"
    },
    {
      "criterionName": "Answer",
      "score": <award decimal from 0.00 to ${answerMaxStr}>,
      "maxPoints": ${answerMaxStr},
      "reasoning": "<write your evaluation of direct legal stance>",
      "evidence": "Quote from Answer Evidence or 'NONE'",
      "deficiencies": "None"
    },
    {
      "criterionName": "Rule",
      "score": <award decimal from 0.00 to ${ruleMaxStr}>,
      "maxPoints": ${ruleMaxStr},
      "reasoning": "<write your evaluation of statutory rule articulation>",
      "evidence": "Quote from Rule Evidence or 'NONE'",
      "deficiencies": "None"
    },
    {
      "criterionName": "Application",
      "score": <award decimal from 0.00 to ${applicationMaxStr}>,
      "maxPoints": ${applicationMaxStr},
      "reasoning": "<write your evaluation of fact-rule synthesis>",
      "evidence": "Quote from Application Evidence or 'NONE'",
      "deficiencies": "None"
    },
    {
      "criterionName": "Conclusion",
      "score": <award decimal from 0.00 to ${conclusionMaxStr}>,
      "maxPoints": ${conclusionMaxStr},
      "reasoning": "<write your evaluation of concluding resolution>",
      "evidence": "Quote from Conclusion Evidence or 'NONE'",
      "deficiencies": "None"
    }
  ],
  "strengths": ["List of strengths present in validated evidence, or [] if none"],
  "missingElements": ["List of omitted statutory elements, or [] if none"],
  "areasForImprovement": ["Suggestions for improvement, or [] if none"],
  "confidenceScore": 0.95,
  "reviewFlags": []
}
```

### Expanded Dynamic Sections Inserted in V2 Pass 2 (`isDecimal === true`)

1. **`${criterionSpecificInstructions}` (`lines 510–553`):**
```text
4. CRITERION-SPECIFIC INSTRUCTIONS (ATTORNEY ARAC DECIMAL ALLOCATION - MAX ${qMax.toFixed(2)} TOTAL):
   - FORM (0.00 to ${formMaxStr}): Evaluates document organization, structure, clarity, and legal-writing presentation.
     * Full Credit (${formMaxStr}): Awarded when the essay exhibits distinct paragraph separation corresponding to the four ARAC components (Answer, Rule, Application, Conclusion) with logical, clear, and professional presentation.
     * Proportional Partial Credit: Awarded when the essay is coherent, logical, and well-organized, but written in a single continuous paragraph without distinct ARAC paragraph separation. Deduct proportionally under Form for the missing paragraph structure according to actual presentation quality.
     * Disjointed / Fragmented Presentation: Deduct further if sentences are severely disjointed, fragmented, or run-on.
     * Form deductions apply EXCLUSIVELY to the Form criterion. Form formatting MUST NEVER trigger deductions in Answer, Rule, Application, or Conclusion!
   - ANSWER (0.00 to ${answerMaxStr}): Evaluates ONLY whether the student stated a categorical legal stance resolving the threshold issue (e.g., "Yes" or "No" with direct legal stance).
     * Do NOT demand statutory citations or full fact analysis under Answer; those belong under Rule and Application.
     * If a correct legal stance is stated in ANSWER EVIDENCE, award full credit on its own merits.
     * Legally Defensible Alternative Positions: If the student articulates a defensible alternative stance or nuanced qualification supported by law, evaluate its legal merits and award appropriate credit.
     * Incorrect Stance: An incorrect, inverted, or legally untenable stance receives minimal or zero credit according to the severity of the legal error.
     * If [NO VALID EVIDENCE], Answer = 0.
   - RULE (0.00 to ${ruleMaxStr}): Evaluates whether the student identified and explained governing legal rules, statutory provisions, Civil Code articles, or legal requisites in RULE EVIDENCE.
     * DOCTRINAL ACCURACY & LEGAL ATTRIBUTION (MANDATORY):
       - The stated rule must articulate the GOVERNING statutory doctrine and requisites applicable to this specific legal issue, as identified in the AUTHORITATIVE STATUTORY GROUND TRUTH.
       - Relevant, partially relevant, incorrect, and entirely inapplicable legal rules must receive credit according to their actual substantive quality.
       - INAPPLICABLE LAWS: A student who cites a real legal provision that is inapplicable or irrelevant to the issue (e.g., citing vehicle registration laws to extinguish partnership contribution under Article 1786, or citing general dissolution under Article 1830 to deny continuation as a partnership at will under Article 1785, or asserting that SEC registration is mandatory for partnership validity contrary to Article 1768) must NOT receive high Rule credit. An inapplicable or erroneous rule must be graded based on its actual relevance and correctness under governing law.
       - Credit accurate conceptual expressions, doctrine explanations, requisites, and paraphrases in the student's own words.
       - Substantial to full credit MUST be awarded when a student accurately states the governing legal doctrine, legal requisites, and legal consequences, even if the exact "Article XXXX" citation number is omitted. Do NOT penalize for missing article numbers when substantive legal doctrine is correct.
       - Recognize legally defensible alternative reasoning and arguments when supported by sound statutory doctrine.
       - Do NOT award credit for merely dropping legal jargon or doctrine names without explaining their operative meaning.
       - If the stated rule genuinely contradicts or inverts governing law, deduct points from Rule and/or Application proportionally to the severity of the contradiction according to the rubric descriptors. Do not assign full credit for contradicted rules, but evaluate remaining uncontradicted elements on their merits.
       - Independent Evaluation: An error in application must not automatically invalidate an accurately stated legal rule.
     * RULE SCORING DESCRIPTORS:
       - Full Credit: Complete, accurate statutory rule or governing legal doctrine with all essential legal requisites.
       - Substantial Credit: Accurate conceptual doctrine and material requisites in student's own words with minor omissions.
       - Partial Credit: Articulates a partial, vague, or incomplete rule that omits core statutory requisites, or cites an inapplicable provision.
       - Minimal / Zero Credit: Governing rules are completely absent ([NO VALID EVIDENCE]), or the stated rule directly inverts Civil Code ground truth.
   - APPLICATION (0.00 to ${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * Evaluate how well the reasoning demonstrates why the governing rule applies to these specific facts and transactions.
     * REASONING ON INAPPLICABLE RULES: Well-written reasoning based on an inapplicable legal rule must not automatically receive high Application credit. Application credit requires connecting the governing law to the material facts.
     * PHILIPPINE LEGAL REASONING BENCHMARK: A concise, direct syllogistic application of the rule to the material facts is the standard of excellence. Do NOT penalize an answer for conciseness or lack of narrative padding if operative facts are mapped to statutory requisites.
     * Independent Evaluation: Do not automatically assign identical marks to Rule and Application; assess fact-rule synthesis on its own substantive merits.
     * APPLICATION SCORING DESCRIPTORS:
       - Full Credit: Complete factual syllogism connecting decisive scenario facts to statutory elements, explaining why the governing rule yields the legal outcome.
       - Substantial Credit: Direct factual application addressing main scenario facts with minor omissions in doctrinal explanation.
       - Partial Credit: Partial or weak factual analysis, or reasoning connecting facts to an erroneous premise or inapplicable rule.
       - Minimal / Zero Credit: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE]), or merely restates a stance/conclusion without any factual analysis.
   - CONCLUSION (0.00 to ${conclusionMaxStr}): Evaluates whether the student stated a final legal resolution or outcome resolving the ultimate call of the question in CONCLUSION EVIDENCE.
     * In continuous prose, students frequently state their conclusion as the final sentence or clause of their deductive analysis without formal labels like "Therefore" or "Thus".
     * If CONCLUSION EVIDENCE contains a clear, definitive legal outcome resolving the call of the question, award appropriate credit.
     * Legally Defensible Conclusions: Recognize defensible alternative legal conclusions if derived logically from sound legal analysis.
     * Deduct points if the conclusion is self-contradictory, ambiguous, leaves the call of the question unanswered, or resolves the dispute in direct contradiction to governing law without defensible legal basis. Assign 0 for Conclusion ONLY if [NO VALID EVIDENCE] exists and no legal outcome was stated anywhere.
```

2. **`${scoringFormulaInstructions}` (`lines 567–579`):**
```text
6. SCORING FORMULA (ATTORNEY ARAC DECIMAL SYSTEM):
   - Assign continuous decimal scores reflecting substantive legal merit within the allowable maximum points for each criterion (using two decimal places, e.g., 1.35, 1.12, 0.68):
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

3. **Conditional `${contradictionSection}` (`lines 499–502`):**
```text
=== AUDITED STATUTORY CONTRADICTION AUDIT ===
The student's stated legal rule contradicts Republic Act No. 386 ground truth:
- ${detectedContradictions.join('\n- ')}
* SCORING GUIDANCE: If the student's stated rule genuinely inverts or contradicts governing Philippine law, deduct points from Rule and/or Application proportionally to the severity of the contradiction according to the rubric descriptors. Do not assign full credit for contradicted rules, but evaluate remaining uncontradicted elements on their merits.
```

4. **Conditional Pass 2 Retry Appendix (`evaluateAnswer`, lines 1122–1130):**
Triggered when `isEchoOrRefusal && totalExtractedSpans > 0`:
```text
${pass2Prompt}

CRITICAL SCORING MANDATE: The student essay and extracted evidence are already provided above with ${totalExtractedSpans} verified evidence spans. You MUST award genuine non-zero decimal scores based on that evidence. Do NOT output template placeholders or zero scores when evidence is present.
```

## 8. Version-Specific Database Instructions

### A. System Instructions Executed in Official V2 (`agent_versions.V2.systemInstructions`)
- **Source Record:** `agent_versions.id = "2f254b86-9a95-4042-a3a0-19b9d2d3346a"` (`versionTag = "V2"`, `label = "Agent Version 2.0 (Ground-Truth-First RA 386 Evaluator)"`).
- **Included in Executed V2 Prompt?** **Yes** (passed by `execute-official-v2-evaluations.ts:556` as `${systemInstructions}`). Note that Principle 4 retained legacy 100-point wording (`0-15`, `0-30`, `0-10`) alongside the 5.00-point decimal rules in `buildPass2ScoringPrompt`.
```text
You are Lexify's Ground-Truth-First Evaluator, an advanced academic research AI system that assesses Philippine Commercial Law (Partnership) written essay answers.

CORE EVALUATION PRINCIPLES:
1. GROUND TRUTH PRIMACY:
   - Every evaluation must be anchored strictly in the provided Republic Act No. 386 (Civil Code of the Philippines) statutory provisions and lawyer-approved ARAC reference benchmark.
   - Do NOT invent legal doctrines or penalize students for omitting provisions not cited in the approved ground truth.

2. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - For every required statutory element in the checklist, explicitly determine:
     a) Correctly Identified (Strengths): Elements the student accurately captured.
     b) Missed Elements (Missing): Elements the student omitted.
     c) Misapplied/Distorted (Areas for Improvement): Elements the student misstated or misapplied.

3. SUBSTANTIVE MEANING OVER FORM:
   - Evaluate substantive legal meaning, reasoning coherence, and correct conceptual application.
   - Single-paragraph answers are 100% valid. Students who integrate Answer, Rule, Application, and Conclusion into a single coherent paragraph without explicit headings can receive full marks.
   - Legally correct paraphrases and equivalent standard Philippine legal terminology must receive full credit; exact statutory wording is never required.

4. INDEPENDENT CRITERIA:
   - Grade Form (0-15), Answer (0-15), Rule (0-30), Application (0-30), and Conclusion (0-10) independently based strictly on the student's validated evidence.
```

### B. Residual Banded Rubric Description Injected via `${rubricDescription}` (`attorney-arac-v2-official`)
- **Source Record:** `rubrics.id = "attorney-arac-v2-official"` (`name = "V2.0 (Official Attorney ARAC Scoring)"`, `version = "2.0"`, `scoringInstructions = ""`).
- **Included in Executed V2 Prompt?** **Yes** (`buildPass2ScoringPrompt`, lines 442–453, 631–632). Despite V2 removing numerical bands from `criterionSpecificInstructions` in TypeScript, `attorney-arac-v2-official` in SQLite retained V1's banded `detailedInstructions`, which were injected into every V2 Pass 2 prompt:
```text
1. FORM (Max: 0.75 pts / 15% weight): Document organization, clarity, legal-writing expression, and structural flow.
   - Detailed Instructions: Award up to 0.75 points for coherent, well-organized legal essay structure. Single-paragraph answers with coherent legal prose are valid and receive appropriate credit (0.50 to 0.75 points).

2. ANSWER (Max: 0.75 pts / 15% weight): Direct responsive legal stance addressing the threshold issue of the scenario.
   - Detailed Instructions: Award full credit (0.60 to 0.75 points) for a correct categorical legal stance. If absent or contradicted, award 0 points.

3. RULE (Max: 1.5 pts / 30% weight): Articulation of governing RA 386 statutory rules, Civil Code articles, doctrines, and requisites.
   - Detailed Instructions: Audit against approved statutory ground truth. Top tier (1.25-1.50): accurate statutory rule and requisites. Conceptual understanding (0.90-1.20). Contradictory rules capped at 0.25 max.

4. APPLICATION (Max: 1.5 pts / 30% weight): Fact-rule synthesis and deductive legal reasoning connecting scenario facts to statutory elements.
   - Detailed Instructions: Complete factual syllogism connecting facts to elements (1.20-1.50). Strong application (0.80-1.15). Weak analysis (0.40-0.75). Absent/restatement only (0-0.35).

5. CONCLUSION (Max: 0.5 pts / 10% weight): Definitive and sound concluding disposition resolving the ultimate call of the question.
   - Detailed Instructions: Clear legal resolution harmonized with rule and application (0.40-0.50). Ambiguous or incomplete (0.20-0.35). Contradicted or absent (0).
```

## 9. Dynamic Placeholders and Their Verified Sources

| Placeholder | Verified Value / Construction Source in V2 |
| :--- | :--- |
| `${studentAnswer}` / `${studentAnswerText}` | Trimmed `StudentAnswerDraft.answerText` from the student's `TEST_1` session. |
| `${systemInstructions}` | `agent_versions` (`V2`, `2f254b86-9a95-4042-a3a0-19b9d2d3346a`) `.systemInstructions`. |
| `${accuracyLevel}` | Fixed string `'STANDARD'` (`execute-official-v2-evaluations.ts`). |
| `${question.code}`, `${question.title}`, `${question.scenario}`, `${question.modelAnswer}`, `${question.answerComponent}`, `${question.ruleComponent}`, `${question.applicationComponent}`, `${question.conclusionComponent}` | Fields from `questions` table (`TEST1-Q01`–`TEST1-Q15`). |
| `${formattedLegalSources}` | Formatted from `question.legalSources` or `resolveLegalSourcesForQuestion(relevantProvisions, caseCitations)` (`L459–486`). |
| `${elementsList}` / `${variationsList}` | `question.statutoryElements` and `question.conceptVariations` joined with `\n- ` (`L455–494`). |
| `${rubricDescription}` | Dynamically built from `rubric_criteria` of `attorney-arac-v2-official` (`L442–453`). |
| `${structuralFormMetadata.paragraphCount}`, `${structuralFormMetadata.hasDistinctParagraphs}`, `${structuralFormMetadata.wordCount}`, `${structuralFormMetadata.sentenceCount}` | Server-side paragraph split (`>= 3` paragraphs → `'YES'`) + `analyzeLexical()` counts (`L1084–1092`). |
| `${formatList(validatedEvidence.*)}` | Pass 1 verbatim spans validated by `verifyStrictStudentSpan()` and deterministic fallback scans (`L496–497`). |
| `${contradictionSection}` | Conditionally built from `semanticAnalysis.contradictionsOrUnsupportedClaims` (`L499–502`). |
| `${formMaxStr}`, `${answerMaxStr}`, `${ruleMaxStr}`, `${applicationMaxStr}`, `${conclusionMaxStr}`, `${qMax.toFixed(2)}` | Fixed for V2: `0.75`, `0.75`, `1.50`, `1.50`, `0.50`, and `5.00`. |

## 10. Conditional Execution Rules

1. **Pre-Inference Gates (Non-LLM):** `validateApprovedGroundTruth()` and `checkIsNonsubstantive()` (did not trigger on the 105 official student responses).
2. **Pass 1 Prompt (`buildPass1ExtractionPrompt`):** Always executed (`315/315` official V2 evaluations).
3. **Pass 1 Repair Prompt (`buildPass1RepairPrompt`):** Executed conditionally only when `hasRawExtractedText && totalExtractedSpans === 0` (`L1069–1081`).
4. **Pass 2 Prompt (`buildPass2ScoringPrompt`):** Always executed (`315/315`).
5. **Conditional Contradiction Audit Section (`${contradictionSection}`):** Inserted only when `semanticAnalysis.contradictionsOrUnsupportedClaims.length > 0` (`0/105` responses in V2 after `REF-01` negation-aware updates eliminated V1's `7` false positives).
6. **Conditional Pass 2 Retry Prompt (`retryPrompt`):** Executed at `temperature: 0.0` only when `isEchoOrRefusal && totalExtractedSpans > 0` (`L1112–1130`).
7. **Deterministic Post-Processing (Non-Prompt):** `REF-02b` 4-tier `evidenceState` guard zeroed scores only on `EVIDENCE_ABSENT` (`0` `EVIDENCE_GROUNDING_FAILURE` flags in V2; `2` `UNRESOLVED_EXTRACTION_UNCERTAINTY` flags); hardcoded `0.25`/`0.50` contradiction caps were removed and replaced with `CONTRADICTION_AUDIT_NOTED` / `STANCE_CONCORDANCE_AUDIT_NOTED` flags (`6` `STANCE_CONCORDANCE_AUDIT_NOTED` flags in V2).

## 11. Prompt Configuration Shared Across the Three LLMs

Database verification of all `315` V2 evaluations (`105` per model) confirms that **Meta Llama 3.2 3B (`llama3.2:3b`)**, **Microsoft Phi-4-mini 3.8B (`phi4-mini:3.8b`)**, and **Google Gemma 2 2B (`gemma2:2b`)** used:
- Identical Pass 1, Pass 1 Repair, and Pass 2 prompt templates (`0` model-conditional branches).
- Identical provider system message and `agent_versions.V2.systemInstructions`.
- Identical `attorney-arac-v2-official` rubric (`rubricSnapshot` length `3,148` chars across all 3 models).
- Identical inference hyperparameters: `provider = ollama`, `temperature = 0.2`, `topP = 0.95`, `maxTokens = 2048`, `response_format = json_object`.

## 12. Documentation Limitations

- Exact rendered per-evaluation prompt strings were **not stored** in `prisma/dev.db`; this appendix presents the **verified original prompt templates reconstructed directly from the V2 frozen source checkpoint and database records**.
- Runtime `top_k`, `num_ctx`, `seed`, Ollama binary version, and model weight digests were not logged in `modelConfigSnapshot`.
