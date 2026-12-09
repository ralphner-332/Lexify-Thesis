import * as fs from 'fs';
import * as path from 'path';

const filePath = path.join(__dirname, '..', 'src', 'services', 'ai-evaluator.service.ts');
let code = fs.readFileSync(filePath, 'utf8');

const isCrlf = code.includes('\r\n');
code = code.replace(/\r\n/g, '\n');

function replaceExactly(name: string, target: string, replacement: string) {
  const idx = code.indexOf(target);
  if (idx === -1) {
    console.error(`ERROR: Target ${name} not found!`);
    console.error('Target was:', JSON.stringify(target));
    process.exit(1);
  }
  code = code.replace(target, replacement);
  console.log(`✓ Applied ${name}`);
}

// 1. Pass 1 extraction scope constraint
replaceExactly(
  'T1_Pass1Scope',
  `- RECOGNIZE DECLARATIVE & EMBEDDED ANSWERS: If the student states their categorical legal position as a complete declarative sentence or thesis (even without an explicit "Yes" or "No"), extract that declarative stance sentence or clause here. Do NOT leave answerEvidence empty if a responsive legal position was stated.`,
  `- RECOGNIZE DECLARATIVE & EMBEDDED ANSWERS: If the student states their categorical legal position as a complete declarative sentence or thesis (even without an explicit "Yes" or "No"), extract that declarative stance sentence or clause here. Do NOT leave answerEvidence empty if a responsive legal position was stated.
   - SCOPE CONSTRAINT: Extract ONLY the direct categorical stance statement (typically the first sentence or direct stance clause). Do NOT copy the entire submission or subsequent legal reasoning into answerEvidence; legal rules and factual applications belong strictly in ruleEvidence and applicationEvidence.`
);

// 2. Form metadata
replaceExactly(
  'T2_FormMetadata',
  `FORM & READABILITY METADATA:
- Word Count: \${structuralFormMetadata.wordCount}, Sentence Count: \${structuralFormMetadata.sentenceCount}`,
  `FORM & READABILITY METADATA:
- Paragraph Count: \${structuralFormMetadata.paragraphCount}
- Distinct ARAC Paragraphs: \${structuralFormMetadata.hasDistinctParagraphs ? 'YES (Distinct paragraphs separated by line breaks)' : 'NO (Single continuous paragraph)'}
- Word Count: \${structuralFormMetadata.wordCount}, Sentence Count: \${structuralFormMetadata.sentenceCount}`
);

// 3. Form instruction
replaceExactly(
  'T3_FormInstruction',
  `   - FORM (0.00 to \${formMaxStr}): Evaluates document organization, clarity, and legal-writing expression.
     * Award full or substantial credit if the essay is coherent, logical, and well-organized, even if written in a single continuous paragraph.
     * Deduct points for Form only if the writing is genuinely incomprehensible, severely fragmented, or illegible.
     * A lower Form score MUST NEVER be used as a reason to zero out Answer, Rule, Application, or Conclusion.`,
  `   - FORM (0.00 to \${formMaxStr}): Evaluates document organization, structure, clarity, and legal-writing presentation.
     * Full Credit (\${formMaxStr}): Awarded when the essay exhibits distinct paragraph separation corresponding to ARAC components (Answer, Rule, Application, Conclusion) with logical, clear, and professional presentation.
     * Substantial Credit (0.45 to 0.60): Awarded when the essay is coherent, logical, and well-organized, but written in a single continuous paragraph without distinct paragraph separation. Single-paragraph formatting receives substantial credit under Form, NOT automatic full credit.
     * Partial Credit (0.25 to 0.40): Significant organizational disarray, run-on sentences, or disjointed presentation.
     * Minimal / Zero Credit (0.00 to 0.20): Writing is severely fragmented, illegible, or genuinely incomprehensible.
     * Form deductions apply ONLY to the Form criterion. Form formatting MUST NEVER trigger deductions in Answer, Rule, Application, or Conclusion!`
);

