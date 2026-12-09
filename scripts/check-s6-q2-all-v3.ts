import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const s6 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-06')!;
  const q2 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } }))!;

  const evals = await prisma.evaluation.findMany({
    where: {
      sessionId: s6.sessionId,
      questionId: q2.id,
      researchVersion: 'V3',
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`Found ${evals.length} V3 evaluations for Student-06 TEST1-Q02:`);
  for (const e of evals) {
    console.log(`- ID: ${e.id}`);
    console.log(`  Model: ${e.modelSlot} (${e.exactModelId})`);
    console.log(`  CreatedAt: ${e.createdAt}`);
    console.log(`  NumericalScore: ${e.numericalScore}`);
    console.log(`  DatasetType: ${e.datasetType}`);
    console.log(`  Criteria: ${e.criterionScores}`);
    console.log(`  Basis: ${e.scoringBasis?.slice(0, 100)}...`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
