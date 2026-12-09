import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { SYNTHETIC_TEST_CASES } from './run-live-preliminary-v2-suite';

const prisma = new PrismaClient();

async function main() {
  const q = await prisma.question.findFirst({ where: { code: 'BANK-Q16' } });
  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v3-official' },
    include: { criteria: true },
  });

  const testCase = SYNTHETIC_TEST_CASES.find(t => t.testId === 'TEST-01A')!;

  const prompt = (AiEvaluatorService as any).buildPass2ScoringPrompt(
    q,
    rubric!.criteria,
    'System instructions',
    {
      answerEvidence: ['Yes. A violated the duty to render true and full information to his co-partner.'],
      ruleEvidence: ['Under Article 1806 of the Civil Code of the Philippines, partners are legally bound to render, on demand, true and full information of all things affecting the partnership to any partner.'],
      applicationEvidence: ['In this case, B made a formal demand for complete information regarding the partnership\'s financial condition.'],
      conclusionEvidence: ['Consequently, A breached the statutory obligation mandated by Article 1806.'],
    },
    { paragraphCount: 4, nonEmptyParagraphCount: 4, wordCount: 100, sentenceCount: 6, hasDistinctParagraphs: true },
    'STANDARD',
    [],
    testCase.studentAnswer,
    5.00
  );

  console.log('=== PROMPT HEAD (first 1000 chars) ===');
  console.log(prompt.slice(0, 1000));
  console.log('\n=== PROMPT BENCHMARK & GROUND TRUTH (chars 1000 to 2500) ===');
  console.log(prompt.slice(1000, 2500));
}

main().finally(() => prisma.$disconnect());