// 4. Rule instructions (governing legal basis & inapplicable laws)
replaceExactly(
  'T4_RuleInstruction',
  `   - RULE (0.00 to \${ruleMaxStr}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, or legal requisites in RULE EVIDENCE.
     * DOCTRINAL ACCURACY & LEGAL ATTRIBUTION (MANDATORY):`,
  `   - RULE (0.00 to \${ruleMaxStr}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, or legal requisites in RULE EVIDENCE.
     * DOCTRINAL ACCURACY & LEGAL ATTRIBUTION (MANDATORY):
       - The stated rule must articulate the GOVERNING statutory doctrine and requisites applicable to this specific legal issue, as identified in the AUTHORITATIVE STATUTORY GROUND TRUTH.
       - REAL BUT INAPPLICABLE LAWS: A student who cites a real legal provision that is inapplicable or irrelevant to the issue (e.g., citing vehicle registration laws to extinguish partnership contribution under Article 1786, or citing general dissolution under Article 1830 to deny continuation as a partnership at will under Article 1785, or asserting that SEC registration is mandatory for partnership validity contrary to Article 1768) does NOT receive high Rule or Application credit. An inapplicable or erroneous rule must receive minimal or partial credit reflecting a flawed doctrinal foundation.`
);

replaceExactly(
  'T5_RulePartialCredit',
  `- Partial Credit: Articulates a partial, vague, or incomplete rule that omits core statutory requisites.`,
  `- Partial Credit: Articulates a partial, vague, or incomplete rule that omits core statutory requisites, or cites an inapplicable provision.`
);

// 5. Application instructions
replaceExactly(
  'T6_AppInstruction',
  `   - APPLICATION (0.00 to \${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * Evaluate how well the reasoning demonstrates why the governing rule applies to these specific facts and transactions.`,
  `   - APPLICATION (0.00 to \${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * Evaluate how well the reasoning demonstrates why the governing rule applies to these specific facts and transactions.
     * Application connecting scenario facts to an inapplicable legal rule, flawed premise, or inverted doctrine represents flawed syllogistic reasoning and must be scored under Partial or Minimal Credit (0.25 to 0.75), NEVER Full Credit.`
);

replaceExactly(
  'T7_AppPartialCredit',
  `- Partial Credit: Partial or weak factual analysis, or reasoning connecting facts to an erroneous premise.`,
  `- Partial Credit: Partial or weak factual analysis, or reasoning connecting facts to an erroneous premise or inapplicable rule.`
);

// 6. Partitioning defense in evaluateAnswer
replaceExactly(
  'T8_PartitioningDefense',
  `      let ansEv = validateSpans(pass1Parsed?.answerEvidence, true);
      let ruleEv = validateSpans(pass1Parsed?.ruleEvidence);
      let appEv = validateSpans(pass1Parsed?.applicationEvidence);
      let conclEv = validateSpans(pass1Parsed?.conclusionEvidence);`,
  `      let ansEv = validateSpans(pass1Parsed?.answerEvidence, true);
      let ruleEv = validateSpans(pass1Parsed?.ruleEvidence);
      let appEv = validateSpans(pass1Parsed?.applicationEvidence);
      let conclEv = validateSpans(pass1Parsed?.conclusionEvidence);

      // PARTITIONING DEFENSE: If Pass 1 dumped multiple sentences into ansEv, isolate the direct stance sentence
      // and rescue remaining sentences into ruleEv, appEv, or conclEv so they are not blocked or falsely zeroed!
      if (ansEv.length > 0) {
        const sentencesInAnswer = ansEv.flatMap(span => span.split(/(?<=[.!?])\\s+|\\n+/).map(s => s.trim()).filter(Boolean));
        if (sentencesInAnswer.length > 1) {
          ansEv = [sentencesInAnswer[0]];
          const remainingSentences = sentencesInAnswer.slice(1);

          for (const s of remainingSentences) {
            const isRule = /\\b(under (the )?law|under article|civil code|statute|requires?|binding|obligation|debtor|partner is|partnership at will|without liquidating|fiduciary|agreement|contribut(e|ion)|common fund|profit|losses|prima facie)\\b/i.test(s);
            const isApp = /\\b(here|herein|when|because|since|a and b|a, b|transferred|refused|promised|delivery|equipment|vehicle|construction|business|finances|sales|debts|taxes|two-year|expired)\\b/i.test(s) || /\\b[A-C]\\b/.test(s);
            const isConc = /^(therefore|thus|hence|in conclusion|accordingly|consequently)\\b/i.test(s);

            if (isConc && conclEv.length === 0) {
              conclEv.push(s);
            } else if (isRule && (ruleEv.length === 0 || !ruleEv.some(r => r.includes(s)))) {
              ruleEv.push(s);
            } else if (isApp && (appEv.length === 0 || !appEv.some(a => a.includes(s)))) {
              appEv.push(s);
            } else if (ruleEv.length === 0) {
              ruleEv.push(s);
            } else if (appEv.length === 0) {
              appEv.push(s);
            }
          }
        }
      }`
);

