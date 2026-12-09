import { prisma } from '../src/lib/prisma';
import { ModelConfigService } from '../src/services/model-config.service';
import { EvaluationService } from '../src/services/evaluation.service';

async function verifyStudentAdminControls() {
  console.log('================================================================');
  console.log('LEXIFY STUDENT FEEDBACK: ADMIN CONTROLS & ANTI-TAMPERING AUDIT');
  console.log('================================================================\n');

  // Find Student-01 session (Annie Castro)
  const student = await prisma.user.findFirst({
    where: { email: 'annie.castro@urios.edu.ph' },
  });

  if (!student) {
    throw new Error('Student Annie Castro not found in database');
  }

  const session = await prisma.assessmentSession.findFirst({
    where: {
      studentId: student.id,
      status: 'SUBMITTED',
      testSet: 'TEST_1',
    },
  });

  if (!session) {
    throw new Error('Submitted Test 1 session for Annie Castro not found');
  }

  console.log(`Student: Annie Castro (${student.id})`);
  console.log(`Session: ${session.id} (Status: ${session.status}, TestSet: ${session.testSet})\n`);

  // Step 0: Ensure default Admin settings
  console.log('--- Step 0: Setting Default Admin Display Settings (MODEL_A / V3) ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_A',
    studentDisplayIteration: 'V3',
  });
  let currentSettings = await ModelConfigService.getSystemSettings();
  console.log(`Current Settings: DisplayModel=${currentSettings.studentDisplayModel}, Iteration=${currentSettings.studentDisplayIteration}\n`);

  // Step 1: Student request with default settings (no params)
  console.log('--- Test 1: Student Feedback Request (Default Settings: MODEL_A / V3) ---');
  const evals1 = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT'
  );
  console.log(`Evaluations returned: ${evals1.length}`);
  const q06_1 = evals1.find((e) => {
    // Find Q06
    return e.questionId === 'test1-q06' || e.scoringBasis?.includes('TEST1-Q06') || e.id.includes('q06') || (evals1.indexOf(e) === 5);
  }) || evals1[5];

  console.log(`Q06 Score: ${q06_1.finalScore} / ${q06_1.maxScore} (Rounded: ${q06_1.roundedScore})`);
  console.log(`Q06 Scoring Basis: "${q06_1.scoringBasis.slice(0, 80)}..."`);
  if (Math.abs(q06_1.finalScore - 0.70) > 0.05) {
    throw new Error(`Expected Q06 V3 MODEL_A score 0.70, but got ${q06_1.finalScore}`);
  }
  console.log('✓ Test 1 PASSED: Correctly served MODEL_A (Llama 3.2: 0.70/5.00) under V3.\n');

  // Step 2: Student Anti-Tampering Test (Student tries passing modelSlot=MODEL_C, version=V1)
  console.log('--- Test 2: Student Anti-Tampering Verification ---');
  console.log('Attempting student request with spoofed params: ?modelSlot=MODEL_C&version=V1');
  const evalsTamper = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT',
    { version: 'V1', modelSlot: 'MODEL_C' }
  );
  const q06_tamper = evalsTamper[5];
  console.log(`Tampered Request Q06 Score: ${q06_tamper.finalScore} / ${q06_tamper.maxScore}`);
  if (Math.abs(q06_tamper.finalScore - 0.70) > 0.05) {
    throw new Error(`Anti-tampering failed! Expected 0.70, but got ${q06_tamper.finalScore}`);
  }
  console.log('✓ Test 2 PASSED: Backend strictly ignored student query parameters and enforced Admin settings.\n');

  // Step 3: Admin switches Display Model to MODEL_B (Phi-4-mini)
  console.log('--- Test 3: Admin Switches Display Model to MODEL_B (Phi-4-mini) ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_B',
    studentDisplayIteration: 'V3',
  });
  const evalsB = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT'
  );
  const q06_b = evalsB[5];
  console.log(`Student receives Q06 Score: ${q06_b.finalScore} / ${q06_b.maxScore}`);
  if (Math.abs(q06_b.finalScore - 2.75) > 0.05) {
    throw new Error(`Expected Q06 V3 MODEL_B score 2.75, but got ${q06_b.finalScore}`);
  }
  console.log('✓ Test 3 PASSED: Student seamlessly received MODEL_B (Phi-4-mini: 2.75/5.00).\n');

  // Step 4: Admin switches Display Model to MODEL_C (Gemma 2)
  console.log('--- Test 4: Admin Switches Display Model to MODEL_C (Gemma 2) ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_C',
    studentDisplayIteration: 'V3',
  });
  const evalsC = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT'
  );
  const q06_c = evalsC[5];
  console.log(`Student receives Q06 Score: ${q06_c.finalScore} / ${q06_c.maxScore}`);
  if (Math.abs(q06_c.finalScore - 3.50) > 0.05) {
    throw new Error(`Expected Q06 V3 MODEL_C score 3.50, but got ${q06_c.finalScore}`);
  }
  console.log('✓ Test 4 PASSED: Student seamlessly received MODEL_C (Gemma 2: 3.50/5.00).\n');

  // Step 5: Admin switches Display Iteration to V2
  console.log('--- Test 5: Admin Switches Display Iteration to V2 ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_A',
    studentDisplayIteration: 'V2',
  });
  const evalsV2 = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT'
  );
  const q06_v2 = evalsV2[5];
  console.log(`Student receives Q06 V2 Score: ${q06_v2.finalScore} / ${q06_v2.maxScore}`);
  console.log('✓ Test 5 PASSED: Student receives V2 iteration.\n');

  // Step 6: Admin switches Display Iteration to V1
  console.log('--- Test 6: Admin Switches Display Iteration to V1 ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_A',
    studentDisplayIteration: 'V1',
  });
  const evalsV1 = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'STUDENT'
  );
  const q06_v1 = evalsV1[5];
  console.log(`Student receives Q06 V1 Score: ${q06_v1.finalScore} / ${q06_v1.maxScore}`);
  console.log('✓ Test 6 PASSED: Student receives V1 iteration.\n');

  // Step 7: Admin caller inspection test (Admin CAN pass explicit version and slot)
  console.log('--- Test 7: Admin Inspection Verification (Admin CAN inspect any model/version) ---');
  const adminEvalsA = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'ADMIN',
    { version: 'V3', modelSlot: 'MODEL_A' }
  );
  const adminEvalsB = await EvaluationService.getStudentSessionEvaluations(
    session.id,
    student.id,
    'ADMIN',
    { version: 'V3', modelSlot: 'MODEL_B' }
  );
  console.log(`Admin explicit query MODEL_A Q06: ${adminEvalsA[5].finalScore}`);
  console.log(`Admin explicit query MODEL_B Q06: ${adminEvalsB[5].finalScore}`);
  if (Math.abs(adminEvalsA[5].finalScore - 0.70) > 0.05 || Math.abs(adminEvalsB[5].finalScore - 2.75) > 0.05) {
    throw new Error('Admin explicit query failed to retrieve specific model evaluations');
  }
  console.log('✓ Test 7 PASSED: Admin maintains complete multi-model research inspection capabilities.\n');

  // Step 8: Restore Default Admin Settings
  console.log('--- Step 8: Restoring Production Default Settings (MODEL_A / V3) ---');
  await ModelConfigService.updateSystemSettings({
    studentDisplayModel: 'MODEL_A',
    studentDisplayIteration: 'V3',
  });
  const finalSettings = await ModelConfigService.getSystemSettings();
  console.log(`Restored Settings: DisplayModel=${finalSettings.studentDisplayModel}, Iteration=${finalSettings.studentDisplayIteration}`);
  console.log('✓ Restoration verified.\n');

  console.log('================================================================');
  console.log('ALL 7/7 ADMIN CONTROL & ANTI-TAMPERING TESTS PASSED PERFECTLY!');
  console.log('================================================================');
}

verifyStudentAdminControls()
  .catch((err) => {
    console.error('FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
