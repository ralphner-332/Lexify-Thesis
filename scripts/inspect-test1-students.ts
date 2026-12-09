import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sessions = await prisma.assessmentSession.findMany({
    where: {
      status: 'SUBMITTED',
      testSet: 'TEST_1',
      student: { role: 'STUDENT' },
    },
    include: {
      student: true,
      drafts: true,
      evaluations: true,
    },
  });

  console.log(`Found ${sessions.length} submitted student sessions for TEST_1:`);
  for (const s of sessions) {
    console.log(`\n======================================================`);
    console.log(`Student: ${s.student.name} (${s.student.email})`);
    console.log(`Session ID: ${s.id}`);
    console.log(`Submitted At: ${s.submittedAt}`);
    console.log(`Draft answers count: ${s.drafts.length}`);
    console.log(`Existing evaluations count: ${s.evaluations.length}`);

    const qIds = s.drafts.map((d) => d.questionId);
    console.log(`Question IDs in drafts: ${qIds.length}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
