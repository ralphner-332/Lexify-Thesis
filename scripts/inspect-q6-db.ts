import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const q = await prisma.question.findUnique({
    where: { code: 'TEST1-Q06' },
  });

  if (!q) {
    console.error('TEST1-Q06 not found!');
    return;
  }

  console.log('ID:', q.id);
  console.log('Code:', q.code);
  console.log('Title:', q.title);
  console.log('approvalStatus:', q.approvalStatus);
  console.log('statutoryElements:', q.statutoryElements);
  console.log('answerComponent:', q.answerComponent);
  console.log('ruleComponent:', q.ruleComponent);
  console.log('applicationComponent:', q.applicationComponent);
  console.log('conclusionComponent:', q.conclusionComponent);
  console.log('modelAnswer (first 100 chars):', q.modelAnswer.slice(0, 100));

  const rubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });
  console.log('\nRubric:', rubric?.name);
  console.log('Criteria:', rubric?.criteria.map(c => `${c.name}: ${c.maxPoints} pts (${c.weightPercent}%)`).join(', '));

  // Check 7 official sessions
  const sessions = await prisma.assessmentSession.findMany({
    where: {
      status: 'SUBMITTED',
      testSet: 'TEST_1',
      student: { role: 'STUDENT' },
      drafts: { some: {} },
    },
    include: {
      student: true,
      drafts: true,
    },
    orderBy: { submittedAt: 'asc' },
  });

  const officialSessions = sessions.filter((s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research'));
  console.log(`\nOfficial Sessions count: ${officialSessions.length}`);

  for (const s of officialSessions) {
    const draft = s.drafts.find(d => d.questionId === q.id);
    const existingRetests = await prisma.evaluation.findMany({
      where: {
        sessionId: s.id,
        questionId: q.id,
        datasetType: 'OFFICIAL_STUDENT_RETEST',
      },
    });
    console.log(`- ${s.student.name}: Draft length ${draft?.answerText.length || 0} chars | Existing retests: ${existingRetests.length} (${existingRetests.map(e => `${e.modelSlot}:${e.numericalScore.toFixed(2)}`).join(', ')})`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
