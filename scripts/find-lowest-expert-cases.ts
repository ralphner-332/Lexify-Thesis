import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const expertEvals = await prisma.expertEvaluation.findMany({
    where: { isDemo: false },
    orderBy: { numericalScore: 'asc' },
    take: 12
  });

  console.log('--- 12 LOWEST EXPERT EVALUATION SCORES IN DATASET ---');
  for (const e of expertEvals) {
    const q = await prisma.question.findUnique({ where: { id: e.questionId } });
    const reg = CANONICAL_STUDENT_REGISTRY.find(r => r.sessionId === e.sessionId);
    console.log(`Score: ${e.numericalScore.toFixed(2)} | Student: ${reg?.code} | Q: ${q?.code} (${q?.title.slice(0, 30)}...)`);
    console.log(`  Comments: ${e.scoringBasis}\n`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
