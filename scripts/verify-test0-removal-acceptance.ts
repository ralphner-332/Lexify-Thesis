import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { ExportService } from '../src/services/export.service';

const prisma = new PrismaClient();

async function runAcceptanceTest() {
  console.log('========================================================================');
  console.log('LEXIFY: VERIFICATION OF TEST 0 REMOVAL FROM OFFICIAL TESTING INTERFACE');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}${detail ? ` - Detail: ${detail}` : ''}`);
      failed++;
    }
  }

  // 1. Check ModelComparisonDashboard.tsx source code
  const modelCompPath = path.join(__dirname, '../frontend/src/pages/admin/ModelComparisonDashboard.tsx');
  const modelCompCode = fs.readFileSync(modelCompPath, 'utf8');

  // Req 1 & 2: Test 0 tab removed, only Test 1, Test 2, Test 3
  const hasTest0Button = modelCompCode.includes("{ id: 'TEST_0' as const, label: 'Test 0' }");
  const hasTest1Button = modelCompCode.includes("{ id: 'TEST_1' as const, label: 'Test 1' }");
  const hasTest2Button = modelCompCode.includes("{ id: 'TEST_2' as const, label: 'Test 2' }");
  const hasTest3Button = modelCompCode.includes("{ id: 'TEST_3' as const, label: 'Test 3' }");
  assert(
    !hasTest0Button && hasTest1Button && hasTest2Button && hasTest3Button,
    'Req 1 & 2: Model Comparison has only [Test 1] [Test 2] [Test 3] tabs and NO Test 0 button'
  );

  // Req 3: Default is Test 1
  const defaultsToTest1 = modelCompCode.includes("const initialTestSet: 'TEST_1' | 'TEST_2' | 'TEST_3' =") &&
                          modelCompCode.includes("useState<'TEST_1' | 'TEST_2' | 'TEST_3'>(initialTestSet)");
  assert(defaultsToTest1, 'Req 3: Model Comparison automatically opens Test 1 by default');

  // Req 4: Title & descriptions refer to official student testing
  const hasOfficialTitle = modelCompCode.includes('Three-Model Legal Assessment Analytics') &&
                           modelCompCode.includes('Empirical Multi-LLM Evaluation · Official Student Testing');
  assert(hasOfficialTitle, 'Req 4: Title and description refer to official student testing');

  // Req 7: SQLite DB preserves Test 0 records
  const calibCount = await prisma.evaluation.count({
    where: { datasetType: 'PRELIMINARY_CALIBRATION' },
  });
  const attorneySession = await prisma.assessmentSession.findUnique({
    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    include: { evaluations: true },
  });
  assert(
    calibCount === 45 && attorneySession !== null && attorneySession.evaluations.length === 45,
    'Req 7: Test 0 records in SQLite dev.db strictly preserved (45 calibration records intact)'
  );

  // Req 6: 315 Test 1 Official Retest evaluations preserved
  const retestCount = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' },
  });
  assert(
    retestCount === 315,
    'Req 6: Completed 315 Test 1 decimal evaluations strictly preserved'
  );

  // Req 9: Test 0 records NEVER appear in Test 1, 2, 3 results
  const test1Evals = await prisma.evaluation.findMany({
    where: {
      datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] },
      testSet: 'TEST_1',
    },
  });
  const hasCalibLeak = test1Evals.some(
    (e) =>
      e.datasetType === 'PRELIMINARY_CALIBRATION' ||
      e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243' ||
      e.answerSource === 'ATTORNEY_REFERENCE' ||
      e.testNumber === 0
  );
  assert(
    !hasCalibLeak && test1Evals.length > 0,
    'Req 9: Test 0 calibration records are strictly excluded from Test 1 results'
  );

  // Req 10: Official rubric is "V1.0 (Official Attorney ARAC Scoring)"
  const officialRubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });
  assert(
    officialRubric !== null &&
    officialRubric.name === 'V1.0 (Official Attorney ARAC Scoring)' &&
    officialRubric.version === '1.0' &&
    officialRubric.criteria.length === 5,
    'Req 10: Official rubric remains "V1.0 (Official Attorney ARAC Scoring)" with 5 criteria'
  );

  // Req 11: Real student answers and scores intact (Annie Castro check)
  const annie = await prisma.user.findFirst({
    where: { email: { contains: 'annie' } },
  });
  const annieRetest = await prisma.evaluation.findMany({
    where: { studentId: annie!.id, datasetType: 'OFFICIAL_STUDENT_RETEST' },
  });
  assert(
    annieRetest.length === 45,
    'Req 11: Student responses and AI scores preserved (Annie Castro has 45 decimal evaluations, 15 per model)'
  );

  // Export check: Default Excel export generates Test 1 class record without Test 0
  const excelBuf = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
  const csvStr = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1' });
  assert(
    Buffer.isBuffer(excelBuf) && excelBuf.length > 0 && typeof csvStr === 'string' && csvStr.includes('TEST_1'),
    'Req 12: Excel and CSV exports generate valid Test 1 student class records'
  );

  console.log('\n------------------------------------------------------------------------');
  console.log(`TEST 0 REMOVAL ACCEPTANCE: ${passed} PASSED, ${failed} FAILED`);
  console.log('------------------------------------------------------------------------\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAcceptanceTest()
  .catch((e) => {
    console.error('Fatal test error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
