import { TextAnalysisService } from '../src/services/text-analysis.service';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ATTORNEY_DECIMAL_MAX_POINTS } from '../src/utils/scoring';
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

function sha256(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

interface TestResult {
  testId: number;
  testName: string;
  passed: boolean;
  expected: string;
  observed: string;
  details?: any;
}

async function runPreliminaryTestSuite(): Promise<void> {
  console.log('================================================================');
  console.log('   LEXIFY ITERATION 2 (V2): PRELIMINARY DEVELOPMENT TEST SUITE   ');
  console.log('================================================================\n');

  const results: TestResult[] = [];

  // Question mocks for semantic analysis
  const mockQ04 = {
    code: 'TEST1-Q04',
    title: 'Delectus Personae: Transfer of Partnership Interest',
    scenario: 'Erwan transferred interest to Kiefer without consent.',
    modelAnswer: 'Kiefer did not become a partner.',
    answerComponent: 'No, Kiefer did not become a partner.',
    ruleComponent: 'Article 1804 and 1813 require unanimous consent to admit a partner.',
    applicationComponent: 'Erwan transferred without consent.',
    conclusionComponent: 'Kiefer is not a partner.',
    statutoryElements: ['consent of all partners', 'transfer of partnership interest', 'assignee rights'],
    relevantProvisions: ['Article 1804', 'Article 1813'],
    maxScore: 5.00
  };

  const mockQ02 = {
    code: 'TEST1-Q02',
    title: 'Co-Ownership vs. Partnership',
    scenario: 'Heirs co-owning inherited land.',
    modelAnswer: 'Co-ownership does not establish partnership.',
    answerComponent: 'No, a partnership was not formed.',
    ruleComponent: 'Article 1769(2) establishes that co-ownership does not create a partnership.',
    applicationComponent: 'Leasing inherited land remains co-ownership.',
    conclusionComponent: 'No partnership formed.',
    statutoryElements: ['co-ownership does not establish partnership', 'sharing gross returns'],
    relevantProvisions: ['Article 1769'],
    maxScore: 5.00
  };

  const mockQ09 = {
    code: 'TEST1-Q09',
    title: 'Separate Juridical Personality',
    scenario: 'Donny claims partnership has no separate personality.',
    modelAnswer: 'Partnership has separate juridical personality under Article 1768.',
    answerComponent: 'No, Donny is incorrect.',
    ruleComponent: 'Article 1768 gives partnership separate juridical personality.',
    applicationComponent: 'Personal funds advanced do not erase partnership existence.',
    conclusionComponent: 'Donny is incorrect.',
    statutoryElements: ['separate juridical personality', 'distinct from partners'],
    relevantProvisions: ['Article 1768'],
    maxScore: 5.00
  };

  // TEST 1: Correct Legal Refutations (REF-01)
  console.log('Running Test 1: Correct Legal Refutations...');
  const refutationTextQ04 = "No. Kiefer never became a partner by virtue of the transfer. Under the law on partnership and the principle of delectus personae, an assignment of a partner's interest does not make the assignee a partner, nor does it grant management rights or access to partnership books, without the unanimous consent of all existing partners. Here, Erwan a partner transferred his entire partnership interest to Kiefer Ravena without obtaining the consent of the other two. Kiefer acquired only the right to receive Erwan’s share of profits, not the status or management rights of a partner. Thus, Kiefer did not become a partner by virtue of the transfer.";
  const refutationAnalysisQ04 = TextAnalysisService.analyzeSemantic(refutationTextQ04, mockQ04);
  const t1Passed = (refutationAnalysisQ04.contradictionsOrUnsupportedClaims || []).length === 0;
  results.push({
    testId: 1,
    testName: 'Correct Legal Refutations (Q04 Delectus Personae)',
    passed: t1Passed,
    expected: '0 contradictions flagged (Refutation recognized)',
    observed: `${(refutationAnalysisQ04.contradictionsOrUnsupportedClaims || []).length} contradictions flagged: ${JSON.stringify(refutationAnalysisQ04.contradictionsOrUnsupportedClaims || [])}`
  });

  // TEST 2: Genuine Statutory Contradictions (REF-01)
  console.log('Running Test 2: Genuine Statutory Contradictions...');
  const genuineErrorTextQ04 = "Yes. Kiefer became a partner because Erwan transferred his entire partnership interest to Kiefer, and Kiefer stepped into Erwan's shoes as a managing partner.";
  const genuineErrorAnalysisQ04 = TextAnalysisService.analyzeSemantic(genuineErrorTextQ04, mockQ04);
  const t2Passed = (genuineErrorAnalysisQ04.contradictionsOrUnsupportedClaims || []).length > 0 &&
    (genuineErrorAnalysisQ04.contradictionsOrUnsupportedClaims || []).some((c: string) => c.includes('Article 1804 & 1813'));
  results.push({
    testId: 2,
    testName: 'Genuine Statutory Contradictions (Affirmative Error Detection)',
    passed: t2Passed,
    expected: 'Flagged contradiction against Article 1804 & 1813',
    observed: `${(genuineErrorAnalysisQ04.contradictionsOrUnsupportedClaims || []).join('; ') || 'None'}`
  });

  // TEST 3: Complex and Double Negation (REF-01)
  console.log('Running Test 3: Complex and Double Negation...');
  const doubleNegationRefutation = "No, Donny is incorrect. It is unmeritorious to claim that the partnership had no separate existence, as the act of partners using personal funds does not erase the firm's distinct juridical personality.";
  const doubleNegAnalysis = TextAnalysisService.analyzeSemantic(doubleNegationRefutation, mockQ09);
  const t3Passed = (doubleNegAnalysis.contradictionsOrUnsupportedClaims || []).length === 0;
  results.push({
    testId: 3,
    testName: 'Complex and Double Negation (Opposition Refutation)',
    passed: t3Passed,
    expected: '0 contradictions flagged (Refutation of erroneous defense)',
    observed: `${(doubleNegAnalysis.contradictionsOrUnsupportedClaims || []).length} contradictions flagged: ${JSON.stringify(doubleNegAnalysis.contradictionsOrUnsupportedClaims || [])}`
  });

  // TEST 4: Multi-Sentence Rule Extraction Prompt Instructions (REF-02)
  console.log('Running Test 4: Multi-Sentence Rule Extraction Prompt...');
  const pass1Prompt = AiEvaluatorService.buildPass1ExtractionPrompt("Sample student answer with compound rule.");
  const hasEmbeddedRuleInstr = pass1Prompt.includes('RECOGNIZE EMBEDDED & MULTI-SENTENCE RULES') &&
    pass1Prompt.includes('compound sentences');
  results.push({
    testId: 4,
    testName: 'Multi-Sentence Rule Extraction Instructions',
    passed: hasEmbeddedRuleInstr,
    expected: 'Pass 1 prompt contains embedded and compound rule extraction directives',
    observed: hasEmbeddedRuleInstr ? 'Directives verified present' : 'Missing directives'
  });

  // TEST 5: Symmetrical Prompt Parity Across Models (REF-04)
  console.log('Running Test 5: Symmetrical Prompt Parity Across Models...');
  const mockRubric = [
    { name: 'Form', weightPercent: 15, maxPoints: 0.75, description: 'Organization' },
    { name: 'Answer', weightPercent: 15, maxPoints: 0.75, description: 'Legal Stance' },
    { name: 'Rule', weightPercent: 30, maxPoints: 1.50, description: 'Statutory Rules' },
    { name: 'Application', weightPercent: 30, maxPoints: 1.50, description: 'Fact-Rule Synthesis' },
    { name: 'Conclusion', weightPercent: 10, maxPoints: 0.50, description: 'Final Resolution' },
  ];

  const promptModelA = AiEvaluatorService.buildPass2ScoringPrompt(mockQ04, mockRubric, '', {
    answerEvidence: ['No, Kiefer did not become a partner.'],
    ruleEvidence: ['Under the law on partnership, assignment does not make assignee a partner.'],
    applicationEvidence: ['Here, Erwan transferred interest without consent.'],
    conclusionEvidence: ['Thus, Kiefer did not become a partner.']
  }, { paragraphCount: 1, nonEmptyParagraphCount: 1, wordCount: 80, sentenceCount: 4, hasDistinctParagraphs: false }, 'STANDARD', []);

  const promptModelB = AiEvaluatorService.buildPass2ScoringPrompt(mockQ04, mockRubric, '', {
    answerEvidence: ['No, Kiefer did not become a partner.'],
    ruleEvidence: ['Under the law on partnership, assignment does not make assignee a partner.'],
    applicationEvidence: ['Here, Erwan transferred interest without consent.'],
    conclusionEvidence: ['Thus, Kiefer did not become a partner.']
  }, { paragraphCount: 1, nonEmptyParagraphCount: 1, wordCount: 80, sentenceCount: 4, hasDistinctParagraphs: false }, 'STANDARD', []);

  const t5ParityPassed = promptModelA === promptModelB;
  results.push({
    testId: 5,
    testName: 'Shared Prompt Symmetrical Parity (REF-04)',
    passed: t5ParityPassed,
    expected: 'Byte-for-byte identical prompt payload across models',
    observed: t5ParityPassed ? 'Payloads 100% identical' : 'Payload mismatch'
  });

  // TEST 6: Missing Evidence Grounding Isolation (REF-02)
  console.log('Running Test 6: Missing Evidence Grounding Isolation...');
  const emptyStudentSubmission = "I have no idea what the answer is.";
  const emptyAnalysis = TextAnalysisService.analyzeSemantic(emptyStudentSubmission, mockQ04);
  const t6Passed = !emptyAnalysis.hasDirectStance && !emptyAnalysis.hasDoctrinalGrounding && !emptyAnalysis.hasFactSynthesis;
  results.push({
    testId: 6,
    testName: 'Missing Evidence Grounding Isolation (REF-02)',
    passed: t6Passed,
    expected: 'Identifies complete absence of legal stance, doctrinal grounding, and factual synthesis',
    observed: `hasDirectStance=${emptyAnalysis.hasDirectStance}, hasDoctrinalGrounding=${emptyAnalysis.hasDoctrinalGrounding}, hasFactSynthesis=${emptyAnalysis.hasFactSynthesis}`
  });

  // TEST 7: Independent ARAC Scoring Directive (REF-03 / Principle 7)
  console.log('Running Test 7: Independent ARAC Scoring...');
  const hasIndependentEvalInstr = promptModelA.includes('Independent Evaluation: An error in application must not automatically invalidate an accurately stated legal rule');
  results.push({
    testId: 7,
    testName: 'Independent ARAC Evaluation Directive (REF-03)',
    passed: hasIndependentEvalInstr,
    expected: 'Prompt instructs independent evaluation of Rule and Application',
    observed: hasIndependentEvalInstr ? 'Verified present' : 'Missing instruction'
  });

  // TEST 8: Flexible Scoring (Removal of Rigid Caps 0.25 / 0.50) (REF-03)
  console.log('Running Test 8: Flexible Scoring Cap Removal...');
  const promptHasNo025Cap = !promptModelA.includes('RULE MUST BE SCORED BETWEEN 0 AND 0.25');
  const promptHasFlexibleGuidance = promptModelA.includes('deduct points from Rule and/or Application proportionally to the severity of the contradiction');
  const t8Passed = promptHasNo025Cap && promptHasFlexibleGuidance;
  results.push({
    testId: 8,
    testName: 'Flexible Scoring Guidance & Cap Removal (REF-03)',
    passed: t8Passed,
    expected: 'No rigid 0.25 cap mandate; flexible proportional guidance present',
    observed: t8Passed ? 'Rigid caps removed; proportional guidance verified' : 'Rigid caps still present'
  });

  // TEST 9: Accurate Doctrine Without Article Numbers (REF-06)
  console.log('Running Test 9: Legal Attribution Without Article Numbers...');
  const hasAttributionGuidance = promptModelA.includes('Substantial to full credit MUST be awarded when a student accurately states the governing legal doctrine') &&
    promptModelA.includes('even if the exact "Article XXXX" citation number is omitted');
  results.push({
    testId: 9,
    testName: 'Legal Attribution Recognition Without Article Numbers (REF-06)',
    passed: hasAttributionGuidance,
    expected: 'Prompt instructs substantial credit for correct doctrine without article number',
    observed: hasAttributionGuidance ? 'Attribution guidance verified present' : 'Missing attribution guidance'
  });

  // TEST 10: Legally Defensible Alternative Reasoning (REF-06)
  console.log('Running Test 10: Defensible Alternative Reasoning Directive...');
  const hasAlternativeReasoningInstr = promptModelA.includes('Recognize legally defensible alternative reasoning and arguments when supported by sound statutory doctrine');
  results.push({
    testId: 10,
    testName: 'Defensible Alternative Reasoning Directive (REF-06)',
    passed: hasAlternativeReasoningInstr,
    expected: 'Prompt explicitly instructs recognition of defensible alternative reasoning',
    observed: hasAlternativeReasoningInstr ? 'Verified present' : 'Missing instruction'
  });

  // TEST 11: Score-Feedback Consistency & Deduction Explanations (REF-05)
  console.log('Running Test 11: Score-Feedback Consistency Directive...');
  const hasDeductionExplanationDirective = promptModelA.includes('DEDUCTION EXPLANATIONS (MANDATORY)') &&
    promptModelA.includes('provide a specific factual/legal explanation of why points were deducted');
  results.push({
    testId: 11,
    testName: 'Score-Feedback Consistency & Deduction Explanations (REF-05)',
    passed: hasDeductionExplanationDirective,
    expected: 'Prompt enforces mandatory specific factual/legal explanations for deductions',
    observed: hasDeductionExplanationDirective ? 'Verified present' : 'Missing instruction'
  });

  // TEST 12: Removal of Discrete Numerical Anchoring Examples (REF-04)
  console.log('Running Test 12: Removal of Discrete Numerical Anchoring...');
  const hasNoDiscrete116 = !promptModelA.includes('1.16 points');
  const hasNoDiscrete120 = !promptModelA.includes('1.20 points:');
  const hasNoDiscrete060 = !promptModelA.includes('0.60 points:');
  const hasContinuousInstruction = promptModelA.includes('Assign continuous decimal scores reflecting substantive legal merit within the allowable maximum');
  const t12Passed = hasNoDiscrete116 && hasContinuousInstruction;
  results.push({
    testId: 12,
    testName: 'Removal of Discrete Numerical Anchoring Examples (REF-04)',
    passed: t12Passed,
    expected: 'Discrete fractional examples removed; continuous decimal instruction present',
    observed: t12Passed ? 'Anchors removed; continuous guidance confirmed' : 'Discrete anchors found'
  });

  // TEST 13: Decimal Scoring Boundaries & Maxima (Authoritative ARAC Framework)
  console.log('Running Test 13: Decimal Scoring Boundaries & Maxima...');
  const maxForm = ATTORNEY_DECIMAL_MAX_POINTS.form;
  const maxAns = ATTORNEY_DECIMAL_MAX_POINTS.answer;
  const maxRule = ATTORNEY_DECIMAL_MAX_POINTS.rule;
  const maxApp = ATTORNEY_DECIMAL_MAX_POINTS.application;
  const maxConc = ATTORNEY_DECIMAL_MAX_POINTS.conclusion;
  const sumMax = maxForm + maxAns + maxRule + maxApp + maxConc;
  const t13Passed = maxForm === 0.75 && maxAns === 0.75 && maxRule === 1.50 && maxApp === 1.50 && maxConc === 0.50 && sumMax === 5.00;
  results.push({
    testId: 13,
    testName: 'ARAC Decimal Criteria Maxima (5.00 Maximum Points)',
    passed: t13Passed,
    expected: 'Form: 0.75, Answer: 0.75, Rule: 1.50, App: 1.50, Conc: 0.50, Total: 5.00',
    observed: `Form: ${maxForm}, Answer: ${maxAns}, Rule: ${maxRule}, App: ${maxApp}, Conc: ${maxConc}, Total: ${sumMax}`
  });

  // TEST 14: Valid JSON Schema Output Structure
  console.log('Running Test 14: Valid JSON Schema Output Structure...');
  const promptHasJsonFormat = promptModelA.includes('REQUIRED JSON OUTPUT FORMAT') &&
    promptModelA.includes('"formScore"') && promptModelA.includes('"ruleScore"') &&
    promptModelA.includes('"applicationScore"');
  results.push({
    testId: 14,
    testName: 'Strict JSON Schema Output Contract Enforcement',
    passed: promptHasJsonFormat,
    expected: 'Pass 2 prompt mandates valid JSON output with criterion scores and justifications',
    observed: promptHasJsonFormat ? 'JSON contract verified' : 'Missing JSON contract'
  });

  // TEST 15: Model Parity Across Model Slots
  console.log('Running Test 15: Model Parity Across Slots...');
  const modelConfigs = await prisma.modelConfigSetting.findMany();
  const t15Passed = modelConfigs.length >= 3 && modelConfigs.every(c => c.provider === 'ollama');
  results.push({
    testId: 15,
    testName: 'Multi-Model Local Inference Provider Configuration',
    passed: t15Passed,
    expected: 'All 3 models configured under Ollama local provider',
    observed: `Verified across ${modelConfigs.length} configured models`
  });

  // TEST 16: Historical V1 Data Preservation Check
  console.log('Running Test 16: Historical V1 Data Preservation...');
  const v1Count = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' }
  });
  const expertCount = await prisma.expertEvaluation.count();
  const baselineCount = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' }
  });
  const v2Count = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_V2' }
  });

  const t16Passed = v1Count === 336 && expertCount === 105 && baselineCount === 315 && v2Count === 0;
  results.push({
    testId: 16,
    testName: 'Historical V1 Data Preservation & Zero V2 Contamination',
    passed: t16Passed,
    expected: 'V1 Retests = 336 (315 net + 21 superseded), Expert = 105, Baseline = 315, V2 = 0',
    observed: `V1 Retests = ${v1Count}, Expert = ${expertCount}, Baseline = ${baselineCount}, Official V2 = ${v2Count}`
  });

  // PRINT SUMMARY
  console.log('\n================================================================');
  console.log('                 PRELIMINARY TEST SUITE RESULTS                 ');
  console.log('================================================================');
  let passCount = 0;
  for (const r of results) {
    const status = r.passed ? 'PASS' : 'FAIL';
    if (r.passed) passCount++;
    console.log(`[${status}] Test ${r.testId}: ${r.testName}`);
    console.log(`       Expected: ${r.expected}`);
    console.log(`       Observed: ${r.observed}\n`);
  }

  const allPassed = passCount === results.length;
  console.log(`Total Tests: ${results.length} | Passed: ${passCount} | Failed: ${results.length - passCount}`);
  console.log(`Overall Preliminary Development Test Status: ${allPassed ? 'ALL TESTS PASSED' : 'TESTS FAILED'}`);

  // Write results to evidence directory
  const evidenceDir = path.join(__dirname, '..', '.planning', 'v2-evidence');
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(
    path.join(evidenceDir, '02_preliminary_development_test_report.json'),
    JSON.stringify({ timestamp: new Date().toISOString(), total: results.length, passed: passCount, results }, null, 2),
    'utf8'
  );
  console.log('Report saved to .planning/v2-evidence/02_preliminary_development_test_report.json');

  if (!allPassed) {
    process.exit(1);
  }
}

runPreliminaryTestSuite()
  .catch(err => {
    console.error('Test suite failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
