import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.evaluation.count({
    where: { rubricId: 'attorney-decimal-scoring-v1-1' },
  });
  console.log('Evaluations with attorney-decimal-scoring-v1-1:', count);

  const officialEvalCount = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
  });
  console.log('Official student evaluations (historical):', officialEvalCount);

  const allEvalCount = await prisma.evaluation.count();
  console.log('Total evaluations in DB:', allEvalCount);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
