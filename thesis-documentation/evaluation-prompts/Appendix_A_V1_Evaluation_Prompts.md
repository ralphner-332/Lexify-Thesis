# Appendix A: Iteration 1 (V1) Evaluation Prompts and Database Instructions

## 1. Appendix Title and Iteration
- **Appendix Title:** Complete Official Evaluation Prompt Templates and Database Instructions — Iteration 1 (V1)
- **Research Iteration Identifier:** `V1` (persisted in `prisma/dev.db` as `researchVersion = 'V1.0_RETEST'`, `datasetType = 'OFFICIAL_STUDENT_RETEST'`, `315` active official evaluations; `21` superseded pre-erratum `TEST1-Q06` evaluations isolated via `regradedFromEvaluationId`).

## 2. Official Checkpoint Identification
- **Checkpoint Directory:** `checkpoints/v1-pre-v2-development/`
- **Preservation Manifest:** `checkpoints/v1-pre-v2-development/v1_preservation_manifest.json`
- **Manifest Timestamp:** `2026-11-20T19:08:45.748Z`
- **Git Reference Commit:** `264075fd4cc9a8e1175a402a7edd637ef9ddd544`
- **Verified Evaluator SHA-256 (`src/services/ai-evaluator.service.ts`):** `351f39432a662e63e60e6d2ecd5de1bb6385a46e3e488c84d396dc21bd7a1471`
- **Official V1 Database Snapshot SHA-256:** `c4585b72484714853bcf9df39ce732e850a359f39dc8f9eb2fa66ea8693414a9` (`315` active V1 evaluations)

## 3. Relevant Source File Paths and Function Names
1. `src/providers/openai-compatible.provider.ts` (`OpenAICompatibleProvider.evaluatePrompt()`, lines 40–64; identical to Git commit `264075f`)
2. `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts`:
   - `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 336–378)
   - `AiEvaluatorService.buildPass1RepairPrompt()` (lines 384–404)
   - `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 412–757)
   - `AiEvaluatorService.evaluateAnswer()` (lines 762–1451; conditional retry logic at lines 1089–1108)
3. Official V1 Batch Execution Scripts:
   - `scripts/execute-official-test1-retest.ts` (lines 188–196)
   - `scripts/retest-q6-erratum.ts` (lines 224–231)

## 4. Provider System Message

Supplied in `OpenAICompatibleProvider.evaluatePrompt()` (`src/providers/openai-compatible.provider.ts`, lines 46–50) as the `role: "system"` message on every Ollama API request (Pass 1, conditional Pass 1 Repair, Pass 2, and conditional Pass 2 Retry):

```text
You are an authoritative legal evaluation AI assisting legal education research. Return ONLY a valid JSON object adhering strictly to the requested schema.
```

## 5. Complete Pass 1 Evidence Extraction Prompt

Source: `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1ExtractionPrompt()` (lines 336–378). Executed unconditionally for all substantive student submissions (`role: "user"`):

