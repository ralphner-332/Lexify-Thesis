import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const students = [
    { code: 'Student-01', name: 'Ralphner LLavan Capangpangan' },
    { code: 'Student-02', name: 'Gerswin C. Ravelo' },
    { code: 'Student-03', name: 'Aj Lomocso' },
    { code: 'Student-04', name: 'Erik Jeanne Barcelona' },
    { code: 'Student-05', name: 'Annie Castro' },
    { code: 'Student-06', name: 'Marie Molde' },
    { code: 'Student-07', name: 'Charles Sapon' },
  ];

  for (const st of students) {
    const user = await prisma.user.findFirst({ where: { name: st.name } });
    if (!user) {
      console.log(`User not found: ${st.name}`);
      continue;
    }
    const session = await prisma.assessmentSession.findFirst({
      where: {
        studentId: user.id,
        status: 'SUBMITTED',
      },
      orderBy: { submittedAt: 'desc' },
    });
    console.log(`${st.code}: UserID=${user.id}, SessionID=${session?.id}`);
  }

  // Student-01 Q06:
  const s1User = await prisma.user.findFirst({ where: { name: 'Ralphner LLavan Capangpangan' } });
  const s1Session = await prisma.assessmentSession.findFirst({ where: { studentId: s1User!.id, status: 'SUBMITTED' } });
  const q6 = await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } });
  if (s1Session && q6) {
    const evals = await prisma.evaluation.findMany({
      where: { sessionId: s1Session.id, questionId: q6.id },
      orderBy: [{ researchVersion: 'asc' }, { modelSlot: 'asc' }]
    });
    console.log(`\n=== Student-01 TEST1-Q06 (n=${evals.length}) ===`);
    for (const e of evals) {
      console.log(`[${e.researchVersion}] [${e.modelSlot}] Score: ${e.numericalScore} Model: ${e.exactModelId} ID: ${e.id}`);
      const c = typeof e.criterionScores === 'string' ? JSON.parse(e.criterionScores) : e.criterionScores;
      if (Array.isArray(c)) {
        console.log(`  Criteria:`, c.map((x: any) => `${x.criterionName}: ${x.score}/${x.maxPoints}`).join(', '));
      }
    }
  }

  // Student-06 Q02:
  const s6User = await prisma.user.findFirst({ where: { name: 'Marie Molde' } });
  const s6Session = await prisma.assessmentSession.findFirst({ where: { studentId: s6User!.id, status: 'SUBMITTED' } });
  const q2 = await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } });
  if (s6Session && q2) {
    const evals = await prisma.evaluation.findMany({
      where: { sessionId: s6Session.id, questionId: q2.id },
      orderBy: [{ researchVersion: 'asc' }, { modelSlot: 'asc' }]
    });
    console.log(`\n=== Student-06 TEST1-Q02 (n=${evals.length}) ===`);
    for (const e of evals) {
      console.log(`[${e.researchVersion}] [${e.modelSlot}] Score: ${e.numericalScore} Model: ${e.exactModelId} ID: ${e.id}`);
      const c = typeof e.criterionScores === 'string' ? JSON.parse(e.criterionScores) : e.criterionScores;
      if (Array.isArray(c)) {
        console.log(`  Criteria:`, c.map((x: any) => `${x.criterionName}: ${x.score}/${x.maxPoints}`).join(', '));
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
