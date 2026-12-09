import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const q = await prisma.question.findFirst({ where: { code: 'BANK-Q16' } });
  console.log('code:', q?.code);
  console.log('title:', q?.title);
  console.log('scenario:', q?.scenario);
  console.log('relevantProvisions:', q?.relevantProvisions);
  console.log('statutoryElements:', q?.statutoryElements);
  console.log('answerComponent:', q?.answerComponent);
  console.log('ruleComponent:', q?.ruleComponent);
  console.log('legalSources:', q?.legalSources);
}

check().finally(() => prisma.$disconnect());
