import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runVerification() {
  console.log('================================================================');
  console.log('🧪 RUNNING FULL LEXIFY TEST 0 / V0 & AGREEMENT REMOVAL VERIFICATION');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Log in to API
  let token = '';
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@lexify.local',
        password: 'Password123!',
      }),
    });
    const loginData = (await loginRes.json()) as any;
    token = loginData.token;
    assert(!!token, 'Admin authentication successful');
  } catch (err: any) {
    assert(false, `Admin authentication failed: ${err.message}`);
  }

  // 2. Query /api/evaluations
  try {
    const evalRes = await fetch('http://localhost:5000/api/evaluations', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const evalData = (await evalRes.json()) as any;
    const evals: any[] = evalData.data?.evaluations || [];
    assert(evals.length >= 45, `Admin evaluations returned (${evals.length} total)`);

    const calibrationEvals = evals.filter(
      (e) =>
        e.datasetType === 'PRELIMINARY_CALIBRATION' ||
        e.answerSource === 'ATTORNEY_REFERENCE' ||
        e.testNumber === 0 ||
        e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243'
    );
    assert(calibrationEvals.length === 45, `Found exact 45 preliminary calibration evaluations (found ${calibrationEvals.length})`);

    const allHaveTest0AndV0 = calibrationEvals.every(
      (e) =>
        e.testNumber === 0 &&
        e.testSet === 'TEST_0' &&
        e.researchVersion === 'V0' &&
        e.studentName === 'Attorney Ground Truth Calibration' &&
        e.agentVersionTag === 'V0'
    );
    assert(allHaveTest0AndV0, 'All 45 calibration evaluations mapped to Test 0, V0, Attorney Ground Truth Calibration');

    // Check scores
    let modelASum = 0;
    let modelBSum = 0;
    let modelCSum = 0;
    calibrationEvals.forEach((e) => {
      const slot = e.modelSlot;
      if (slot === 'MODEL_A') modelASum += e.numericalScore;
      else if (slot === 'MODEL_B') modelBSum += e.numericalScore;
      else if (slot === 'MODEL_C') modelCSum += e.numericalScore;
    });

    assert(modelASum === 1018, `Model A score preserved: ${modelASum} === 1018`);
    assert(modelBSum === 1354, `Model B score preserved: ${modelBSum} === 1354`);
    assert(modelCSum === 1434, `Model C score preserved: ${modelCSum} === 1434`);
    assert(modelASum + modelBSum + modelCSum === 3806, `Total calibration score preserved: 3806`);
  } catch (err: any) {
    assert(false, `Evaluation API query failed: ${err.message}`);
  }

  // 3. Query filtered by testNumber=1 vs testNumber=0
  try {
    const test0Res = await fetch('http://localhost:5000/api/evaluations?testNumber=0', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const test0Data = (await test0Res.json()) as any;
    const test0Evals: any[] = test0Data.data?.evaluations || [];
    assert(test0Evals.length === 45, `testNumber=0 filter returned 45 evaluations (found ${test0Evals.length})`);

    // Verify that NO preliminary calibration records appear in testNumber=1
    const test1Res = await fetch('http://localhost:5000/api/evaluations?testNumber=1', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const test1Data = (await test1Res.json()) as any;
    const test1Evals: any[] = test1Data.data?.evaluations || [];
    const test1HasCalib = test1Evals.some(
      (e: any) =>
        e.datasetType === 'PRELIMINARY_CALIBRATION' ||
        e.answerSource === 'ATTORNEY_REFERENCE' ||
        e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243'
    );
    assert(!test1HasCalib, 'Test 1 query does not contain any preliminary calibration records');

    // Verify that official student evaluations for Test 1 is 0
    const test1OfficialRes = await fetch('http://localhost:5000/api/evaluations?testNumber=1&datasetType=OFFICIAL_STUDENT_EVALUATION', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const test1OfficialData = (await test1OfficialRes.json()) as any;
    const test1OfficialEvals: any[] = test1OfficialData.data?.evaluations || [];
    assert(test1OfficialEvals.length === 0, 'No official student evaluations in Test 1 (reserved for future testing)');
  } catch (err: any) {
    assert(false, `Evaluation filter query failed: ${err.message}`);
  }

  // 4. Check Database State directly
  try {
    // Check Questions
    const attorneyQuestions = await prisma.question.findMany({
      where: { code: { startsWith: 'TEST1-Q' } },
    });
    assert(attorneyQuestions.length === 15, `Preserved all 15 attorney questions (found ${attorneyQuestions.length})`);

    // Check Question records have not been damaged
    const q1 = attorneyQuestions.find((q) => q.code === 'TEST1-Q01');
    assert(!!q1 && q1.scenario.length > 50, 'TEST1-Q01 content intact and untampered');

    // Check Baseline Rubric
    const baselineRubric = await prisma.rubric.findFirst({
      where: { version: 'V1.0-COMMON' },
    });
    assert(!!baselineRubric, 'Baseline rubric V1.0-COMMON exists');
    assert(baselineRubric?.version === 'V1.0-COMMON', `Baseline rubric internal version is V1.0-COMMON (found ${baselineRubric?.version})`);
    assert(baselineRubric?.isLocked === true, 'Baseline rubric remains locked');

    // Check System Settings
    const setting = await prisma.systemSetting.findFirst();
    assert(!!setting, 'System setting exists');

    // Check Session Classification
    const calibrationSession = await prisma.assessmentSession.findUnique({
      where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    });
    assert(calibrationSession?.datasetType === 'PRELIMINARY_CALIBRATION', `Calibration session datasetType is PRELIMINARY_CALIBRATION (found ${calibrationSession?.datasetType})`);
    assert(calibrationSession?.answerSource === 'ATTORNEY_REFERENCE', `Calibration session answerSource is ATTORNEY_REFERENCE (found ${calibrationSession?.answerSource})`);
    assert(calibrationSession?.testNumber === 0, `Calibration session testNumber is 0 (found ${calibrationSession?.testNumber})`);
    assert(calibrationSession?.researchVersion === 'V0', `Calibration session researchVersion is V0 (found ${calibrationSession?.researchVersion})`);

    // Check that NO official sessions exist
    const officialSessions = await prisma.assessmentSession.findMany({
      where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
    });
    assert(officialSessions.length === 0, `No official student evaluation sessions exist (found ${officialSessions.length})`);
  } catch (err: any) {
    assert(false, `Database check failed: ${err.message}`);
  } finally {
    await prisma.$disconnect();
  }

  console.log(`\n================================================================`);
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`================================================================`);

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification().catch((e) => {
  console.error(e);
  process.exit(1);
});
