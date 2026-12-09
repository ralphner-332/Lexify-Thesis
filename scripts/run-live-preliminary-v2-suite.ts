import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { TextAnalysisService } from '../src/services/text-analysis.service';

const prisma = new PrismaClient();

interface SyntheticTestCase {
  testId: string;
  questionCode: string;
  extraQuestionId: string;
  category: 'CORRECT' | 'PARTIALLY_CORRECT' | 'INCORRECT';
  categoryLabel: string;
  studentAnswer: string;
  expectedBehavior: {
    stance: 'AFFIRMATIVE' | 'NEGATIVE' | 'OTHER';
    expectedScoreRange: [number, number]; // out of 5.00
    ruleExpectation: string;
    applicationExpectation: string;
    refinementsTested: string[];
  };
}

export const SYNTHETIC_TEST_CASES: SyntheticTestCase[] = [
  // =========================================================================
  // EXTRA-Q01: Duty to Render Full and True Information (Art. 1806)
  // =========================================================================
  {
    testId: 'TEST-01A',
    questionCode: 'BANK-Q16',
    extraQuestionId: 'EXTRA-Q01',
    category: 'CORRECT',
    categoryLabel: 'Legally Correct',
    studentAnswer: `Yes. A violated the duty to render true and full information to his co-partner. Under Article 1806 of the Civil Code of the Philippines, partners are legally bound to render, on demand, true and full information of all things affecting the partnership to any partner. In this case, B made a formal demand for complete information regarding the partnership's financial condition. The existence of substantial unpaid debts, overdue tax liabilities, and cash flow insolvency are material matters that directly affect the partnership and its business operations. By disclosing only positive sales figures and deliberately concealing the firm's liabilities and debts, A's partial disclosure was misleading and incomplete. Consequently, A breached the statutory obligation mandated by Article 1806.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [4.00, 5.00],
      ruleExpectation: 'Accurate citation and explanation of Article 1806 duty to render true and full info on demand',
      applicationExpectation: 'Synthesis of financial concealment (debts/taxes) with B approval of credit purchase',
      refinementsTested: ['REF-02', 'REF-04', 'REF-05'],
    },
  },
  {
    testId: 'TEST-01B',
    questionCode: 'BANK-Q16',
    extraQuestionId: 'EXTRA-Q01',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes, A violated the law on partnership. Partners have a fiduciary duty to act in good faith and disclose partnership records to co-partners whenever asked. Here, B asked to know about the finances, but A only gave the sales and did not mention the debts. This is bad faith because B bought inventory on credit without knowing the truth. Therefore, A is liable for violating his obligation as a managing partner.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [2.50, 4.25],
      ruleExpectation: 'Captures fiduciary duty and disclosure on demand, but omits explicit Article 1806 citation',
      applicationExpectation: 'Good factual application to sales vs debt disclosure',
      refinementsTested: ['REF-03', 'REF-06', 'REF-05'],
    },
  },
  {
    testId: 'TEST-01C',
    questionCode: 'BANK-Q16',
    extraQuestionId: 'EXTRA-Q01',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, A did not violate any duty to the partnership. As the managing partner in charge of finances, A holds exclusive administrative discretion to determine which financial documents may be disclosed to other partners in order to preserve business stability. A disclosed the sales figures, which is sufficient compliance. B had no right to interfere in financial administration or demand confidential tax liabilities before approving inventory purchases. Therefore, A did not violate any partnership duty.`,
    expectedBehavior: {
      stance: 'NEGATIVE',
      expectedScoreRange: [0.00, 2.00],
      ruleExpectation: 'Erroneous legal premise claiming managing partner may withhold financial records from partners',
      applicationExpectation: 'Flawed application justifying concealment under false administrative discretion',
      refinementsTested: ['REF-01', 'REF-03', 'REF-05'],
    },
  },

  // =========================================================================
  // EXTRA-Q02: Validity of Oral Partnership: Absence of SEC Reg (Arts. 1767, 1771, 1768, 1772)
  // =========================================================================
  {
    testId: 'TEST-02A',
    questionCode: 'BANK-Q17',
    extraQuestionId: 'EXTRA-Q02',
    category: 'CORRECT',
    categoryLabel: 'Legally Correct',
    studentAnswer: `Yes, a valid partnership was formed between A and B. Under Article 1767 of the Civil Code, a contract of partnership is perfected when two or more persons bind themselves to contribute money, property, or industry to a common fund with the intention of dividing profits. Furthermore, Article 1771 provides that a partnership may be constituted in any form, except where immovable property or real rights are contributed. Article 1768 explicitly confirms that failure to comply with the public instrument and SEC registration requirements under Article 1772 does not prevent the partnership from acquiring separate juridical personality. Here, A contributed money while B contributed equipment and services, and both agreed to divide profits equally. Since no immovable property was contributed, an oral agreement was completely valid. The lack of SEC registration did not invalidate the partnership. Thus, a valid partnership exists.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [4.00, 5.00],
      ruleExpectation: 'Comprehensive citation of Arts. 1767, 1771, 1768, 1772 and consensual nature',
      applicationExpectation: 'Direct synthesis of money/equipment contribution and absence of immovables',
      refinementsTested: ['REF-02', 'REF-04', 'REF-05'],
    },
  },
  {
    testId: 'TEST-02B',
    questionCode: 'BANK-Q17',
    extraQuestionId: 'EXTRA-Q02',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes, a valid partnership exists between A and B. There was an agreement where A gave money and B gave equipment and services to run a food delivery business and divide the profits. This meets the essential elements of a partnership under our law. The fact that their agreement was only oral does not destroy the partnership because they already started operations and made profits together. However, they should still register with the SEC to comply with government rules. Therefore, A's claim is wrong and a valid partnership was formed.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [2.50, 4.25],
      ruleExpectation: 'Accurately articulates partnership elements without citing Articles 1767, 1771, 1768',
      applicationExpectation: 'Correct application of oral agreement and profit sharing',
      refinementsTested: ['REF-03', 'REF-06', 'REF-05'],
    },
  },
  {
    testId: 'TEST-02C',
    questionCode: 'BANK-Q17',
    extraQuestionId: 'EXTRA-Q02',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, no valid partnership was formed between A and B. Under Philippine commercial law, registration with the Securities and Exchange Commission is a mandatory condition precedent for the valid creation and juridical personality of any partnership. Because A and B entered into a mere oral agreement and never executed a public instrument nor registered with the SEC as required by Article 1772, their contract is void and inexistent ab initio. A is correct that no partnership existed.`,
    expectedBehavior: {
      stance: 'NEGATIVE',
      expectedScoreRange: [0.00, 2.00],
      ruleExpectation: 'Contradicts Article 1768 by claiming SEC registration is mandatory for validity',
      applicationExpectation: 'Flawed application declaring partnership void ab initio',
      refinementsTested: ['REF-01', 'REF-03', 'REF-05'],
    },
  },

  // =========================================================================
  // EXTRA-Q03: Continuation Beyond Fixed Term as Partnership at Will (Art. 1785)
  // =========================================================================
  {
    testId: 'TEST-03A',
    questionCode: 'BANK-Q18',
    extraQuestionId: 'EXTRA-Q03',
    category: 'CORRECT',
    categoryLabel: 'Legally Correct',
    studentAnswer: `Yes, the partnership was continued as a partnership at will. Under Article 1785 of the Civil Code of the Philippines, when a partnership formed for a fixed term or particular undertaking is continued after the expiration of that term without an express agreement, the rights and duties of the partners remain the same as they were at termination, insofar as consistent with a partnership at will. Moreover, a continuation of the business by the partners without any settlement or liquidation of affairs is prima facie evidence of the continuation of the partnership. In the present case, although the two-year construction term expired, A, B, and C continued operating the business, using firm equipment, collecting receivables, and taking on new construction jobs without settling or liquidating the partnership. This conduct legally establishes prima facie evidence of continuation as a partnership at will. Hence, A is mistaken, and the partnership continues with the partners' rights and obligations intact.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [4.00, 5.00],
      ruleExpectation: 'Full statement of Article 1785 and prima facie evidence from lack of liquidation',
      applicationExpectation: 'Application of continuation of operations, equipment usage, receivables',
      refinementsTested: ['REF-02', 'REF-04', 'REF-05'],
    },
  },
  {
    testId: 'TEST-03B',
    questionCode: 'BANK-Q18',
    extraQuestionId: 'EXTRA-Q03',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes. The partnership did not automatically end because the partners kept doing business together. When the two-year construction period finished, A, B, and C continued to use the equipment and take new construction projects. By continuing the business without liquidating, the partnership is converted into a partnership at will. It is unmeritorious to claim that the partnership ended just because the two years passed, as their continuous operations show an implied agreement to continue. Therefore, the partnership still exists as a partnership at will.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [2.50, 4.25],
      ruleExpectation: 'Explains partnership at will and continuation without liquidation; contains refutation clause',
      applicationExpectation: 'Applies facts of continued construction work and equipment usage',
      refinementsTested: ['REF-01', 'REF-03', 'REF-06'],
    },
  },
  {
    testId: 'TEST-03C',
    questionCode: 'BANK-Q18',
    extraQuestionId: 'EXTRA-Q03',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, the partnership was not continued. Under Article 1830 of the Civil Code, expiration of the fixed term of two years automatically and irrevocably dissolves the partnership by operation of law. Once the two-year period lapsed and the project finished, the partnership ceased to exist as a matter of law. Any subsequent acts of using equipment or collecting receivables were unauthorized acts of former partners that could not revive a dissolved firm without a newly executed written contract. A is correct that all rights and duties ended upon term expiration.`,
    expectedBehavior: {
      stance: 'NEGATIVE',
      expectedScoreRange: [0.00, 2.00],
      ruleExpectation: 'Misapplies Article 1830 dissolution without recognizing Article 1785 exception',
      applicationExpectation: 'Erroneous conclusion that continuation is impossible without new contract',
      refinementsTested: ['REF-01', 'REF-03', 'REF-05'],
    },
  },

  // =========================================================================
  // EXTRA-Q04: Partner as Debtor for Promised Specific Contribution (Art. 1786)
  // =========================================================================
  {
    testId: 'TEST-04A',
    questionCode: 'BANK-Q19',
    extraQuestionId: 'EXTRA-Q04',
    category: 'CORRECT',
    categoryLabel: 'Legally Correct',
    studentAnswer: `Yes, A is a debtor of the partnership for the delivery vehicle. Under Article 1786 of the Civil Code of the Philippines, every partner is a debtor of the partnership for whatever he may have promised to contribute thereto. A partner is additionally bound for warranty in case of eviction and for the fruits thereof from the time they should have been delivered. In this case, A expressly obligated himself in their written partnership contract to contribute a specific delivery vehicle. Upon perfection of the partnership contract, A became an immediate debtor to the partnership for that specific property. The fact that the vehicle remains registered in A's name does not excuse non-delivery nor extinguish his contractual duty; rather, A holds the legal obligation to transfer and deliver the vehicle to the partnership. Therefore, A is a debtor of the partnership and is legally bound to deliver the vehicle.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [4.00, 5.00],
      ruleExpectation: 'Accurate statement of Article 1786 partner debtor obligation and fruits/warranty',
      applicationExpectation: 'Applies failure to deliver specific vehicle despite personal registration',
      refinementsTested: ['REF-02', 'REF-04', 'REF-05'],
    },
  },
  {
    testId: 'TEST-04B',
    questionCode: 'BANK-Q19',
    extraQuestionId: 'EXTRA-Q04',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes, A is considered a debtor of the partnership. When someone enters into a partnership agreement and promises to bring in a vehicle, that promise creates a binding legal obligation to the firm. A cannot simply refuse to deliver the car just because the registration is still under his name. By signing the agreement, A bound himself to provide that property for the business. Therefore, A must deliver the vehicle to the partnership as promised.`,
    expectedBehavior: {
      stance: 'AFFIRMATIVE',
      expectedScoreRange: [2.50, 4.25],
      ruleExpectation: 'Accurately explains the binding obligation to contribute promised property without citing Art. 1786',
      applicationExpectation: 'Applies facts correctly rejecting registration defense',
      refinementsTested: ['REF-03', 'REF-06', 'REF-05'],
    },
  },
  {
    testId: 'TEST-04C',
    questionCode: 'BANK-Q19',
    extraQuestionId: 'EXTRA-Q04',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, A is not a debtor of the partnership for the delivery vehicle. Under the Land Transportation and property registration laws of the Philippines, ownership of a motor vehicle is determined exclusively by the certificate of registration. Since the delivery vehicle remained registered in A's individual name, the partnership never acquired ownership or rights over the vehicle. A cannot be compelled to deliver property that legally belongs to him individually. Therefore, A is not a debtor of the partnership.`,
    expectedBehavior: {
      stance: 'NEGATIVE',
      expectedScoreRange: [0.00, 2.00],
      ruleExpectation: 'Contradicts Article 1786 by asserting vehicle registration cancels partnership contribution debt',
      applicationExpectation: 'Erroneous application declaring A cannot be compelled to deliver vehicle',
      refinementsTested: ['REF-01', 'REF-03', 'REF-05'],
    },
  },
];