```text
=== TASK: STUDENT SUBMISSION EVIDENCE EXTRACTION ===
You are an objective legal text extractor. Extract ONLY the exact verbatim text that the student actually wrote for each of the four substantive legal criteria (ARAC).

EXTRACTION CATEGORIES:
1. answerEvidence:
   - The student's direct categorical legal stance or substantive thesis resolving the question (e.g. "No, a partnership was not created", "No partnership exists", "Yes", "No", "Donny is not correct", "Kiefer did not become a partner", "A is liable as a partner by estoppel", "Atom had authority to bind the partnership", or stating whether an act bound the partnership or a contract is valid/void).
   - RECOGNIZE DECLARATIVE & EMBEDDED ANSWERS: If the student states their categorical legal position as a complete declarative sentence or thesis (even without an explicit "Yes" or "No"), extract that declarative stance sentence or clause here. Do NOT leave answerEvidence empty if a responsive legal position was stated.

2. ruleEvidence:
   - The governing legal doctrines, statutory provisions, Civil Code articles, or legal requisites stated by the student.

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

**Status: CONDITIONAL** (`checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts`, `AiEvaluatorService.buildPass1RepairPrompt()`, lines 384–404; trigger at lines 1041–1059).

- **Trigger Condition:** Executed only when `hasRawExtractedText && totalExtractedSpans === 0` (i.e., Pass 1 returned non-empty strings, but zero spans survived `verifyStrictStudentSpan()` and deterministic fallback recovery).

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

Source: `checkpoints/v1-pre-v2-development/src_services_ai-evaluator.service.ts`, `AiEvaluatorService.buildPass2ScoringPrompt()` (lines 412–757). All official V1 evaluations used the 5.00-point Attorney ARAC decimal rubric (`isDecimal === true`, `questionMaxScore = 5.00`, `maxPts = { form: 0.75, answer: 0.75, rule: 1.50, application: 1.50, conclusion: 0.50 }`).

### Main Template (`lines 597–756`)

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

### Expanded Dynamic Sections Inserted in V1 Pass 2 (`isDecimal === true`)

1. **`${criterionSpecificInstructions}` (`lines 508–541`):**
```text
4. CRITERION-SPECIFIC INSTRUCTIONS (ATTORNEY ARAC DECIMAL ALLOCATION - MAX ${qMax.toFixed(2)} TOTAL):
   - FORM (0 to ${formMaxStr}): Evaluates document organization, clarity, and legal-writing expression.
     * If the student writes a coherent, well-organized legal essay—even in a single continuous paragraph—award appropriate credit (e.g. ${(maxPts.form * 0.75).toFixed(2)} to ${formMaxStr}).
     * Deduct points for Form only if the writing is genuinely incomprehensible, severely fragmented, or illegible.
     * A lower Form score MUST NEVER be used as a reason to zero out Answer, Rule, Application, or Conclusion.
   - ANSWER (0 to ${answerMaxStr}): Evaluates ONLY whether the student stated a correct categorical legal stance resolving the threshold issue (e.g., "Yes" or "No" with direct legal stance).
     * Do NOT demand statutory citations or full fact analysis under Answer; those belong under Rule and Application.
     * If a correct legal stance is stated in ANSWER EVIDENCE, award full credit (${(maxPts.answer * 0.8).toFixed(2)} to ${answerMaxStr} points) on its own merits. If [NO VALID EVIDENCE], Answer = 0.
     * An incorrect or contradicted legal stance receives 0 points for Answer.
   - RULE (0 to ${ruleMaxStr}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, or legal requisites in RULE EVIDENCE.
     * STATUTORY CONCORDANCE & LEGAL ACCURACY (MANDATORY):
       Audit the student's stated rule against the approved RA 386 statutory ground truth and [GOVERNING LEGAL RULE]:
       - Substantive Concordance: Credit must be awarded based on whether the student's statement of law agrees with the approved statutory rule. Credit accurate conceptual expressions, doctrine explanations, and paraphrases in the student's own words, even without exact "Article XXXX" citation numbers.
       - Prohibition Against Rewarding Contradictory Rules: Under NO circumstances may you award high Rule marks merely because a student writes a grammatically complete sentence (e.g., starting with "Under Philippine law..."). If the stated rule CONTRADICTS, INVERTS, OR MISSTATES the governing Civil Code provision (e.g., claiming loans make someone a partner, co-ownership creates partnership, secret articles have legal personality, general partners may violate the certificate, industrial partners may freely compete, or undisclosed internal limits bind innocent third parties), Rule MUST receive failing marks (0 to ${(maxPts.rule * 0.17).toFixed(2)} points maximum).
       - Flag detected contradictions explicitly in "areasForImprovement" citing the conflicting student text.
       - Independent Evaluation: Do NOT automatically zero every criterion because the final answer is incorrect. If the student articulates a genuinely correct legal principle (e.g., correctly defining Article 1767 elements) but erroneously applies it, award appropriate credit for Rule according to its substantive accuracy.
     * RULE SCORING CALIBRATION:
        - ${(maxPts.rule * 0.83).toFixed(2)} to ${ruleMaxStr} points: Accurately states the governing statutory rule and legal requisites, with specific article citations or doctrine names. If RULE EVIDENCE contains the accurate governing statutory provision and its legal requisites matching the reference benchmark, award top-tier points.
        - ${(maxPts.rule * 0.60).toFixed(2)} to ${(maxPts.rule * 0.80).toFixed(2)} points: Accurately articulates the governing legal concepts, statutory requisites, and doctrines in the student's own words or conceptual paraphrases, even without explicit "Article XXXX" citation numbers.
        - ${(maxPts.rule * 0.27).toFixed(2)} to ${(maxPts.rule * 0.57).toFixed(2)} points: Articulates a partial, vague, or incomplete rule that omits core statutory requisites.
        - 0 to ${(maxPts.rule * 0.23).toFixed(2)} points: Governing rules are completely absent ([NO VALID EVIDENCE]), or the stated rule directly contradicts the Civil Code ground truth.
   - APPLICATION (0 to ${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * Evaluate how well the reasoning demonstrates why the governing rule applies to these specific facts and transactions.
     * PHILIPPINE LEGAL REASONING BENCHMARK: A concise, direct syllogistic application of the rule to the material facts is the standard of excellence in Philippine legal scholarship. Do NOT penalize an answer for conciseness or lack of narrative padding if all operative facts are mapped to the statutory elements.
     * APPLICATION SCORING CALIBRATION:
       - ${(maxPts.application * 0.80).toFixed(2)} to ${applicationMaxStr} points: Complete factual syllogism connecting decisive scenario facts to the statutory elements, demonstrating why the rule yields the legal outcome. If APPLICATION EVIDENCE directly maps scenario facts to the statutory requisites (even concisely), award top marks.
       - ${(maxPts.application * 0.53).toFixed(2)} to ${(maxPts.application * 0.77).toFixed(2)} points: Direct factual application that addresses the main scenario facts with minor omissions in doctrinal explanation.
       - ${(maxPts.application * 0.27).toFixed(2)} to ${(maxPts.application * 0.50).toFixed(2)} points: Partial or weak factual analysis, or reasoning connecting facts to an erroneous premise.
       - 0 to ${(maxPts.application * 0.23).toFixed(2)} points: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE EXTRACTED FROM STUDENT]), or merely restates a stance/conclusion without any factual analysis.
   - CONCLUSION (0 to ${conclusionMaxStr}): Evaluates whether the student stated a final legal resolution or outcome resolving the ultimate call of the question in CONCLUSION EVIDENCE.
     * RECOGNIZE CONTINUOUS-PROSE CONCLUSIONS: In single-paragraph answers, students frequently state their conclusion as the final sentence or clause of their deductive analysis without formal labels or words like "Therefore" or "Thus".
     * If CONCLUSION EVIDENCE contains a clear, definitive legal outcome resolving the call of the question, award appropriate credit (${(maxPts.conclusion * 0.8).toFixed(2)} to ${conclusionMaxStr} points).
     * Deduct points only if the conclusion is self-contradictory, ambiguous, or leaves the call of the question unanswered. Assign 0 for Conclusion ONLY if [NO VALID EVIDENCE] exists and no legal outcome was stated anywhere.
```

2. **`${scoringFormulaInstructions}` (`lines 576–587`):**
```text
6. SCORING FORMULA (ATTORNEY ARAC DECIMAL SYSTEM):
   - You MUST assign a decimal score with two decimal places for each criterion within its maximum points:
     * Form: 0.00 to ${formMaxStr}
     * Answer: 0.00 to ${answerMaxStr}
     * Rule: 0.00 to ${ruleMaxStr}
     * Application: 0.00 to ${applicationMaxStr}
     * Conclusion: 0.00 to ${conclusionMaxStr}
   - finalScore = formScore + answerScore + ruleScore + applicationScore + conclusionScore (Sum of the 5 criteria, 0.00 to ${qMax.toFixed(2)}).
   - weightedPercentage = (finalScore / ${qMax.toFixed(2)}) * 100.
   - CRITICAL: DO NOT ROUND THE FINAL SCORE TO AN INTEGER (e.g. 4.59 MUST REMAIN 4.59, DO NOT ROUND TO 5). Decimal-safe score out of ${qMax.toFixed(2)}.
   - DEDUCTION EXPLANATIONS (MANDATORY): For each criterion where points were deducted below the maximum, provide a specific factual/legal explanation of why points were deducted (e.g., omitted statutory requisites, missing element, flawed syllogism). If NO points were deducted (full credit awarded), write explicitly: "None". (DO NOT treat "None" as a zero score; "None" means zero deduction = full credit).
```

3. **Conditional `${contradictionSection}` (`lines 497–500`):**
```text
=== MANDATORY STATUTORY CONCORDANCE AUDIT (CONTRADICTIONS DETECTED) ===
The student's stated legal rule directly contradicts Republic Act No. 386 ground truth:
- ${detectedContradictions.join('\n- ')}
* SCORING MANDATE: Because the stated rule contradicts/inverts governing statutory law, RULE MUST BE SCORED BETWEEN 0 AND ${isDecimal ? 0.25 : Math.min(5, Math.round(weights.rule * 0.17))} POINTS MAXIMUM. Do NOT award high Rule scores for contradictory statements.
```

4. **Conditional Pass 2 Retry Appendix (`evaluateAnswer`, lines 1100–1108):**
Triggered when `isEchoOrRefusal && totalExtractedSpans > 0`:
```text
${pass2Prompt}

CRITICAL SCORING MANDATE: The student essay and extracted evidence are already provided above with ${totalExtractedSpans} verified evidence spans. You MUST award genuine non-zero decimal scores based on that evidence. Do NOT output template placeholders or zero scores when evidence is present.
```

## 8. Version-Specific Database Instructions

### A. Instruction Source Actually Executed in Official V1 (`rubrics.scoringInstructions`)
Verification of `scripts/execute-official-test1-retest.ts` (line 192) and `scripts/retest-q6-erratum.ts` (line 228) confirms that official V1 evaluations passed `officialRubric.scoringInstructions` (from `rubrics` ID `attorney-arac-v1-official`) into `${systemInstructions}`, **NOT** `agent_versions.V1.systemInstructions`:

- **Record:** `rubrics.id = "attorney-arac-v1-official"` (`name = "V1.0 (Official Attorney ARAC Scoring)"`, `version = "1.0"`)
- **Included in Executed V1 Prompt?** **Yes** (passed as `${systemInstructions}`).
```text
Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Evaluate with two decimal places. Deterministic sum without integer rounding.
```

### B. Database Rubric Criteria Actually Injected via `${rubricDescription}` (`rubric_criteria` for `attorney-arac-v1-official`)
- **Included in Executed V1 Prompt?** **Yes** (`buildPass2ScoringPrompt`, lines 440–451, 639–640).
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

### C. Stored `agent_versions.V1.systemInstructions` (Stored in DB, NOT Passed by V1 Retest Scripts)
- **Record:** `agent_versions.id = "8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96"` (`versionTag = "V1"`, `label = "Agent Version 1.0 (Official Evaluator)"`).
- **Included in Executed Official V1 Prompt?** **No.** Although linked via `agentVersionId` on the saved `evaluations` rows, `execute-official-test1-retest.ts` and `retest-q6-erratum.ts` passed `officialRubric.scoringInstructions` instead. Preserved below for audit completeness:
```text
You are an academic legal evaluation AI assisting legal education research at FSUU College of Law.
Your role is to objectively evaluate law students' written essay responses against the model reference benchmark and the controlling Attorney Grading Rubric:
- Form: 15%
- Answer: 15%
- Rule: 30%
- Application: 30%
- Conclusion: 10%

CORE EVALUATION PRINCIPLES:
1. SINGLE-PARAGRAPH ARAC VALIDITY:
   Students are fully permitted to write their legal essay in a single continuous paragraph without headings, numbers, or explicit labels like "Answer:", "Rule:", "Application:", or "Conclusion:". You must identify ARAC components based on their functional legal meaning and substance, not paragraph breaks or typographical layout. A single continuous paragraph can receive full marks (up to 100% / 5.00) when its substantive content satisfies the rubric. Under no circumstances may you penalize an answer or assign zero because it is written as a single paragraph.

2. STRICT CRITERION INDEPENDENCE & PROPOSITIONAL EVIDENCE GROUNDING:
   Evaluate each of the five criteria strictly independently on its own merits:
   - Form (15%): Evaluates organization, clarity, and legal-writing expression. A coherent single paragraph deserves appropriate credit (10-15/15). Form must NEVER cause Answer, Rule, Application, or Conclusion to receive zero or reduced scores.
   - Answer (15%): Evaluates ONLY whether the student articulated a correct categorical legal position resolving the threshold legal question (e.g., "Yes" or "No" with a direct stance). Do NOT demand statutory citations or fact analysis under Answer; those belong under Rule and Application.
   - Rule (30%): Evaluates the governing legal doctrines, statutory provisions, Civil Code articles, or legal requisites. Credit accurate paraphrases and complete grammatical rule statements. Only unpunctuated lists of disconnected keywords without complete sentences receive 0 points.
   - Application (30%): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing legal rules to scenario facts. MUST analyze actual scenario facts. A concluding statement or outcome is a CONCLUSION, never Application. If no factual analysis is present, Application receives 0.
   - Conclusion (10%): Evaluates whether the student stated a final legal disposition or outcome.
   A missing component receives zero ONLY for its corresponding criterion. Valid independent criteria must still receive appropriate credit. A missing Conclusion or missing Application must NEVER zero out valid Rule or Answer evidence.

3. STRICT GROUNDING IN VALIDATED EVIDENCE (ZERO EVIDENCE = ZERO POINTS):
   If any criterion's validated evidence is empty ([NO VALID EVIDENCE EXTRACTED FROM STUDENT]), that criterion MUST receive exactly 0 points. Cross-criterion evidence borrowing is strictly prohibited.

4. SEMANTIC RECOGNITION & REASONING OVER KEYWORD MATCHING:
   Recognize correct legal meaning expressed through different words and standard Philippine legal reasoning. Do NOT rely on literal keyword matching. An answer copying legal buzzwords without coherent reasoning must NOT receive credit, whereas a student's own explanation that correctly applies the legal rule must receive credit.

5. MANDATORY CUSTOM ROUNDING:
   All five criteria are calculated in decimal precision first without intermediate rounding. The final weighted percentage is converted to the 5-point scale (percentage * 0.05) and rounded: decimal <= 0.50 rounds down, decimal > 0.50 rounds up, and exactly .50 always rounds down.
```

## 9. Dynamic Placeholders and Their Verified Sources

| Placeholder | Verified Value / Construction Source in V1 |
| :--- | :--- |
| `${studentAnswer}` / `${studentAnswerText}` | Trimmed `StudentAnswerDraft.answerText` from the student's `TEST_1` session. |
| `${systemInstructions}` | `rubrics['attorney-arac-v1-official'].scoringInstructions` (passed by `execute-official-test1-retest.ts:192`). |
| `${accuracyLevel}` | Fixed string `'STANDARD'` (`execute-official-test1-retest.ts:195`). |
| `${question.code}`, `${question.title}`, `${question.scenario}`, `${question.modelAnswer}`, `${question.answerComponent}`, `${question.ruleComponent}`, `${question.applicationComponent}`, `${question.conclusionComponent}` | Fields from `questions` table (`TEST1-Q01`–`TEST1-Q15`, with `TEST1-Q06` updated per Attorney erratum). |
| `${formattedLegalSources}` | Formatted from `question.legalSources` or `resolveLegalSourcesForQuestion(relevantProvisions, caseCitations)` (`L457–484`). |
| `${elementsList}` / `${variationsList}` | `question.statutoryElements` and `question.conceptVariations` joined with `\n- ` (`L453–492`). |
| `${rubricDescription}` | Dynamically built from `rubric_criteria` of `attorney-arac-v1-official` (`L440–451`). |
| `${structuralFormMetadata.wordCount}`, `${structuralFormMetadata.sentenceCount}` | Computed by `TextAnalysisService.analyzeLexical()` (`L1067–1068`). |
| `${formatList(validatedEvidence.*)}` | Pass 1 verbatim quotes validated by `verifyStrictStudentSpan()` and deterministic fallback scans, formatted as `"..."` or `[No matching text found in student submission for this criterion]` (`L494–495`). |
| `${contradictionSection}` | Conditionally built from `semanticAnalysis.contradictionsOrUnsupportedClaims` (`L497–500`). |
| `${formMaxStr}`, `${answerMaxStr}`, `${ruleMaxStr}`, `${applicationMaxStr}`, `${conclusionMaxStr}`, `${qMax.toFixed(2)}` | Fixed for V1: `0.75`, `0.75`, `1.50`, `1.50`, `0.50`, and `5.00`. |

## 10. Conditional Execution Rules

1. **Pre-Inference Gates (Non-LLM):** `validateApprovedGroundTruth()` blocks missing ground truth; `checkIsNonsubstantive()` skips Pass 1 and Pass 2 if an answer is non-substantive (did not trigger on the 105 genuine responses).
2. **Pass 1 Prompt (`buildPass1ExtractionPrompt`):** Always executed for substantive responses (`315/315` official V1 evaluations).
3. **Pass 1 Repair Prompt (`buildPass1RepairPrompt`):** Executed conditionally only when `hasRawExtractedText && totalExtractedSpans === 0` (`L1047–1059`).
4. **Pass 2 Prompt (`buildPass2ScoringPrompt`):** Always executed (`315/315`).
5. **Conditional Contradiction Audit Section (`${contradictionSection}`):** Inserted into Pass 2 whenever `semanticAnalysis.contradictionsOrUnsupportedClaims.length > 0` (`7/105` unique responses = `21/315` V1 evaluations).
6. **Conditional Pass 2 Retry Prompt (`retryPrompt`):** Executed at `temperature: 0.0` whenever `isEchoOrRefusal && totalExtractedSpans > 0` (`L1090–1108`).
7. **Deterministic Post-Processing (Non-Prompt):** `evaluateAnswer()` also applied hardcoded `0.25`/`0.50` contradiction caps (`21` `CONTRADICTION_PENALTY_APPLIED` flags), stance-concordance zeroing, and strict binary zeroing on empty `validatedEvidence` (`44` `EVIDENCE_GROUNDING_FAILURE` flags) in TypeScript after LLM inference.

## 11. Prompt Configuration Shared Across the Three LLMs

Database inspection of all `315` active V1 records (`105` per model) confirms that **Meta Llama 3.2 3B (`llama3.2:3b`)**, **Microsoft Phi-4-mini 3.8B (`phi4-mini:3.8b`)**, and **Google Gemma 2 2B (`gemma2:2b`)** used:
- Identical Pass 1, Pass 1 Repair, and Pass 2 prompt templates (`0` model-conditional branches).
- Identical provider system message.
- Identical `attorney-arac-v1-official` rubric (`rubricSnapshot` length `3,148` chars across all 3 models).
- Identical inference hyperparameters: `provider = ollama`, `temperature = 0.1`, `topP = 0.9`, `maxTokens = 2048`, `response_format = json_object`.

## 12. Documentation Limitations

- Exact fully rendered per-evaluation prompt strings were **not logged** as raw text columns in `prisma/dev.db`; this appendix presents the **verified original prompt templates and construction logic reconstructed directly from the V1 frozen source code and database rubric/version records**.
- Runtime `top_k`, `num_ctx`, `seed`, Ollama binary version, and model weight digests were not recorded in `modelConfigSnapshot`.