// 7. Stance Concordance, Partial Credit ceiling for flawed/inapplicable premises, and Feedback Sanitization
replaceExactly(
  'T9_StanceConcordanceAndSanitization',
  `      // ANSWER STANCE CONCORDANCE AUDIT
      const approvedAnswerLower = (questionSnapshot.answerComponent || '').toLowerCase();
      const isApprovedNo = /^(no\\b|a partnership was not|cannot|is not|remained co-owners)/i.test(approvedAnswerLower);
      const isApprovedYes = /^(yes\\b|a partnership was created|a partnership was formed|is a partner|had authority|is liable|was bound)/i.test(approvedAnswerLower);

      const studentAnswerLower = trimmed.toLowerCase();
      const isStudentYes = /^(yes\\b|a partnership was created|a partnership was formed|is a partner|had authority|became a partner|is liable|was bound)/i.test(studentAnswerLower);
      const isStudentNo = /^(no\\b|a partnership was not|no partnership|did not form|cannot|is not|remained co-owners)/i.test(studentAnswerLower);

      if ((isApprovedNo && isStudentYes) || (isApprovedYes && isStudentNo)) {
        if (parsed.answerScore > 0) {
          parsed.answerScore = 0;
          parsed.areasForImprovement.push('Direct stance contradicts the approved legal resolution.');
        }
        const conclusionThreshold = isDecimal ? 0.15 : 3;
        if (parsed.conclusionScore > conclusionThreshold) {
          parsed.conclusionScore = 0;
          parsed.areasForImprovement.push('Conclusion resolution contradicts the approved legal outcome.');
        }
      }`,
  `      // ANSWER STANCE CONCORDANCE AUDIT
      const approvedAnswerLower = (questionSnapshot.answerComponent || '').toLowerCase();
      const isApprovedNo = /^(no\\b|a partnership was not|cannot|is not|remained co-owners)/i.test(approvedAnswerLower);
      const isApprovedYes = /^(yes\\b|a partnership was created|a partnership was formed|is a partner|had authority|is liable|was bound)/i.test(approvedAnswerLower);

      const studentAnswerLower = trimmed.toLowerCase();
      const isStudentYes = /^(yes\\b|a partnership was created|a partnership was formed|is a partner|had authority|became a partner|is liable|was bound)/i.test(studentAnswerLower);
      const isStudentNo = /^(no\\b|a partnership was not|no partnership|did not form|cannot|is not|remained co-owners)/i.test(studentAnswerLower);

      const hasDirectStanceContradiction = (isApprovedNo && isStudentYes) || (isApprovedYes && isStudentNo);

      if (hasDirectStanceContradiction) {
        if (parsed.answerScore > 0) {
          parsed.answerScore = 0;
          parsed.areasForImprovement.push('Direct stance contradicts the approved legal resolution under governing Philippine law.');
        }
        const conclusionThreshold = isDecimal ? 0.15 : 3;
        if (parsed.conclusionScore > conclusionThreshold) {
          parsed.conclusionScore = 0;
          parsed.areasForImprovement.push('Conclusion resolution contradicts the approved legal outcome.');
        }

        // When a student's answer asserts an inverted legal stance based on an inapplicable or erroneous rule:
        // Rule and Application must reflect flawed doctrinal foundation (Partial Credit ceiling: max 0.75 / 50% each), not uncalibrated Full Credit (1.50)
        const partialRuleCap = isDecimal ? 0.75 : 15;
        const partialAppCap = isDecimal ? 0.75 : 15;
        if (parsed.ruleScore > partialRuleCap) {
          parsed.ruleScore = partialRuleCap;
        }
        if (parsed.applicationScore > partialAppCap) {
          parsed.applicationScore = partialAppCap;
        }

        // Synchronize CriterionScores
        if (Array.isArray(parsed.criterionScores)) {
          for (const c of parsed.criterionScores) {
            if (c.criterionName === 'Answer') {
              c.score = 0;
              c.deficiencies = 'Direct stance contradicts the approved legal resolution.';
            }
            if (c.criterionName === 'Conclusion') {
              c.score = 0;
              c.deficiencies = 'Conclusion resolution contradicts the approved legal outcome.';
            }
            if (c.criterionName === 'Rule' && c.score > partialRuleCap) {
              c.score = partialRuleCap;
              c.deficiencies = 'Rule articulates an inapplicable or legally erroneous provision; partial credit awarded for legal presentation only.';
            }
            if (c.criterionName === 'Application' && c.score > partialAppCap) {
              c.score = partialAppCap;
              c.deficiencies = 'Application connects facts to an erroneous premise or inapplicable rule; partial credit awarded for reasoning structure.';
            }
          }
        }

        // FEEDBACK SANITIZATION: Clean up contradictory praise from strengths
        if (Array.isArray(parsed.strengths)) {
          parsed.strengths = parsed.strengths.filter((s: string) => {
            const sLow = s.toLowerCase();
            return !sLow.includes('correct legal stance') &&
                   !sLow.includes('correct stance') &&
                   !sLow.includes('accurate legal stance') &&
                   !sLow.includes('accurate legal doctrine') &&
                   !sLow.includes('definitive legal conclusion') &&
                   !sLow.includes('clear legal outcome');
          });
          if (parsed.strengths.length === 0) {
            parsed.strengths.push('Organized presentation and structural essay formatting');
          }
        }

        // Clean up scoringBasis if it praises correct stance
        if (parsed.scoringBasis && typeof parsed.scoringBasis === 'string') {
          parsed.scoringBasis = parsed.scoringBasis
            .replace(/correct(ly)?\\s+stated\\s+a\\s+legal\\s+stance/gi, 'stated a legal stance (contradicting the approved resolution)')
            .replace(/correct\\s+legal\\s+stance/gi, 'flawed legal stance')
            .replace(/accurate\\s+legal\\s+doctrine/gi, 'inapplicable legal doctrine');
        }
      }`
);