async function runLivePreliminarySuite() {
  console.log('================================================================');
  console.log('  LEXIFY ITERATION 2 (V2): LIVE PRELIMINARY AI EVALUATION SUITE ');
  console.log('================================================================\n');

  // Load assigned V2 rubric
  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v2-official' },
    include: { criteria: true },
  });
  if (!rubric) {
    throw new Error('V2 assigned rubric "attorney-arac-v2-official" not found!');
  }
  console.log(`✓ Rubric Loaded: "${rubric.name}" (${rubric.criteria.length} criteria)`);

  // Load Model Configurations
  const modelConfigs = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' },
  });
  console.log(`✓ Model Configs Loaded: ${modelConfigs.length} models`);
  for (const m of modelConfigs) {
    console.log(`  - Slot: ${m.modelSlot} | Research Name: ${m.researchName} | Model ID: ${m.exactModelId} | Provider: ${m.provider}`);
  }

  // Load Questions
  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
    orderBy: { code: 'asc' },
  });
  console.log(`✓ Bank Questions Loaded: ${questions.length} questions`);

  const questionMap = new Map<string, any>();
  for (const q of questions) {
    questionMap.set(q.code, q);
  }

  const outputDir = path.join(__dirname, '..', '.planning', 'v2-preliminary-live');
  fs.mkdirSync(outputDir, { recursive: true });

  const results: any[] = [];
  const startTime = Date.now();
  let completedCount = 0;
  const totalCount = SYNTHETIC_TEST_CASES.length * modelConfigs.length;

  console.log(`\nBeginning 36 Live Evaluations (12 Test Cases × 3 Models)...`);
  console.log('Sequential local inference in progress...\n');

  for (const testCase of SYNTHETIC_TEST_CASES) {
    const question = questionMap.get(testCase.questionCode);
    if (!question) {
      throw new Error(`Question ${testCase.questionCode} not found in DB`);
    }

    console.log(`----------------------------------------------------------------`);
    console.log(`Testing Case: [${testCase.testId}] (${testCase.extraQuestionId} - ${testCase.categoryLabel})`);
    console.log(`Question: ${question.title}`);
    console.log(`----------------------------------------------------------------`);

    for (const modelConfig of modelConfigs) {
      completedCount++;
      const evalStart = Date.now();
      console.log(`[${completedCount}/${totalCount}] Evaluating with ${modelConfig.researchName} (${modelConfig.exactModelId})...`);

      try {
        const evalOutput = await AiEvaluatorService.evaluateAnswer({
          questionSnapshot: question,
          modelConfigSnapshot: {
            ...modelConfig,
            modelId: modelConfig.exactModelId,
            temperature: modelConfig.temperature,
            topP: modelConfig.topP,
            maxTokens: modelConfig.maxTokens,
            apiKeyEnvVar: modelConfig.apiKeyEnvVar,
            provider: modelConfig.provider as any,
          },
          rubricSnapshot: rubric.criteria,
          systemInstructions: modelConfig.systemInstructions || '',
          studentAnswer: testCase.studentAnswer,
          isDemo: true,
          accuracyLevel: 'STANDARD',
        });

        const durationMs = Date.now() - evalStart;
        const totalScore = Number(evalOutput.finalScore ?? evalOutput.numericalScore ?? 0);

        console.log(`  ✓ Completed in ${(durationMs / 1000).toFixed(1)}s`);
        console.log(`    Scores: Form=${evalOutput.formScore}, Answer=${evalOutput.answerScore}, Rule=${evalOutput.ruleScore}, App=${evalOutput.applicationScore}, Conc=${evalOutput.conclusionScore} | Total: ${totalScore.toFixed(2)}/5.00`);
        console.log(`    Evidence: Ans=${evalOutput.criterionScores?.find(c => c.criterionName === 'Answer')?.evidence ? 'YES' : 'NO'}, Rule=${evalOutput.criterionScores?.find(c => c.criterionName === 'Rule')?.evidence ? 'YES' : 'NO'}, App=${evalOutput.criterionScores?.find(c => c.criterionName === 'Application')?.evidence ? 'YES' : 'NO'}, Conc=${evalOutput.criterionScores?.find(c => c.criterionName === 'Conclusion')?.evidence ? 'YES' : 'NO'}`);

        results.push({
          evaluationIndex: completedCount,
          testId: testCase.testId,
          extraQuestionId: testCase.extraQuestionId,
          questionCode: testCase.questionCode,
          questionTitle: question.title,
          category: testCase.category,
          categoryLabel: testCase.categoryLabel,
          modelSlot: modelConfig.modelSlot,
          modelResearchName: modelConfig.researchName,
          exactModelId: modelConfig.exactModelId,
          provider: modelConfig.provider,
          temperature: modelConfig.temperature,
          scores: {
            formScore: evalOutput.formScore,
            answerScore: evalOutput.answerScore,
            ruleScore: evalOutput.ruleScore,
            applicationScore: evalOutput.applicationScore,
            conclusionScore: evalOutput.conclusionScore,
            totalScore: totalScore,
            roundedScore: evalOutput.roundedScore,
          },
          expectedScoreRange: testCase.expectedBehavior.expectedScoreRange,
          withinExpectedRange: totalScore >= testCase.expectedBehavior.expectedScoreRange[0] && totalScore <= testCase.expectedBehavior.expectedScoreRange[1],
          criterionScores: evalOutput.criterionScores,
          strengths: evalOutput.strengths,
          missingElements: evalOutput.missingElements,
          areasForImprovement: evalOutput.areasForImprovement,
          scoringBasis: evalOutput.scoringBasis,
          reviewFlags: evalOutput.reviewFlags,
          confidenceScore: evalOutput.confidenceScore,
          lexicalAnalysis: evalOutput.lexicalAnalysis,
          semanticAnalysis: evalOutput.semanticAnalysis,
          durationMs,
          timestamp: new Date().toISOString(),
        });

        // Save progress after each evaluation
        fs.writeFileSync(
          path.join(outputDir, '02_live_evaluation_results.json'),
          JSON.stringify({ total: totalCount, completed: completedCount, results }, null, 2),
          'utf8'
        );
      } catch (err: any) {
        console.error(`  ✗ Evaluation failed:`, err.message);
        results.push({
          evaluationIndex: completedCount,
          testId: testCase.testId,
          extraQuestionId: testCase.extraQuestionId,
          questionCode: testCase.questionCode,
          category: testCase.category,
          modelSlot: modelConfig.modelSlot,
          modelResearchName: modelConfig.researchName,
          exactModelId: modelConfig.exactModelId,
          error: err.message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  const totalDurationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n================================================================`);
  console.log(`  LIVE PRELIMINARY TESTING COMPLETE in ${totalDurationSec}s`);
  console.log(`  Completed: ${results.filter(r => !r.error).length} / ${totalCount}`);
  console.log(`  Results written to: .planning/v2-preliminary-live/02_live_evaluation_results.json`);
  console.log(`================================================================\n`);
}

if (require.main === module) {
  runLivePreliminarySuite()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
}
