import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const evals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    include: {
      agentVersion: true,
      rubric: true
    }
  });

  console.log('Total evaluations for session:', evals.length);
  if (evals.length > 0) {
    console.log('Session isDemo from eval:', evals[0].isDemo);
  }
  const session = await prisma.assessmentSession.findUnique({
    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' }
  });
  console.log('Session table isDemo:', session?.isDemo);
  const user = session ? await prisma.user.findUnique({ where: { id: session.studentId } }) : null;
  console.log('Student user isDemo:', user?.isDemo);
  
  const allVersions = await prisma.agentVersion.findMany();
  console.log('\nAll Agent Versions in DB:');
  for (const v of allVersions) {
    console.log({ id: v.id, versionTag: v.versionTag, label: v.label, isActive: v.isActive, isLocked: v.isLocked });
  }

  console.log('\nEvaluations grouped by modelSlot and agentVersion:');
  const summary: Record<string, any> = {};
  for (const ev of evals) {
    const key = ev.modelSlot + ' | ' + ev.agentVersionId;
    if (!summary[key]) {
      summary[key] = {
        modelSlot: ev.modelSlot,
        modelFamily: ev.modelFamily,
        agentVersionId: ev.agentVersionId,
        versionTag: ev.agentVersion?.versionTag,
        versionLabel: ev.agentVersion?.label,
        rubricId: ev.rubricId,
        rubricName: ev.rubric?.name,
        count: 0,
        totalScore: 0
      };
    }
    summary[key].count++;
    summary[key].totalScore += Math.round(ev.numericalScore / 20);
  }
  console.table(Object.values(summary));

  if (evals.length > 0) {
    console.log('\nSample evaluation rubric snapshot:');
    console.log('RubricId:', evals[0].rubricId);
    console.log('RubricSnapshot:', evals[0].rubricSnapshot);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
