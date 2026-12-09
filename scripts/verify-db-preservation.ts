import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expert = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const v2Official = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Official = await prisma.evaluation.count({
    where: { researchVersion: 'V3', isDemo: false },
  });
  const v3Demo = await prisma.evaluation.count({
    where: { researchVersion: 'V3', isDemo: true },
  });

  console.log('--- DATABASE PRESERVATION AUDIT ---');
  console.log(`Active Official V1:     ${v1Active} (Target: 315)`);
  console.log(`Superseded V1:          ${v1Superseded} (Target: 21)`);
  console.log(`Independent Expert:     ${expert} (Target: 105)`);
  console.log(`Official V2:            ${v2Official} (Target: 315)`);
  console.log(`Official V3 (isDemo=F): ${v3Official} (Target: 0)`);
  console.log(`Demo V3 (isDemo=T):     ${v3Demo}`);

  if (v1Active !== 315 || v1Superseded !== 21 || expert !== 105 || v2Official !== 315 || v3Official !== 0) {
    console.error('CRITICAL: Database preservation check failed!');
    process.exit(1);
  } else {
    console.log('SUCCESS: All historical counts perfectly preserved and Official V3 = 0.');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
