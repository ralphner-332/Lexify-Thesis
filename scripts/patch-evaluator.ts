import * as fs from 'fs';
import * as path from 'path';

const filePath = path.join(process.cwd(), 'src/services/ai-evaluator.service.ts');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Revert signature
const newSig = `  static buildPass2ScoringPrompt(
    question: any,
    rubricCriteria: any[],
    systemInstructions: string,
    validatedEvidence: {
      answerEvidence: string[];
      ruleEvidence: string[];
      applicationEvidence: string[];
      conclusionEvidence: string[];
    },
    structuralFormMetadata: {
      paragraphCount: number;
      nonEmptyParagraphCount: number;
      wordCount: number;
      sentenceCount: number;
      hasDistinctParagraphs: boolean;
    },
    accuracyLevel: 'STRICT' | 'STANDARD' | 'LENIENT' = 'STANDARD',
    detectedContradictions: string[] = [],
    studentAnswerText: string = ''
  ): string {`;

const oldSig = `  static buildPass2ScoringPrompt(
    question: any,
    rubricCriteria: any[],
    systemInstructions: string,
    validatedEvidence: {
      answerEvidence: string[];
      ruleEvidence: string[];
      applicationEvidence: string[];
      conclusionEvidence: string[];
    },
    structuralFormMetadata: {
      paragraphCount: number;
      nonEmptyParagraphCount: number;
      wordCount: number;
      sentenceCount: number;
      hasDistinctParagraphs: boolean;
    },
    accuracyLevel: 'STRICT' | 'STANDARD' | 'LENIENT' = 'STANDARD',
    detectedContradictions: string[] = []
  ): string {`;

if (content.includes(newSig)) {
  content = content.replace(newSig, oldSig);
}

// 2. Revert call site
const newCall = `      const pass2Prompt = this.buildPass2ScoringPrompt(
        questionSnapshot,
        rubricSnapshot,
        systemInstructions,
        validatedEvidence,
        structuralFormMetadata,
        effectiveAccuracyLevel,
        semanticAnalysis.contradictionsOrUnsupportedClaims,
        trimmed
      );`;

const oldCall = `      const pass2Prompt = this.buildPass2ScoringPrompt(
        questionSnapshot,
        rubricSnapshot,
        systemInstructions,
        validatedEvidence,
        structuralFormMetadata,
        effectiveAccuracyLevel,
        semanticAnalysis.contradictionsOrUnsupportedClaims
      );`;

if (content.includes(newCall)) {
  content = content.replace(newCall, oldCall);
}

// 3. Revert student evidence section
const newStudentSection = `=== STUDENT'S SUBMISSION & VALIDATED ARAC EVIDENCE (EVALUATE THIS SUBMISSION) ===
[STUDENT'S SUBMITTED ESSAY]:
"""
\${studentAnswerText || '[See extracted evidence below]'}
"""

FORM & READABILITY METADATA:
- Word Count: \${structuralFormMetadata.wordCount}, Sentence Count: \${structuralFormMetadata.sentenceCount}

[VALIDATED EVIDENCE EXTRACTED FOR CRITERIA EVALUATION]:
1. ANSWER EVIDENCE:
\${formatList(validatedEvidence.answerEvidence)}

2. RULE EVIDENCE:
\${formatList(validatedEvidence.ruleEvidence)}

3. APPLICATION EVIDENCE:
\${formatList(validatedEvidence.applicationEvidence)}

4. CONCLUSION EVIDENCE:
\${formatList(validatedEvidence.conclusionEvidence)}
=== END STUDENT SUBMISSION ===`;

const oldStudentSection = `=== STUDENT SUBMISSION EVIDENCE (PASS 1 VALIDATED) ===
FORM & READABILITY METADATA:
- Word Count: \${structuralFormMetadata.wordCount}, Sentence Count: \${structuralFormMetadata.sentenceCount}

1. ANSWER EVIDENCE:
\${formatList(validatedEvidence.answerEvidence)}

2. RULE EVIDENCE:
\${formatList(validatedEvidence.ruleEvidence)}

3. APPLICATION EVIDENCE:
\${formatList(validatedEvidence.applicationEvidence)}

4. CONCLUSION EVIDENCE:
\${formatList(validatedEvidence.conclusionEvidence)}
=== END STUDENT EVIDENCE ===`;

if (content.includes(newStudentSection)) {
  content = content.replace(newStudentSection, oldStudentSection);
}

// 4. Ensure prompt calibration has clean continuous brackets (exact task-9259)
const currentRuleStart = '* RULE SCORING CALIBRATION:';
const currentAppEnd = '- 0 to 7 points: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE EXTRACTED FROM STUDENT]), or merely restates a stance/conclusion without any factual analysis.';

const startIdx = content.indexOf(currentRuleStart);
const endIdx = content.indexOf(currentAppEnd, startIdx);

if (startIdx !== -1 && endIdx !== -1) {
  const target = content.substring(startIdx, endIdx + currentAppEnd.length);
  const cleanCalibration = `* RULE SCORING CALIBRATION:
        - 25 to 30 points: Accurately states the governing statutory rule and legal requisites, with specific article citations or doctrine names. If RULE EVIDENCE contains the accurate governing statutory provision (e.g., Article 1767, Article 1769, etc.) and its legal requisites matching the reference benchmark, award between 25 and 30 points.
        - 18 to 24 points: Accurately articulates the governing legal concepts, statutory requisites, and doctrines in the student's own words or conceptual paraphrases, even without explicit "Article XXXX" citation numbers.
        - 8 to 17 points: Articulates a partial, vague, or incomplete rule that omits core statutory requisites.
        - 0 to 7 points: Governing rules are completely absent ([NO VALID EVIDENCE]), or the stated rule directly contradicts the Civil Code ground truth.
    - APPLICATION (0-30): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
      * Evaluate how well the reasoning demonstrates why the governing rule applies to these specific facts and transactions.
      * PHILIPPINE LEGAL REASONING BENCHMARK: A concise, direct syllogistic application of the rule to the material facts is the standard of excellence in Philippine legal scholarship. Do NOT penalize an answer for conciseness or lack of narrative padding if all operative facts are mapped to the statutory elements.
      * APPLICATION SCORING CALIBRATION:
        - 24 to 30 points: Complete factual syllogism connecting decisive scenario facts to the statutory elements, demonstrating why the rule yields the legal outcome. If APPLICATION EVIDENCE directly maps scenario facts to the statutory requisites (even concisely), award between 24 and 30 points.
        - 16 to 23 points: Direct factual application that addresses the main scenario facts with minor omissions in doctrinal explanation.
        - 8 to 15 points: Partial or weak factual analysis, or reasoning connecting facts to an erroneous premise.
        - 0 to 7 points: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE EXTRACTED FROM STUDENT]), or merely restates a stance/conclusion without any factual analysis.`;
  content = content.replace(target, cleanCalibration);
}

fs.writeFileSync(filePath, content, 'utf-8');
console.log('SUCCESS: Reset to clean task-9259 prompt structure.');
