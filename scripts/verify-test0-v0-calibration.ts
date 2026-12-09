import { prisma } from '../src/lib/prisma';

function assert(condition: any, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`  ✓ ${message}`);
}

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: VERIFICATION OF TEST 0 / VERSION 0 CALIBRATION CLASSIFICATION');
  console.log('========================================================================\n');

  // 1. Verify AgentVersion V0
  console.log('1. Verifying AgentVersion V0 record:');
  const v0 = await prisma.agentVersion.findUnique({
    where: { versionTag: 'V0' },
  });
  assert(Boolean(v0), 'AgentVersion V0 exists in database');
  assert(v0?.id === 'v0-preliminary-agent', `V0 has correct ID: ${v0?.id}`);
  assert(v0?.isLocked === true, 'V0 is permanently locked (immutable baseline)');
  assert(v0?.isActive === false, 'V0 is not active for live student evaluations');

  // 2. Verify Historical Attorney Calibration Session (04dfe4e4-0dc9-42f1-b97b-b412378ae243)
  console.log('\n2. Verifying Historical Calibration Session (04dfe4e4):');
  const session = await prisma.assessmentSession.findUnique({
    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    include: { student: true, drafts: true },
  });
  assert(Boolean(session), 'Historical session exists in database');
  assert(session?.testNumber === 0, `Session testNumber is 0: ${session?.testNumber}`);
  assert(session?.testSet === 'TEST_0', `Session testSet is TEST_0: ${session?.testSet}`);
  assert(session?.researchVersion === 'V0', `Session researchVersion is V0: ${session?.researchVersion}`);
  assert(session?.datasetType === 'PRELIMINARY_CALIBRATION', `Session datasetType is PRELIMINARY_CALIBRATION: ${session?.datasetType}`);
  assert(session?.answerSource === 'ATTORNEY_REFERENCE', `Session answerSource is ATTORNEY_REFERENCE: ${session?.answerSource}`);
  assert(session?.drafts.length === 15, `All 15 attorney draft answers preserved: count=${session?.drafts.length}`);

  // 3. Verify Historical Evaluation Scores Preservation
  console.log('\n3. Verifying 45 Historical Evaluations Integrity:');
  const evals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
  });
  assert(evals.length === 45, `Exactly 45 evaluation records preserved: ${evals.length}`);

  const bySlot: Record<string, { count: number; sum: number }> = {};
  for (const e of evals) {
    assert(e.testNumber === 0, `Eval ${e.id} testNumber is 0`);
    assert(e.testSet === 'TEST_0', `Eval ${e.id} testSet is TEST_0`);
    assert(e.researchVersion === 'V0', `Eval ${e.id} researchVersion is V0`);
    assert(e.datasetType === 'PRELIMINARY_CALIBRATION', `Eval ${e.id} datasetType is PRELIMINARY_CALIBRATION`);
    assert(e.answerSource === 'ATTORNEY_REFERENCE', `Eval ${e.id} answerSource is ATTORNEY_REFERENCE`);
    assert(e.agentVersionId === 'v0-preliminary-agent', `Eval ${e.id} linked to V0 agent`);

    if (!bySlot[e.modelSlot]) bySlot[e.modelSlot] = { count: 0, sum: 0 };
    bySlot[e.modelSlot].count++;
    bySlot[e.modelSlot].sum += e.numericalScore;
  }

  assert(bySlot['MODEL_A']?.count === 15, `Model A has 15 evaluations: ${bySlot['MODEL_A']?.count}`);
  assert(bySlot['MODEL_A']?.sum === 1018, `Model A score preserved: ${bySlot['MODEL_A']?.sum} (expected 1018)`);

  assert(bySlot['MODEL_B']?.count === 15, `Model B has 15 evaluations: ${bySlot['MODEL_B']?.count}`);
  assert(bySlot['MODEL_B']?.sum === 1354, `Model B score preserved: ${bySlot['MODEL_B']?.sum} (expected 1354)`);

  assert(bySlot['MODEL_C']?.count === 15, `Model C has 15 evaluations: ${bySlot['MODEL_C']?.count}`);
  assert(bySlot['MODEL_C']?.sum === 1434, `Model C score preserved: ${bySlot['MODEL_C']?.sum} (expected 1434)`);

  const totalScore = evals.reduce((acc, e) => acc + e.numericalScore, 0);
  assert(totalScore === 3806, `Total historical score preserved: ${totalScore} (expected 3806)`);

  // 4. Verify Audit Log Trail
  console.log('\n4. Verifying Audit Log Trail:');
  const auditLog = await prisma.auditLog.findFirst({
    where: {
      action: 'CALIBRATION_DATASET_CLASSIFIED',
      entityId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
    },
  });
  assert(Boolean(auditLog), 'Audit log entry CALIBRATION_DATASET_CLASSIFIED exists');
  const auditDetails = JSON.parse(auditLog?.details || '{}');
  assert(auditDetails.testNumber === 0, `Audit log records testNumber: 0`);
  assert(auditDetails.researchVersion === 'V0', `Audit log records researchVersion: V0`);
  assert(auditDetails.datasetType === 'PRELIMINARY_CALIBRATION', `Audit log records datasetType: PRELIMINARY_CALIBRATION`);

  // 5. Verify Reservation of Test 1, Test 2, and Test 3 for Official Student Testing
  console.log('\n5. Verifying Reservation of Test 1, Test 2, Test 3:');
  const officialSessions = await prisma.assessmentSession.findMany({
    where: {
      isDemo: false,
      datasetType: 'OFFICIAL_STUDENT_EVALUATION',
    },
  });
  assert(officialSessions.length === 0, `No official student sessions started yet (reserved): count=${officialSessions.length}`);

  const demoSessions = await prisma.assessmentSession.findMany({
    where: {
      id: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    },
  });
  for (const ds of demoSessions) {
    assert(ds.isDemo === true, `Demo session ${ds.id} is strictly marked isDemo: true`);
    assert(ds.datasetType === 'DEMO_TESTING', `Demo session ${ds.id} datasetType is DEMO_TESTING`);
    assert(ds.answerSource === 'DEMO_STUDENT', `Demo session ${ds.id} answerSource is DEMO_STUDENT`);
  }

  // 6. Verify System Settings
  console.log('\n6. Verifying System Settings:');
  const settings = await prisma.systemSetting.findFirst();
  assert(Boolean(settings), 'System settings record exists');
  const statuses = JSON.parse(settings?.testSetStatuses || '{}');
  assert(statuses.TEST_1 === 'ACTIVE', `Test 1 status is ACTIVE: ${statuses.TEST_1}`);
  assert(statuses.TEST_2 === 'DRAFT', `Test 2 status is DRAFT (reserved): ${statuses.TEST_2}`);
  assert(statuses.TEST_3 === 'DRAFT', `Test 3 status is DRAFT (reserved): ${statuses.TEST_3}`);

  console.log('\n🎉 ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!\n');
}

main()
  .catch((err) => {
    console.error('Verification failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
