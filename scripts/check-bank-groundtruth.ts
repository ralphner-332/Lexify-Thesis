import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function main() {
  const rubric = await prisma.rubric.findFirst({
    where: { name: { contains: 'V2' } },
    include: { criteria: true },
  });

  console.log('Rubric found:', rubric?.name, 'Criteria count:', rubric?.criteria.length);

  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
    orderBy: { code: 'asc' },
  });

  for (const q of questions) {
    const res = AiEvaluatorService.validateApprovedGroundTruth(q, rubric?.criteria || []);
    console.log(`${q.code} (${q.title}): isValid=${res.isValid}, errors=${JSON.stringify(res.errors)}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
