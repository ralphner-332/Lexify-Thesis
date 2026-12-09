import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const v1Active = await prisma.evaluation.count({ where: { researchVersion: 'V1', isSuperseded: false, isDemo: false } });
  const v1Superseded = await prisma.evaluation.count({ where: { researchVersion: 'V1', isSuperseded: true } });
  const expert = await prisma.expertEvaluation.count();
  const v2Official = await prisma.evaluation.count({ where: { researchVersion: 'V2', isDemo: false } });
  const v3Official = await prisma.evaluation.count({ where: { researchVersion: 'V3', isDemo: false } });
  const v3Demo = await prisma.evaluation.count({ where: { researchVersion: 'V3', isDemo: true } });
  const totalSubmissions = await prisma.studentAnswer.count({ where: { isDemo: false } });

  console.log('--- DATABASE BASELINE VERIFICATION ---');
  console.log('Active V1 evaluations (expected 315):', v1Active);
  console.log('Superseded V1 evaluations (expected 21):', v1Superseded);
  console.log('Expert attorney evaluations (expected 105):', expert);
  console.log('Official V2 evaluations (expected 315):', v2Official);
  console.log('Official V3 evaluations (expected 0):', v3Official);
  console.log('Synthetic/Demo V3 evaluations:', v3Demo);
  console.log('Total official student answers (expected 105):', totalSubmissions);

  await prisma.$disconnect();
}
check();
