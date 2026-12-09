import { prisma } from '../src/lib/prisma';

async function main() {
  const activeV1 = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const supersededV1 = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expert = await prisma.expertEvaluation.count({
    where: { isDemo: false },
  });
  const officialV2 = await prisma.evaluation.count({
    where: {
      researchVersion: 'V2',
      datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] },
      isDemo: false,
    },
  });
  const integrity: any = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');

  console.log('=== FINAL DATABASE INTEGRITY AND RECORD VERIFICATION ===');
  console.log(`Active Official V1 Evaluations:   ${activeV1} (Expected: 315)`);
  console.log(`Superseded Historical V1 Records: ${supersededV1} (Expected: 21)`);
  console.log(`Total Official V1 Retest Records: ${activeV1 + supersededV1} (Expected: 336)`);
  console.log(`Independent Expert Evaluations:   ${expert} (Expected: 105)`);
  console.log(`Official V2 Evaluations:          ${officialV2} (Expected: 0)`);
  console.log(`Database Integrity Check:         ${JSON.stringify(integrity)}`);
  console.log('========================================================');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
