import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const evalA = await prisma.evaluation.findFirst({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      modelSlot: 'MODEL_A',
    },
  });

  console.log('Sample Llama 3.2 retest evaluation:');
  console.log('Student Answer:', evalA?.studentAnswer?.slice(0, 150));
  console.log('Scoring Basis:', evalA?.scoringBasis);
  console.log('Criterion Scores:', evalA?.criterionScores);
}

main().catch(console.error).finally(() => prisma.$disconnect());

