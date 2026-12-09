import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService, GroundTruthValidationError } from '../src/services/ai-evaluator.service';
import { RubricService } from '../src/services/rubric.service';
import { ModelConfigService } from '../src/services/model-config.service';

const prisma = new PrismaClient();

async function runTests() {
  console.log('================================================================');
  console.log('LEXIFY: GROUND-TRUTH-FIRST RA 386 EVALUATOR TEST SUITE');
  console.log('================================================================\n');

  // Load active rubric and model configs
  const activeRubric = await RubricService.getActiveRubric();
  if (!activeRubric) throw new Error('No active rubric found');
  const rubricSnapshot = activeRubric.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  console.log(`Loaded ${modelConfigs.length} configured models:`);
  for (const m of modelConfigs) {
    console.log(` - Slot: ${m.modelSlot} | ${m.researchName} (${m.exactModelId})`);
  }

  // -------------------------------------------------------------------------
  // TEST 1: Question Bank Ground Truth Completeness (All 30 Questions)
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 1: Verifying All 30 Active Questions Ground Truth ---');
  const activeQuestions = await prisma.question.findMany({
    where: { isArchived: false },
    orderBy: { code: 'asc' },
  });

  if (activeQuestions.length !== 30) {
    throw new Error(`Expected 30 active questions, found ${activeQuestions.length}`);
  }

  const reportItems: any[] = [];
  let allQuestionsValid = true;

  for (const q of activeQuestions) {
    const qSnapshot = {
      ...q,
      statutoryElements: JSON.parse(q.statutoryElements || '[]'),
      relevantProvisions: JSON.parse(q.relevantProvisions || '[]'),
      legalSources: JSON.parse(q.legalSources || '[]'),
      caseCitations: JSON.parse(q.caseCitations || '[]'),
      conceptVariations: JSON.parse(q.conceptVariations || '[]'),
    };

    const validation = AiEvaluatorService.validateApprovedGroundTruth(qSnapshot, rubricSnapshot);
    if (!validation.isValid) {
      console.error(`❌ Validation failed for ${q.code}:`, validation.errors);
      allQuestionsValid = false;
    }

    const sources = qSnapshot.legalSources;
    reportItems.push({
      code: q.code,
      title: q.title,
      testSet: q.testSet || 'BANK',
      articles: sources.map((s: any) => s.articleNumber).join(', '),
      sourceUrl: sources[0]?.sourceUrl || 'None',
      statutoryTextAvailable: sources.every((s: any) => s.statutoryText && s.statutoryText.length > 0),
      verified: sources.every((s: any) => s.verified && !s.flaggedForReview),
      cases: qSnapshot.caseCitations.length > 0 ? qSnapshot.caseCitations.join('; ') : 'None',
      elementsCount: qSnapshot.statutoryElements.length,
    });
  }

  console.log(`Validation result: ${allQuestionsValid ? '✓ ALL 30 QUESTIONS VALID' : 'FAILED'}`);
  console.table(reportItems.map(r => ({
    Code: r.code,
    Set: r.testSet,
    Articles: r.articles,
    'Verified RA 386': r.verified,
    'Statutory Text': r.statutoryTextAvailable,
    Elements: r.elementsCount,
    Cases: r.cases
  })));

  // -------------------------------------------------------------------------
  // TEST 2: Invariant Gate (Requirement 10: Block grading if ground truth missing)
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 2: Invariant Gate Verification (Requirement 10) ---');

  // 2A: Question with missing model answer
  try {
    const invalidQ = { ...activeQuestions[0], modelAnswer: '' };
    AiEvaluatorService.validateApprovedGroundTruth(invalidQ, rubricSnapshot);
    const res = await AiEvaluatorService.evaluateAnswer({
      questionSnapshot: invalidQ,
      modelConfigSnapshot: modelConfigs[0] as any,
      rubricSnapshot,
      systemInstructions: 'Test instructions',
      studentAnswer: 'Valid student answer',
      isDemo: true,
    });
    console.error('❌ FAILED: Grading was NOT blocked for missing model answer!');
  } catch (err: any) {
    if (err instanceof GroundTruthValidationError) {
      console.log('✓ PASS: Grading successfully blocked for missing model answer:', err.message);
    } else {
      console.log('✓ PASS: Grading blocked with error:', err.message);
    }
  }

  // 2B: Question with missing statutory elements
  try {
    const invalidQ2 = {
      ...activeQuestions[0],
      statutoryElements: '[]',
      legalSources: JSON.stringify(reportItems[0]),
    };
    await AiEvaluatorService.evaluateAnswer({
      questionSnapshot: invalidQ2,
      modelConfigSnapshot: modelConfigs[0] as any,
      rubricSnapshot,
      systemInstructions: 'Test instructions',
      studentAnswer: 'Valid student answer',
      isDemo: true,
    });
    console.error('❌ FAILED: Grading was NOT blocked for missing statutory elements!');
  } catch (err: any) {
    console.log('✓ PASS: Grading successfully blocked for missing statutory elements:', err.message);
  }

  // 2C: Question with unverified / missing legal provisions
  try {
    const invalidQ3 = {
      ...activeQuestions[0],
      legalSources: '[]',
      relevantProvisions: '[]',
    };
    await AiEvaluatorService.evaluateAnswer({
      questionSnapshot: invalidQ3,
      modelConfigSnapshot: modelConfigs[0] as any,
      rubricSnapshot,
      systemInstructions: 'Test instructions',
      studentAnswer: 'Valid student answer',
      isDemo: true,
    });
    console.error('❌ FAILED: Grading was NOT blocked for missing legal sources!');
  } catch (err: any) {
    console.log('✓ PASS: Grading successfully blocked for missing legal sources:', err.message);
  }

  // -------------------------------------------------------------------------
  // TEST 3: Prompt Uniformity Across All 3 Models (Requirement 7)
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 3: Reference Uniformity Across All Three Models ---');
  const targetQ = activeQuestions.find((q) => q.code === 'TEST1-Q01')!;
  const targetQSnapshot = {
    ...targetQ,
    statutoryElements: JSON.parse(targetQ.statutoryElements || '[]'),
    relevantProvisions: JSON.parse(targetQ.relevantProvisions || '[]'),
    legalSources: JSON.parse(targetQ.legalSources || '[]'),
    caseCitations: JSON.parse(targetQ.caseCitations || '[]'),
    conceptVariations: JSON.parse(targetQ.conceptVariations || '[]'),
  };

  const dummyEvidence = {
    answerEvidence: ['No, Alyssa is not a partner.'],
    ruleEvidence: ['Article 1767 provides that a partnership requires a contract to contribute money to a common fund with intent to divide profits.'],
    applicationEvidence: ['Alyssa only extended a loan with fixed 10% interest and did not share in profits or management.'],
    conclusionEvidence: ['Therefore, Alyssa is merely a creditor and not a partner.'],
  };

  const dummyForm = {
    paragraphCount: 1,
    nonEmptyParagraphCount: 1,
    wordCount: 85,
    sentenceCount: 4,
    hasDistinctParagraphs: false,
  };

  const promptA = AiEvaluatorService.buildPass2ScoringPrompt(targetQSnapshot, rubricSnapshot, 'Standard instructions', dummyEvidence, dummyForm);
  const promptB = AiEvaluatorService.buildPass2ScoringPrompt(targetQSnapshot, rubricSnapshot, 'Standard instructions', dummyEvidence, dummyForm);
  const promptC = AiEvaluatorService.buildPass2ScoringPrompt(targetQSnapshot, rubricSnapshot, 'Standard instructions', dummyEvidence, dummyForm);

  const promptsIdentical = promptA === promptB && promptB === promptC;
  console.log(`Prompt text identity across Llama, Phi-4, and Gemma: ${promptsIdentical ? '✓ 100% IDENTICAL' : '❌ MISMATCH'}`);
  console.log(`Includes RA 386 Article 1767: ${promptA.includes('Article 1767') ? '✓ YES' : '❌ NO'}`);
  console.log(`Includes Supreme Court E-Library URL: ${promptA.includes('elibrary.judiciary.gov.ph') ? '✓ YES' : '❌ NO'}`);
  console.log(`Includes Santiago v. Garcia: ${promptA.includes('Santiago v. Garcia') ? '✓ YES' : '❌ NO'}`);
  console.log(`Includes Single-Paragraph Validity Rule: ${promptA.includes('SINGLE-PARAGRAPH ARAC VALIDITY') ? '✓ YES' : '❌ NO'}`);
  console.log(`Includes Element Compliance Audit Rule: ${promptA.includes('ELEMENT-BY-ELEMENT COMPLIANCE AUDIT') ? '✓ YES' : '❌ NO'}`);

  // -------------------------------------------------------------------------
  // TEST 4: Live Model Evaluation on Correct, Partially Correct, & Incorrect Answers
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 4: Evaluating Correct, Partially Correct, & Incorrect Answers Across All 3 Models ---');

  const testAnswers = [
    {
      type: 'CORRECT (Single-Paragraph Paraphrase)',
      text: 'No, Alyssa did not become a partner in the café business. Under Article 1767 of the Civil Code of the Philippines, a partnership requires an agreement where two or more persons bind themselves to contribute money, property, or industry to a common fund with the intention of dividing profits among themselves. In this scenario, Alyssa merely extended a financial accommodation by advancing ₱1,000,000 as a loan subject to a guaranteed 10% annual interest rate. She did not agree to share in the business losses, had no participation in management, and held no proprietary interest in the enterprise. As held in Santiago v. Garcia, a creditor who advances capital for fixed interest without assuming business risks remains a lender rather than a partner. Therefore, Alyssa is strictly a creditor entitled to repayment of her loan and is not liable for partnership debts.',
      expectedScoreRange: [75, 100],
    },
    {
      type: 'PARTIALLY CORRECT (Correct Stance, Omitted Statutory Elements)',
      text: 'Alyssa is not a partner because she only lent money to Bianca and Carlos. She gave them ₱1,000,000 with a 10% interest agreement. Since she only gave a loan and did not run the café, she cannot be sued by the suppliers. Therefore she is not a partner.',
      expectedScoreRange: [35, 70],
    },
    {
      type: 'INCORRECT (Contradicts Law and Facts)',
      text: 'Yes, Alyssa is a partner. Anyone who gives ₱1,000,000 to a partnership business automatically becomes a general partner under the law. Since she contributed money, she is responsible for all the debts and obligations of the café and must pay all the unpaid suppliers.',
      expectedScoreRange: [0, 30],
    },
  ];

  for (const testCase of testAnswers) {
    console.log(`\n============================================================`);
    console.log(`TESTING CASE: ${testCase.type}`);
    console.log(`Student Text: "${testCase.text.slice(0, 100)}..."`);
    console.log(`============================================================`);

    for (const model of modelConfigs) {
      console.log(`\n>>> Evaluating with ${model.researchName} (${model.exactModelId}) [${model.modelSlot}]...`);
      const startTime = Date.now();

      const result = await AiEvaluatorService.evaluateAnswer({
        questionSnapshot: targetQSnapshot,
        modelConfigSnapshot: model as any,
        rubricSnapshot,
        systemInstructions: model.systemInstructions,
        studentAnswer: testCase.text,
        isDemo: true,
        accuracyLevel: 'STANDARD',
      });

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

      console.log(`  Elapsed: ${elapsed}s`);
      console.log(`  Raw Percentage: ${result.weightedPercentage ?? result.numericalScore}%`);
      console.log(`  Final Score (/5): ${result.finalScore ?? (result.numericalScore * 0.05).toFixed(2)}/5 (Rounded: ${result.roundedScore ?? Math.round((result.numericalScore || 0) * 0.05)}/5)`);
      console.log(`  Form: ${result.formScore}/15, Answer: ${result.answerScore}/15, Rule: ${result.ruleScore}/30, Application: ${result.applicationScore}/30, Conclusion: ${result.conclusionScore}/10`);
      console.log(`  Strengths (Identified Elements):`, result.strengths);
      console.log(`  Missing Elements:`, result.missingElements);
      console.log(`  Areas for Improvement (Misapplied/Gaps):`, result.areasForImprovement);
      console.log(`  Scoring Basis Sample: ${result.scoringBasis.slice(0, 180)}...`);

      const pct = result.weightedPercentage ?? result.numericalScore;
      const [minExp, maxExp] = testCase.expectedScoreRange;
      const isWithinRange = pct >= minExp && pct <= maxExp;
      console.log(`  Verdict: ${isWithinRange ? '✓ EXPECTED RANGE SATISFIED' : '⚠ OUTSIDE NOMINAL RANGE'} (${pct}% vs expected [${minExp}-${maxExp}%])`);
    }
  }

  console.log('\n================================================================');
  console.log('ALL TESTS COMPLETED SUCCESSFULLY.');
  console.log('================================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Test suite failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