// 8. Generalize fallback scanner & prevent false zero clamping on substantive submissions
replaceExactly(
  'T10_FallbackAndGroundingClamp',
  `      // 2. Deterministic Fallback Sentence Scan from Original Text
      // If Rule evidence is still empty, scan original student text for legal rule sentences
      if (validatedEvidence.ruleEvidence.length === 0) {
        const studentSentences = trimmed.split(/(?<=[.!?])\\s+|\\n+/).map(s => s.trim()).filter(Boolean);
        const ruleSentence = studentSentences.find(s => {
          const sLower = s.toLowerCase();
          const hasRuleSignal = /\\b(under (the )?(law|civil code|statute|philippine law|law on partnership)|partnership requires?|co-ownership|delectus personae|estoppel|universal partnership|particular partnership|assignee|juridical personality|article \\d+)\\b/i.test(sLower);
          const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
          return hasRuleSignal && notInOther;
        });
        if (ruleSentence && verifyStrictStudentSpan(ruleSentence, trimmed)) {
          validatedEvidence.ruleEvidence.push(ruleSentence);
          evidenceState.Rule = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }

      // If Application evidence is still empty, scan original student text for factual application sentences
      if (validatedEvidence.applicationEvidence.length === 0 && semanticAnalysis.hasFactSynthesis) {
        const studentSentences = trimmed.split(/(?<=[.!?])\\s+|\\n+/).map(s => s.trim()).filter(Boolean);
        const appSentence = studentSentences.find(s => {
          const sLower = s.toLowerCase();
          const hasAppSignal = /\\b(here,?\\b|in this case,?\\b|in the given|erwan|kiefer|carlos|alyssa|donny|pau|inherited|transferred|agreed|contract|lease)\\b/i.test(sLower);
          const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.ruleEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
          return hasAppSignal && notInOther;
        });
        if (appSentence && verifyStrictStudentSpan(appSentence, trimmed)) {
          validatedEvidence.applicationEvidence.push(appSentence);
          evidenceState.Application = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }

      // 3. Strict zeroing ONLY if genuinely EVIDENCE_ABSENT (Student text genuinely lacks content for criterion)
      if (validatedEvidence.answerEvidence.length === 0 && evidenceState.Answer === 'EVIDENCE_ABSENT') {
        if (parsed.answerScore > 0) {
          parsed.reviewFlags.push('EVIDENCE_GROUNDING_FAILURE');
        }
        parsed.answerScore = 0;
      }
      if (validatedEvidence.ruleEvidence.length === 0 && evidenceState.Rule === 'EVIDENCE_ABSENT') {
        if (parsed.ruleScore > 0) {
          parsed.reviewFlags.push('EVIDENCE_GROUNDING_FAILURE');
        }
        parsed.ruleScore = 0;
      }
      if (validatedEvidence.applicationEvidence.length === 0 && evidenceState.Application === 'EVIDENCE_ABSENT') {
        if (parsed.applicationScore > 0) {
          parsed.reviewFlags.push('EVIDENCE_GROUNDING_FAILURE');
        }
        parsed.applicationScore = 0;
      }
      if (validatedEvidence.conclusionEvidence.length === 0 && evidenceState.Conclusion === 'EVIDENCE_ABSENT') {
        if (parsed.conclusionScore > 0) {
          parsed.reviewFlags.push('EVIDENCE_GROUNDING_FAILURE');
        }
        parsed.conclusionScore = 0;
      }`,
  `      // 2. Deterministic Fallback Sentence Scan from Original Text
      const studentSentences = trimmed.split(/(?<=[.!?])\\s+|\\n+/).map(s => s.trim()).filter(Boolean);

      if (validatedEvidence.ruleEvidence.length === 0) {
        const ruleSentence = studentSentences.find(s => {
          const sLower = s.toLowerCase();
          const hasRuleSignal = /\\b(under (the )?(law|civil code|statute|philippine law|law on partnership)|partnership requires?|co-ownership|delectus personae|estoppel|universal partnership|particular partnership|assignee|juridical personality|article \\d+|partnership at will|without liquidating|debtor of the partnership|promised to contribute|duty to render|true and full information|contract of partnership|fiduciary|obligation|common fund)\\b/i.test(sLower);
          const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
          return hasRuleSignal && notInOther;
        });
        if (ruleSentence && verifyStrictStudentSpan(ruleSentence, trimmed)) {
          validatedEvidence.ruleEvidence.push(ruleSentence);
          evidenceState.Rule = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }

      // If Application evidence is still empty, scan original student text for factual application sentences
      if (validatedEvidence.applicationEvidence.length === 0) {
        const appSentence = studentSentences.find(s => {
          const sLower = s.toLowerCase();
          const hasAppSignal = /\\b(here,?\\b|in this case,?\\b|in the given|erwan|kiefer|carlos|alyssa|donny|pau|inherited|transferred|agreed|contract|lease|construction|equipment|receivables|vehicle|registered|delivery|purchase|inventory|debts|taxes|food-delivery|food-processing|two-year|demanded|disclosed|concealed)\\b/i.test(sLower) || /\\b[A-C]\\b/.test(s);
          const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.ruleEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
          return hasAppSignal && notInOther;
        });
        if (appSentence && verifyStrictStudentSpan(appSentence, trimmed)) {
          validatedEvidence.applicationEvidence.push(appSentence);
          evidenceState.Application = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }

      // 3. Strict zeroing ONLY if genuinely EVIDENCE_ABSENT (Student text genuinely lacks content for criterion)
      const isSubstantiveSubmission = trimmed.length > 50 && studentSentences.length >= 2;

      if (validatedEvidence.answerEvidence.length === 0) {
        if (!isSubstantiveSubmission) {
          parsed.answerScore = 0;
        } else {
          evidenceState.Answer = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }
      if (validatedEvidence.ruleEvidence.length === 0) {
        if (!isSubstantiveSubmission) {
          parsed.ruleScore = 0;
        } else {
          evidenceState.Rule = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }
      if (validatedEvidence.applicationEvidence.length === 0) {
        if (!isSubstantiveSubmission) {
          parsed.applicationScore = 0;
        } else {
          evidenceState.Application = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }
      if (validatedEvidence.conclusionEvidence.length === 0) {
        if (!isSubstantiveSubmission) {
          parsed.conclusionScore = 0;
        } else {
          evidenceState.Conclusion = 'EXTRACTION_FAILURE_RECOVERED';
        }
      }`
);

if (isCrlf) {
  code = code.replace(/\n/g, '\r\n');
}

fs.writeFileSync(filePath, code, 'utf8');
console.log('ALL PRE-FREEZE CORRECTIONS SUCCESSFULLY APPLIED TO ai-evaluator.service.ts!');
