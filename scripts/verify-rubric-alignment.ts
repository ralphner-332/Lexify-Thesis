import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';

async function main() {
  console.log('--- VERIFYING RUBRIC ALIGNMENT & PROVENANCE ---');

  // 1. Test RubricService.listSharedRubrics()
  const sharedRubrics = await RubricService.listSharedRubrics();
  console.log(`Total shared rubrics returned: ${sharedRubrics.length}`);
  
  const foundV1 = sharedRubrics.find((r) => r.id === 'attorney-arac-v1-official');
  const foundV2 = sharedRubrics.find((r) => r.id === 'attorney-arac-v2-official');
  const foundV3 = sharedRubrics.find((r) => r.id === 'attorney-arac-v3-official');
  const foundBaseline = sharedRubrics.find((r) => r.id === 'default-criminal-law-rubric');

  console.log(`Found Baseline: ${Boolean(foundBaseline)} (Label: ${foundBaseline?.customLabel})`);
  console.log(`Found V1: ${Boolean(foundV1)} (Label: ${foundV1?.customLabel}, locked: ${foundV1?.isLocked}, evals: ${foundV1?.evaluationCount})`);
  console.log(`Found V2: ${Boolean(foundV2)} (Label: ${foundV2?.customLabel}, locked: ${foundV2?.isLocked}, evals: ${foundV2?.evaluationCount})`);
  console.log(`Found V3: ${Boolean(foundV3)} (Label: ${foundV3?.customLabel}, locked: ${foundV3?.isLocked}, evals: ${foundV3?.evaluationCount})`);

  if (!foundV2) {
    throw new Error('FAILED: attorney-arac-v2-official is missing from listSharedRubrics()!');
  }

  // 2. Test RubricService.getSharedRubric('attorney-arac-v2-official')
  const v2Details = await RubricService.getSharedRubric('attorney-arac-v2-official');
  console.log(`\nV2 getSharedRubric returned:`);
  console.log(`  ID: ${v2Details.id}`);
  console.log(`  Name: ${v2Details.name}`);
  console.log(`  Version: ${v2Details.version}`);
  console.log(`  Target Iteration: ${v2Details.targetIteration}`);
  console.log(`  Criteria Count: ${v2Details.criteria.length}`);

  v2Details.criteria.forEach((c: any) => {
    console.log(`    - ${c.name}: weight=${c.weightPercent}%, maxPoints=${c.maxPoints}, instructionsLength=${c.detailedInstructions?.length || 0}`);
  });

  if (v2Details.criteria.length !== 5) {
    throw new Error(`FAILED: Expected 5 criteria for V2, got ${v2Details.criteria.length}`);
  }

  // 3. Database Preservation Check
  console.log('\n--- VERIFYING IMMUTABILITY & PRESERVATION ---');
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expertCount = await prisma.expertEvaluation.count({
    where: { isDemo: false },
  });
  const v2Count = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Count = await prisma.evaluation.count({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });

  console.log(`V1 Active: ${v1Active} (Expected: 315)`);
  console.log(`V1 Superseded: ${v1Superseded} (Expected: 21)`);
  console.log(`Expert Evaluator: ${expertCount} (Expected: 105)`);
  console.log(`V2 Official: ${v2Count} (Expected: 315)`);
  console.log(`V3 Official: ${v3Count} (Expected: 0)`);

  if (v1Active !== 315 || v1Superseded !== 21 || expertCount !== 105 || v2Count !== 315 || v3Count !== 0) {
    throw new Error('DATABASE PRESERVATION INTEGRITY VIOLATION!');
  }

  console.log('\nALL CHECKS PASSED PERFECTLY!');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
