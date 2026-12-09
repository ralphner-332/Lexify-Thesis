import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true } });
  console.log('Users:', users);

  const sessions = await prisma.assessmentSession.findMany({
    select: { id: true, studentId: true, student: { select: { name: true, email: true } } },
    take: 10,
  });
  console.log('Sample sessions:', sessions);

  // Student-01 Q06
  const s1Session = sessions.find(s => s.student.name.includes('Student-01') || s.student.name.includes('Student 01') || s.student.email.includes('student1') || s.student.email.includes('student01'));
  const q6 = await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } });
  if (s1Session && q6) {
    const q6Evals = await prisma.evaluation.findMany({
      where: { sessionId: s1Session.id, questionId: q6.id },
      orderBy: [{ researchVersion: 'asc' }, { modelSlot: 'asc' }]
    });
    console.log(`\nFound ${q6Evals.length} evaluations for Student-01 Q06:`);
    for (const e of q6Evals) {
      console.log(`  [${e.researchVersion}] [${e.modelSlot}] Score: ${e.numericalScore} Model: ${e.exactModelId}`);
    }
  }

  // Student-06 Q02
  const s6Session = sessions.find(s => s.student.name.includes('Student-06') || s.student.name.includes('Student 06') || s.student.email.includes('student6') || s.student.email.includes('student06'));
  const q2 = await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } });
  if (s6Session && q2) {
    const q2Evals = await prisma.evaluation.findMany({
      where: { sessionId: s6Session.id, questionId: q2.id },
      orderBy: [{ researchVersion: 'asc' }, { modelSlot: 'asc' }]
    });
    console.log(`\nFound ${q2Evals.length} evaluations for Student-06 Q02:`);
    for (const e of q2Evals) {
      console.log(`  [${e.researchVersion}] [${e.modelSlot}] Score: ${e.numericalScore} Model: ${e.exactModelId}`);
      const c = typeof e.criterionScores === 'string' ? JSON.parse(e.criterionScores) : e.criterionScores;
      if (Array.isArray(c)) {
        console.log(`    Criteria:`, c.map((item: any) => `${item.criterionName}: ${item.score}/${item.maxPoints}`).join(', '));
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
