import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const sessions = await prisma.assessmentSession.findMany({
    select: {
      id: true,
      studentId: true,
      student: { select: { name: true, email: true } },
      isDemo: true,
      datasetType: true,
      researchVersion: true,
      testSet: true,
      _count: { select: { drafts: true, evaluations: true, expertEvaluations: true } },
    },
  });
  console.log('Sessions count:', sessions.length);
  for (const s of sessions) {
    console.log(`ID: ${s.id} | Student: ${s.student?.name} (${s.student?.email}) | isDemo: ${s.isDemo} | dataset: ${s.datasetType} | v: ${s.researchVersion} | drafts: ${s._count.drafts} | evals: ${s._count.evaluations} | expert: ${s._count.expertEvaluations}`);
  }
}

run().finally(() => prisma.$disconnect());
