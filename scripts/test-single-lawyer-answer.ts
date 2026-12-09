import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { RubricService } from '../src/services/rubric.service';
import { ModelConfigService } from '../src/services/model-config.service';

const prisma = new PrismaClient();

async function main() {
  const activeRubric = await RubricService.getActiveRubric();
  if (!activeRubric) throw new Error('No active rubric found');
  const rubricSnapshot = activeRubric.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const llamaModel = modelConfigs.find((m) => m.modelSlot === 'MODEL_A');
  if (!llamaModel) throw new Error('Llama model config not found');

  const q = await prisma.question.findFirst({
    where: { code: 'TEST1-Q01' },
  });
  if (!q) throw new Error('TEST1-Q01 not found');

  const legalSources = JSON.parse(q.legalSources || '[]');
  const statutoryElements = JSON.parse(q.statutoryElements || '[]');
  const caseCitations = JSON.parse(q.caseCitations || '[]');
  const conceptVariations = JSON.parse(q.conceptVariations || '[]');
  const relevantProvisions = JSON.parse(q.relevantProvisions || '[]');

  const questionSnapshot = {
    ...q,
    legalSources,
    statutoryElements,
    caseCitations,
    conceptVariations,
    relevantProvisions,
  };

  console.log('Evaluating lawyer approved answer for TEST1-Q01 with Llama 3.2 3B...');
  console.log('Student Answer (Lawyer Reference Text):\n', q.modelAnswer);

  const startTime = Date.now();
  const result = await AiEvaluatorService.evaluateAnswer({
    questionSnapshot,
    modelConfigSnapshot: llamaModel as any,
    rubricSnapshot,
    systemInstructions: llamaModel.systemInstructions,
    studentAnswer: q.modelAnswer,
    isDemo: true,
    accuracyLevel: 'STANDARD',
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log('\n--- EVALUATION RESULT ---');
  console.log(`Total Percentage: ${result.rawPercentage}% (${result.finalScore}/5.00)`);
  console.log(`Form: ${result.formScore}/15, Answer: ${result.answerScore}/15, Rule: ${result.ruleScore}/30, Application: ${result.applicationScore}/30, Conclusion: ${result.conclusionScore}/10`);
  console.log('Strengths:', result.strengths);
  console.log('Missing Elements:', result.missingElements);
  console.log('Areas for Improvement:', result.areasForImprovement);
  console.log('Scoring Basis:\n', result.scoringBasis);
  console.log(`Elapsed: ${elapsed}s`);
}

main().finally(() => prisma.$disconnect());
