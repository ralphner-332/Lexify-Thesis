import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sessions = await prisma.assessmentSession.findMany({
    include: {
      student: true,
      _count: { select: { evaluations: true } }
    }
  });
  console.log(`=== SESSIONS (${sessions.length}) ===`);
  for (const s of sessions) {
    console.log(`Session: ${s.id} | Student: ${s.student?.name} (${s.student?.email}) | isDemo: ${s.isDemo} | evals: ${s._count.evaluations} | status: ${s.status}`);
  }

  const evals = await prisma.evaluation.findMany({
    select: {
      id: true,
      sessionId: true,
      modelSlot: true,
      exactModelId: true,
      numericalScore: true,
      questionId: true,
      isDemo: true
    }
  });
  console.log(`\n=== TOTAL EVALUATIONS IN DB: ${evals.length} ===`);
  const bySessionAndModel: Record<string, Record<string, { count: number; sumRaw: number }>> = {};
  for (const e of evals) {
    const sId = e.sessionId || 'NO_SESSION';
    const slot = e.modelSlot || 'UNKNOWN';
    if (!bySessionAndModel[sId]) bySessionAndModel[sId] = {};
    if (!bySessionAndModel[sId][slot]) bySessionAndModel[sId][slot] = { count: 0, sumRaw: 0 };
    bySessionAndModel[sId][slot].count++;
    bySessionAndModel[sId][slot].sumRaw += e.numericalScore;
  }
  console.log('Breakdown by session & model slot:');
  console.log(JSON.stringify(bySessionAndModel, null, 2));
}

main().catch(console.error).finally(async () => {
  await prisma.$disconnect();
});
