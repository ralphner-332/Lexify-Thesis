import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const questions = await prisma.question.findMany({
    select: { id: true, code: true, title: true, isDemo: true },
    orderBy: { code: 'asc' },
  });
  console.log(`Total Questions: ${questions.length}`);
  questions.forEach(q => console.log(`${q.code} | isDemo: ${q.isDemo} | ${q.title}`));
}

run().finally(() => prisma.$disconnect());
