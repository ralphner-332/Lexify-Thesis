import { prisma } from '../src/lib/prisma';

async function main() {
  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  console.log(`Found ${questions.length} questions in TEST_1:`);
  for (const q of questions) {
    console.log(`\n================================================================================`);
    console.log(`[Order: ${q.orderIndex}] Code: ${q.code} | ID: ${q.id}`);
    console.log(`Title: ${q.title}`);
    console.log(`Relevant Provisions: ${q.relevantProvisions}`);
    console.log(`--- SCENARIO ---`);
    console.log(q.scenario);
    console.log(`--- MODEL ANSWER ---`);
    console.log(q.modelAnswer);
    console.log(`--- COMPONENTS ---`);
    console.log(`Answer:      ${q.answerComponent}`);
    console.log(`Rule:        ${q.ruleComponent}`);
    console.log(`Application: ${q.applicationComponent}`);
    console.log(`Conclusion:  ${q.conclusionComponent}`);
  }

  await prisma.$disconnect();
}

main().catch(console.error);
