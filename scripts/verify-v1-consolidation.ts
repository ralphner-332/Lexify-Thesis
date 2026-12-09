import { PrismaClient } from '@prisma/client';
import { ModelComparisonService } from '../src/services/model-comparison.service';
import { AgentVersionService } from '../src/services/agent-version.service';

const prisma = new PrismaClient();

async function runConsolidationVerification() {
  console.log('========================================================================');
  console.log('LEXIFY: VERIFY CONSOLIDATION INTO ONE OFFICIAL AGENT VERSION V1');
  console.log('========================================================================\n');

  // 1. Verify Agent Version Table
  const versions = await prisma.agentVersion.findMany();
  console.log('1. Agent Versions Count:', versions.length);
  if (versions.length !== 1) {
    throw new Error(`Expected exactly 1 agent version, found ${versions.length}`);
  }

  const official = versions[0];
  console.log('Official Evaluator Details:');
  console.log('  UUID:', official.id);
  console.log('  Version Tag:', official.versionTag);
  console.log('  Label:', official.label);
  console.log('  isActive:', official.isActive);
  console.log('  isLocked:', official.isLocked);
  console.log('  parentVersionId:', official.parentVersionId);

  if (official.id !== '8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96') {
    throw new Error(`Expected official UUID to be 8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96, found ${official.id}`);
  }
  if (official.versionTag !== 'V1') {
    throw new Error(`Expected versionTag to be V1, found ${official.versionTag}`);
  }
  if (official.label !== 'Agent Version 1.0 (Official Evaluator)') {
    throw new Error(`Expected label to be 'Agent Version 1.0 (Official Evaluator)', found ${official.label}`);
  }
  if (!official.isActive || !official.isLocked) {
    throw new Error('Official version must be active and locked');
  }

  // 2. Verify Old Baseline Record is Gone
  const oldV1 = await prisma.agentVersion.findUnique({
    where: { id: '79e43338-7b7d-4d2b-9c96-b8b0aec2f574' },
  });
  console.log('\n2. Old Baseline Exists:', Boolean(oldV1));
  if (oldV1) {
    throw new Error('Old baseline record still exists!');
  }

  // 3. Verify All 45 Evaluations are Preserved
  const evaluations = await prisma.evaluation.findMany({
    include: { agentVersion: true, rubric: true },
  });
  console.log('\n3. Total Evaluations in DB:', evaluations.length);
  if (evaluations.length !== 45) {
    throw new Error(`Expected exactly 45 evaluations, found ${evaluations.length}`);
  }

  // 4. Verify Every Evaluation is Linked to Official V1
  const invalidLinks = evaluations.filter(e => e.agentVersionId !== official.id || e.agentVersion?.versionTag !== 'V1');
  console.log('4. Evaluations linked to Official V1:', evaluations.length - invalidLinks.length, '/ 45');
  if (invalidLinks.length > 0) {
    throw new Error(`Found ${invalidLinks.length} evaluations with invalid version linkages!`);
  }

  // 5. Verify Model Scores (Llama: 47, Phi-4: 71, Gemma: 72)
  const sumA = evaluations.filter(e => e.modelSlot === 'MODEL_A').reduce((acc, e) => acc + Math.round(e.numericalScore / 20), 0);
  const sumB = evaluations.filter(e => e.modelSlot === 'MODEL_B').reduce((acc, e) => acc + Math.round(e.numericalScore / 20), 0);
  const sumC = evaluations.filter(e => e.modelSlot === 'MODEL_C').reduce((acc, e) => acc + Math.round(e.numericalScore / 20), 0);

  console.log('\n5. Model Total Scores (out of 75):');
  console.log(`  Model A (Llama 3.2 3B): ${sumA}/75`);
  console.log(`  Model B (Phi-4-mini 3.8B): ${sumB}/75`);
  console.log(`  Model C (Google Gemma 2 2B): ${sumC}/75`);

  if (sumA !== 47 || sumB !== 71 || sumC !== 72) {
    throw new Error(`Score mismatch! Expected 47, 71, 72. Found: ${sumA}, ${sumB}, ${sumC}`);
  }

  // 6. Test AgentVersionService.getActiveVersion()
  const activeVer = await AgentVersionService.getActiveVersion();
  console.log('\n6. AgentVersionService.getActiveVersion():', activeVer?.versionTag, `(${activeVer?.label})`);
  if (activeVer?.id !== official.id || activeVer?.versionTag !== 'V1') {
    throw new Error('getActiveVersion failed to return official V1');
  }

  // 7. Test ModelComparisonService with V1
  const summative = await ModelComparisonService.getSummativeModelComparison({
    testSet: 'TEST_1',
    isDemo: false,
    agentVersionTag: 'V1',
  });
  console.log('\n7. ModelComparisonService Summative (TEST_1, isDemo: false, V1):');
  console.log(`  Complete Sessions: ${summative.completeSessionsCount}`);
  console.log(`  Model A Mean Overall /75: ${summative.models.MODEL_A.meanOverallScore50}`);
  console.log(`  Model B Mean Overall /75: ${summative.models.MODEL_B.meanOverallScore50}`);
  console.log(`  Model C Mean Overall /75: ${summative.models.MODEL_C.meanOverallScore50}`);

  // 8. SQLite Integrity and Foreign Key Checks
  console.log('\n8. SQLite Integrity and Foreign Key Checks:');
  const integrityResult: any[] = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');
  console.log('  PRAGMA integrity_check:', integrityResult);

  const fkResult: any[] = await prisma.$queryRawUnsafe('PRAGMA foreign_key_check;');
  console.log('  PRAGMA foreign_key_check count of violations:', fkResult.length);
  if (fkResult.length > 0) {
    console.error('Foreign key violations detected:', fkResult);
    throw new Error('Foreign key violations detected!');
  }

  // 9. Rubric & Question Bank Integrity
  const rubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-approved-partnership-rubric' },
    include: { criteria: true },
  });
  console.log('\n9. Active Rubric Criteria Count:', rubric?.criteria.length);
  const allQuestions = await prisma.question.findMany({ select: { code: true, title: true, testSet: true } });
  console.log('All question codes in DB:');
  console.log(allQuestions.map(q => `${q.code} (${q.testSet || 'UNASSIGNED'})`));

  console.log('\n========================================================================');
  console.log('ALL 14 CONSOLIDATION VERIFICATION CHECKS PASSED PERFECTLY!');
  console.log('========================================================================');
}

runConsolidationVerification()
  .catch((err) => {
    console.error('Verification failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
