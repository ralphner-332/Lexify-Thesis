import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function dryRunFixture() {
  console.log('================================================================');
  console.log('LEXIFY: DRY-RUN VERIFICATION USING TEST FIXTURE (NO OFFICIAL DATA TOUCHED)');
  console.log('================================================================\n');

  // Load official rubric
  const rubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });

  if (!rubric) {
    throw new Error('Official rubric "attorney-arac-v1-official" not found!');
  }

  // Load a test question (e.g. Q01)
  const question = await prisma.question.findFirst({
    where: { code: 'TEST1-Q01' },
  });

  if (!question) {
    throw new Error('Question TEST1-Q01 not found!');
  }

  const sampleStudentAnswer = `No, the transaction between Roberto and Miguel did not create a partnership.
Under Article 1767 of the Civil Code of the Philippines, a contract of partnership requires that two or more persons bind themselves to contribute money, property, or industry to a common fund, with the intention of dividing the profits among themselves. Furthermore, Article 1769 provides rules for determining whether a partnership exists. Under Article 1769(4)(a), the receipt by a person of a share of the profits of a business is prima facie evidence that he is a partner, but no such inference shall be drawn if such profits were received in payment as a debt by installments or otherwise.
Here, Roberto merely lent P500,000 to Miguel for his expansion. The agreement stipulates that Roberto receives 10% of monthly net profits until the principal plus interest is fully settled. This profit-sharing serves merely as a mode of payment for a creditor-debtor loan obligation under Article 1769(4)(a), and does not establish mutual agency, co-ownership of the business, or intent to form a partnership.
Therefore, Roberto is merely a creditor and not a partner in Miguel's logistics business.`;

  console.log(`Evaluating Sample Answer for ${question.code} using Official V1.0 ARAC Rubric:`);
  console.log(`Rubric: ${rubric.name} (${rubric.id})\n`);

  const models = [
    { slot: 'MODEL_A', name: 'Llama 3.2 3B', modelId: 'llama3.2:3b' },
    { slot: 'MODEL_B', name: 'Phi-4-mini 3.8B', modelId: 'phi4-mini:3.8b' },
    { slot: 'MODEL_C', name: 'Gemma 2 2B', modelId: 'gemma2:2b' },
  ];

  for (const m of models) {
    console.log(`>>> Testing Model: ${m.name} (${m.slot}) ...`);
    const modelConfig: any = {
      provider: 'ollama',
      modelId: m.modelId,
      temperature: 0.1,
      topP: 0.9,
      maxTokens: 2048,
    };

    const startTime = Date.now();
    try {
      const result = await AiEvaluatorService.evaluateAnswer({
        questionSnapshot: question,
        modelConfigSnapshot: modelConfig,
        rubricSnapshot: rubric.criteria,
        systemInstructions: rubric.scoringInstructions || '',
        studentAnswer: sampleStudentAnswer,
        isDemo: true,
        accuracyLevel: 'STANDARD',
      });

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`✅ Success in ${elapsed}s:`);
      console.log(`   - Final Score: ${result.finalScore?.toFixed(2)}/5.00`);
      console.log(`   - Weighted Percentage: ${result.weightedPercentage?.toFixed(2)}%`);
      console.log(`   - Unrounded Score: ${result.roundedScore?.toFixed(2)}`);
      console.log('   - Criteria Breakdown:');
      result.criterionScores?.forEach((c: any) => {
        console.log(`     * ${c.criterionName}: ${c.score.toFixed(2)}/${c.maxPoints.toFixed(2)} pts | Deduction: "${c.deductionExplanation || c.deficiencies}"`);
      });
      console.log('');
    } catch (err: any) {
      console.error(`❌ Evaluation failed for ${m.name}:`, err.message);
    }
  }

  console.log('✅ Dry-run verification complete. Ready for official batch re-evaluation.\n');
}

dryRunFixture()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

