import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const lowEvals = await prisma.evaluation.findMany({
    where: {
      researchVersion: 'V3',
      numericalScore: { lte: 1.0 },
    },
    orderBy: { numericalScore: 'asc' }
  });

  const questions = await prisma.question.findMany();
  const qMap = new Map(questions.map(q => [q.id, q.code]));

  console.log(`Found ${lowEvals.length} low evaluations (score <= 1.0) in V3:`);
  for (const e of lowEvals) {
    const st = CANONICAL_STUDENT_REGISTRY.find(s => s.sessionId === e.sessionId)?.code || 'Unknown';
    const qCode = qMap.get(e.questionId) || 'Unknown';
    console.log(`- ${st} | ${qCode} | ${e.modelSlot} (${e.exactModelId}) | Score: ${e.numericalScore} | ID: ${e.id}`);
    console.log(`  Criteria: ${e.criterionScores}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
