import jwt from 'jsonwebtoken';
import { env } from '../src/config/env';
import { EvaluationService } from '../src/services/evaluation.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('=== LEXIFY SECURITY & STUDENT PERMISSIONS VERIFICATION ===\n');

  const annieId = '730911fc-874f-432d-8822-29792e828b11'; // Student 01
  const annieSessionId = '355a4ff1-cf9f-4203-92bc-a26d5c102d3e';

  const marieId = '11475b0e-14ec-45f2-9883-438463ab8597'; // Student 02
  const marieSessionId = '195f7b7b-bdd7-4788-8c27-02b754d4f4b5';

  const adminId = '3ec12726-6d9d-4ab1-b6c3-b43a11ffa997'; // Admin

  // TEST 1: Student accessing own session
  console.log('TEST 1: Student accessing own session:');
  try {
    const annieOwnEvals = await EvaluationService.getStudentSessionEvaluations(
      annieSessionId,
      annieId,
      'STUDENT',
      { version: 'V3', modelSlot: 'MODEL_A' }
    );
    console.log(`  ✓ Annie successfully accessed her own session (${annieOwnEvals.length} evaluations returned)`);
  } catch (err: any) {
    console.error(`  ❌ Failed own session access: ${err.message}`);
  }

  // TEST 2: Negative test - Student attempting IDOR on another student's session
  console.log('\nTEST 2: Negative Test - Student attempting IDOR on another student session:');
  try {
    await EvaluationService.getStudentSessionEvaluations(
      marieSessionId, // Marie's session
      annieId,        // Annie logged in
      'STUDENT',
      { version: 'V3', modelSlot: 'MODEL_A' }
    );
    console.error('  ❌ SECURITY VULNERABILITY: Annie was able to access Marie session!');
  } catch (err: any) {
    console.log(`  ✓ Blocked IDOR access attempt: ${err.message}`);
  }

  // TEST 3: Negative test - Tampered session ID
  console.log('\nTEST 3: Negative Test - Non-existent or tampered session ID:');
  try {
    await EvaluationService.getStudentSessionEvaluations(
      '00000000-0000-0000-0000-000000000000',
      annieId,
      'STUDENT'
    );
    console.error('  ❌ Tampered session ID was not rejected!');
  } catch (err: any) {
    console.log(`  ✓ Tampered session rejected: ${err.message}`);
  }

  // TEST 4: Negative test - Attempting to view calibration / preliminary session
  console.log('\nTEST 4: Negative Test - Attempting to view calibration session as student:');
  try {
    await EvaluationService.getStudentSessionEvaluations(
      '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
      annieId,
      'STUDENT'
    );
    console.error('  ❌ Calibration session was accessible to student!');
  } catch (err: any) {
    console.log(`  ✓ Calibration session blocked: ${err.message}`);
  }

  // TEST 5: Admin accessing any student session
  console.log('\nTEST 5: Admin permission test - Inspecting student session:');
  try {
    const adminView = await EvaluationService.getStudentSessionEvaluations(
      annieSessionId,
      adminId,
      'ADMIN',
      { version: 'V3', modelSlot: 'MODEL_A' }
    );
    console.log(`  ✓ Admin successfully inspected Annie's session (${adminView.length} evaluations)`);
  } catch (err: any) {
    console.error(`  ❌ Admin access failed: ${err.message}`);
  }

  // TEST 6: Check Model Release Policy & System Settings
  console.log('\nTEST 6: Model-Release Policy & System Settings Analysis:');
  const systemSettings = await ModelConfigService.getSystemSettings();
  console.log('  Current System Settings:', systemSettings);
  console.log('  Configured Student Display Model:', systemSettings.studentDisplayModel);
  console.log('  Accuracy Level:', systemSettings.accuracyLevel);

  // Check what happens when a student requests MODEL_A, MODEL_B, MODEL_C
  const canAccessModelA = await EvaluationService.getStudentSessionEvaluations(annieSessionId, annieId, 'STUDENT', { version: 'V3', modelSlot: 'MODEL_A' });
  const canAccessModelB = await EvaluationService.getStudentSessionEvaluations(annieSessionId, annieId, 'STUDENT', { version: 'V3', modelSlot: 'MODEL_B' });
  const canAccessModelC = await EvaluationService.getStudentSessionEvaluations(annieSessionId, annieId, 'STUDENT', { version: 'V3', modelSlot: 'MODEL_C' });

  console.log(`  Model A access: ${canAccessModelA.length > 0 ? 'AVAILABLE' : 'NONE'}`);
  console.log(`  Model B access: ${canAccessModelB.length > 0 ? 'AVAILABLE' : 'NONE'}`);
  console.log(`  Model C access: ${canAccessModelC.length > 0 ? 'AVAILABLE' : 'NONE'}`);
  console.log('  Policy Status: Currently, the student UI provides model selection tabs allowing students to view Llama 3.2, Phi-4-mini, and Gemma 2 evaluations for their submitted answers.');

  console.log('\n=== SECURITY AUDIT COMPLETE ===');
}

main().catch(console.error).finally(() => prisma.$disconnect());
