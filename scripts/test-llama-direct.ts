import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function main() {
  const session = await prisma.assessmentSession.findFirst({
    where: { student: { email: { contains: 'annie' } } },
    include: { drafts: true },
  });
  const draft = session?.drafts[0];
  const question = await prisma.question.findUnique({ where: { id: draft?.questionId } });
  const rubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });

  const modelConfig: any = {
    provider: 'ollama',
    modelId: 'llama3.2:3b',
    temperature: 0.1,
    topP: 0.9,
    maxTokens: 2048,
    modelSlot: 'MODEL_A',
    modelFamily: 'Llama 3.2',
    exactModelId: 'llama3.2:3b',
  };

  console.log('Testing Llama 3.2 on Annie draft for', question?.code);
  const result = await AiEvaluatorService.evaluateAnswer({
    questionSnapshot: { ...question, maxScore: 5.00 },
    modelConfigSnapshot: modelConfig,
    rubricSnapshot: rubric!.criteria,
    systemInstructions: rubric!.scoringInstructions || '',
    studentAnswer: draft!.answerText,
    isDemo: false,
    accuracyLevel: 'STANDARD',
  });

  console.log('Result:', {
    finalScore: result.finalScore,
    weightedPercentage: result.weightedPercentage,
    scoringBasis: result.scoringBasis,
    criterionScores: result.criterionScores,
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());

