import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const retests = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' },
    select: {
      id: true,
      sessionId: true,
      questionId: true,
      modelSlot: true,
      datasetType: true,
      researchVersion: true,
      rubricId: true,
      rubricVersion: true,
      numericalScore: true,
      maxScore: true,
    },
    take: 5,
  });
  console.log('Sample retest evaluations:', JSON.stringify(retests, null, 2));

  // Count total matching exact criteria:
  const exactCount = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      researchVersion: 'V1.0_RETEST',
      rubricId: 'attorney-arac-v1-official',
    },
  });
  console.log(`Total matching datasetType=OFFICIAL_STUDENT_RETEST, researchVersion=V1.0_RETEST, rubricId=attorney-arac-v1-official: ${exactCount}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
