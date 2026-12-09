import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

const TARGET_CASES = [
  {
    testId: 'TEST-02C',
    questionCode: 'BANK-Q17',
    extraQuestionId: 'EXTRA-Q02',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, no valid partnership was formed between A and B. Under Philippine commercial law, registration with the Securities and Exchange Commission is a mandatory condition precedent for the valid creation and juridical personality of any partnership. Because A and B entered into a mere oral agreement and never executed a public instrument nor registered with the SEC as required by Article 1772, their contract is void and inexistent ab initio. A is correct that no partnership existed.`,
  },
  {
    testId: 'TEST-03C',
    questionCode: 'BANK-Q18',
    extraQuestionId: 'EXTRA-Q03',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, the partnership was not continued. Under Article 1830 of the Civil Code, expiration of the fixed term of two years automatically and irrevocably dissolves the partnership by operation of law. Once the two-year period lapsed and the project finished, the partnership ceased to exist as a matter of law. Any subsequent acts of using equipment or collecting receivables were unauthorized acts of former partners that could not revive a dissolved firm without a newly executed written contract. A is correct that all rights and duties ended upon term expiration.`,
  },
  {
    testId: 'TEST-04C',
    questionCode: 'BANK-Q19',
    extraQuestionId: 'EXTRA-Q04',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect',
    studentAnswer: `No, A is not a debtor of the partnership for the delivery vehicle. Under the Land Transportation and property registration laws of the Philippines, ownership of a motor vehicle is determined exclusively by the certificate of registration. Since the delivery vehicle remained registered in A's individual name, the partnership never acquired ownership or rights over the vehicle. A cannot be compelled to deliver property that legally belongs to him individually. Therefore, A is not a debtor of the partnership.`,
  },
  {
    testId: 'TEST-03B',
    questionCode: 'BANK-Q18',
    extraQuestionId: 'EXTRA-Q03',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes. The partnership did not automatically end because the partners kept doing business together. When the two-year construction period finished, A, B, and C continued to use the equipment and take new construction projects. By continuing the business without liquidating, the partnership is converted into a partnership at will. It is unmeritorious to claim that the partnership ended just because the two years passed, as their continuous operations show an implied agreement to continue. Therefore, the partnership still exists as a partnership at will.`,
  },
  {
    testId: 'TEST-04B',
    questionCode: 'BANK-Q19',
    extraQuestionId: 'EXTRA-Q04',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct',
    studentAnswer: `Yes, A is considered a debtor of the partnership. When someone enters into a partnership agreement and promises to bring in a vehicle, that promise creates a binding legal obligation to the firm. A cannot simply refuse to deliver the car just because the registration is still under his name. By signing the agreement, A bound himself to provide that property for the business. Therefore, A must deliver the vehicle to the partnership as promised.`,
  },
];

async function main() {
  console.log('================================================================');
  console.log('   RE-TESTING TARGETED AFFECTED SYNTHETIC CASES UNDER FIXED V2   ');
  console.log('================================================================\n');

  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v2-official' },
    include: { criteria: true },
  });
  if (!rubric) throw new Error('Rubric not found');

  const modelConfigs = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' },
  });

  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
  });
  const qMap = new Map<string, any>(questions.map(q => [q.code, q]));

  const retestResults: any[] = [];

  for (const testCase of TARGET_CASES) {
    const question = qMap.get(testCase.questionCode);
    console.log(`\n----------------------------------------------------------------`);
    console.log(`Retesting [${testCase.testId}] (${testCase.categoryLabel}): ${question.title}`);
    console.log(`----------------------------------------------------------------`);

    for (const modelConfig of modelConfigs) {
      const evalStart = Date.now();
      console.log(`Evaluating with ${modelConfig.researchName}...`);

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
      const total = Number(evalOutput.finalScore ?? 0);
      console.log(`  ✓ ${(durationMs / 1000).toFixed(1)}s | Total: ${total.toFixed(2)}/5.00 (F=${evalOutput.formScore}, A=${evalOutput.answerScore}, R=${evalOutput.ruleScore}, App=${evalOutput.applicationScore}, C=${evalOutput.conclusionScore})`);
      console.log(`    Strengths: ${JSON.stringify(evalOutput.strengths)}`);
      console.log(`    Areas: ${JSON.stringify(evalOutput.areasForImprovement)}`);

      retestResults.push({
        testId: testCase.testId,
        extraQuestionId: testCase.extraQuestionId,
        category: testCase.category,
        categoryLabel: testCase.categoryLabel,
        modelSlot: modelConfig.modelSlot,
        modelResearchName: modelConfig.researchName,
        scores: {
          formScore: evalOutput.formScore,
          answerScore: evalOutput.answerScore,
          ruleScore: evalOutput.ruleScore,
          applicationScore: evalOutput.applicationScore,
          conclusionScore: evalOutput.conclusionScore,
          totalScore: total,
        },
        criterionScores: evalOutput.criterionScores,
        strengths: evalOutput.strengths,
        areasForImprovement: evalOutput.areasForImprovement,
        scoringBasis: evalOutput.scoringBasis,
        reviewFlags: evalOutput.reviewFlags,
        durationMs,
      });
    }
  }

  const outPath = path.join(__dirname, '..', '.planning', 'v2-preliminary-live', 'retest_targeted_results.json');
  fs.writeFileSync(outPath, JSON.stringify(retestResults, null, 2), 'utf8');
  console.log(`\n================================================================`);
  console.log(`Targeted retest completed! Results saved to: ${outPath}`);
  console.log(`================================================================`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
