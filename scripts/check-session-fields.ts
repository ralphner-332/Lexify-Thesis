import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const sessions = await prisma.assessmentSession.findMany({
    where: { id: { in: CANONICAL_STUDENT_REGISTRY.map(s => s.sessionId) } },
    select: {
      id: true,
      studentId: true,
      researchVersion: true,
      datasetType: true,
      answerSource: true,
      testSet: true,
      testNumber: true,
      status: true,
    }
  });

  console.log('Canonical Sessions:');
  for (const s of sessions) {
    const st = CANONICAL_STUDENT_REGISTRY.find(c => c.sessionId === s.id);
    console.log(`- ${st?.code} (${st?.name}): ID=${s.id}, researchVersion=${s.researchVersion}, datasetType=${s.datasetType}, status=${s.status}`);
  }

  // Also check distinct researchVersion in Evaluation for these sessions
  const distinctVersions = await prisma.evaluation.findMany({
    where: { sessionId: { in: CANONICAL_STUDENT_REGISTRY.map(s => s.sessionId) } },
    distinct: ['researchVersion', 'datasetType'],
    select: { researchVersion: true, datasetType: true },
  });
  console.log('\nDistinct researchVersion & datasetType in Evaluation for canonical sessions:', distinctVersions);
}

main().catch(console.error).finally(() => prisma.$disconnect());
