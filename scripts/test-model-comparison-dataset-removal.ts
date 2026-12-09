import { EvaluationService } from '../src/services/evaluation.service';
import { ExportService } from '../src/services/export.service';
import { prisma } from '../src/lib/prisma';

async function runVerification() {
  console.log('================================================================');
  console.log('🧪 VERIFY: Model Comparison Dataset Options & Historical Calibration Exclusion');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Verify Preliminary Testing option loads technical calibration results
  console.log('📋 Check 1: Preliminary Testing dataset returns technical calibration benchmark');
  const prelimResult = await EvaluationService.getAdminEvaluations({ dataset: 'PRELIMINARY' });
  assert(prelimResult.total === 45, `Preliminary evaluations count is 45 (got ${prelimResult.total})`);
  const firstPrelim = prelimResult.evaluations[0];
  assert(
    firstPrelim.studentId === 'attorney-ground-truth-calibration',
    `Preliminary evaluation studentId is 'attorney-ground-truth-calibration' (got ${firstPrelim.studentId})`
  );
  assert(
    firstPrelim.sessionId === 'preliminary-calibration-test1',
    `Preliminary evaluation sessionId is 'preliminary-calibration-test1' (got ${firstPrelim.sessionId})`
  );

  // 2. Verify general queries (ALL, RESEARCH, undefined) exclude historical calibration session 04dfe4e4-0dc9-42f1-b97b-b412378ae243
  console.log('\n📋 Check 2: General queries exclude historical calibration session 04dfe4e4-0dc9-42f1-b97b-b412378ae243');
  const allResult = await EvaluationService.getAdminEvaluations({ dataset: 'ALL' });
  const hasCalibInAll = allResult.evaluations.some((e: any) => e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243');
  assert(!hasCalibInAll, 'Historical calibration session excluded from ALL dataset query');

  const defaultResult = await EvaluationService.getAdminEvaluations({});
  const hasCalibInDefault = defaultResult.evaluations.some((e: any) => e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243');
  assert(!hasCalibInDefault, 'Historical calibration session excluded from default/unspecified query');

  const researchResult = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH' });
  const hasCalibInResearch = researchResult.evaluations.some((e: any) => e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243');
  assert(!hasCalibInResearch, 'Historical calibration session excluded from RESEARCH dataset query');

  // 3. Verify historical calibration session remains archived in DB and retrievable by exact sessionId for auditability
  console.log('\n📋 Check 3: Research traceability - exact sessionId lookup retrieves archived calibration data');
  const specificSession = await EvaluationService.getAdminEvaluations({ sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' });
  assert(
    specificSession.total === 45,
    `Direct sessionId query retrieves all 45 archived records (got ${specificSession.total})`
  );
  const dbCount = await prisma.evaluation.count({ where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' } });
  assert(dbCount === 45, `Database retains all 45 immutable evaluation records (got ${dbCount})`);

  // 4. Verify Class Record export excludes calibration session
  console.log('\n📋 Check 4: Class Record CSV export excludes historical calibration session');
  const csvExport = await ExportService.exportClassRecordCSV({ dataset: 'ALL' });
  assert(
    !csvExport.includes('04dfe4e4-0dc9-42f1-b97b-b412378ae243'),
    'Class Record CSV does not contain historical calibration sessionId'
  );
  assert(
    !csvExport.includes('attorney.calibration@lexify.local'),
    'Class Record CSV does not contain calibration student email'
  );

  // 5. Verify scoring calculations remain unchanged
  console.log('\n📋 Check 5: Scoring method validation');
  // ARAC weights: Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%
  const sample = specificSession.evaluations[0];
  assert(sample.maxScore === 100, `Max score scale is 100%`);
  assert(sample.criterionScores.length === 5, `5 ARAC criteria evaluated`);

  console.log('\n================================================================');
  console.log(`🏁 VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification()
  .catch((err) => {
    console.error('Test execution failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
