import { prisma } from '../src/lib/prisma';

async function main() {
  const session = await prisma.assessmentSession.findUnique({
    where: { id: '0bf6df71-de0c-41b4-869e-47c99e8525c2' },
    include: { student: true, evaluations: true },
  });
  console.log('Session 0bf6df71:', {
    id: session?.id,
    student: session?.student?.name,
    studentId: session?.studentId,
    testSet: session?.testSet,
    testNumber: session?.testNumber,
    datasetType: session?.datasetType,
    isDemo: session?.isDemo,
    status: session?.status,
    evaluationsCount: session?.evaluations.length,
    researchVersions: Array.from(new Set(session?.evaluations.map(e => e.researchVersion))),
  });

  // What are the 7 canonical student sessions that have official V3 evaluations?
  const v3Sessions = await prisma.evaluation.findMany({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    select: { sessionId: true },
    distinct: ['sessionId'],
  });
  console.log('\nCanonical V3 Sessions count:', v3Sessions.length);
  for (const s of v3Sessions) {
    const sDetail = await prisma.assessmentSession.findUnique({
      where: { id: s.sessionId },
      include: { student: true },
    });
    console.log(`  Session ${s.sessionId}: Student ${sDetail?.student?.name} (${sDetail?.studentId})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
