import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const allQ = await prisma.question.findMany({
    select: { id: true, code: true, testSet: true, orderIndex: true, title: true },
    orderBy: [{ testSet: 'asc' }, { orderIndex: 'asc' }]
  });
  console.log('Total questions in DB:', allQ.length);
  const bySet: Record<string, number> = {};
  for (const q of allQ) {
    const set = q.testSet || 'null';
    bySet[set] = (bySet[set] || 0) + 1;
  }
  console.log('Questions by testSet:', bySet);

  const test1Q = allQ.filter(q => q.testSet === 'TEST_1');
  console.log('\n--- TEST_1 questions ---');
  for (const q of test1Q) {
    console.log(`${q.id} | ${q.code} | Order: ${q.orderIndex} | Title: "${q.title}"`);
  }

  // Also check if there are other questions with testSet null or others
  const otherQ = allQ.filter(q => q.testSet !== 'TEST_1');
  if (otherQ.length > 0) {
    console.log('\n--- Other questions ---');
    for (const q of otherQ) {
      console.log(`${q.id} | ${q.code} | Set: ${q.testSet} | Order: ${q.orderIndex} | Title: "${q.title}"`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
