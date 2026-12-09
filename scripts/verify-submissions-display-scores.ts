import { EvaluationService } from '../src/services/evaluation.service';
import { ExportService } from '../src/services/export.service';
import { prisma } from '../src/lib/prisma';
import { isDecimalScoringRubric, percentageToCustomFivePoint } from '../src/utils/scoring';

export const isOfficialStudentSubmission = (item: {
  datasetType?: string | null;
  answerSource?: string | null;
  testSet?: string | null;
  testNumber?: number | null;
  researchVersion?: string | null;
  isDemo?: boolean | null;
}): boolean => {
  if (item.isDemo) return false;

  const dt = (item.datasetType || '').toUpperCase();
  if (
    !dt ||
    dt.includes('CALIBRATION') ||
    dt.includes('DEMO') ||
    dt.includes('PRELIMINARY') ||
    (dt !== 'OFFICIAL_STUDENT_EVALUATION' && dt !== 'OFFICIAL_STUDENT_RETEST')
  ) {
    return false;
  }

  const as = (item.answerSource || '').toUpperCase();
  if (
    !as ||
    as.includes('ATTORNEY') ||
    as.includes('DEMO') ||
    as.includes('PARTICIPANT') ||
    as !== 'STUDENT_SUBMISSION'
  ) {
    return false;
  }

  if (item.testSet === 'TEST_0' || item.testNumber === 0) {
    return false;
  }

  const rv = (item.researchVersion || '').toUpperCase();
  if (rv === 'V0') {
    return false;
  }

  if (item.testSet && !['TEST_1', 'TEST_2', 'TEST_3'].includes(item.testSet)) {
    return false;
  }

  return true;
};

const EXPECTED_MODEL_A_SCORES: Record<string, string> = {
  'Annie Castro': '55.68',
  'Charles Sapon': '43.13',
  'Frances Bequilla': '46.21',
  'Frank Prajes': '50.29',
  'James Autor': '43.83',
  'Marie Molde': '52.68',
  'Mariel Bayen': '53.35',
};

const EXPECTED_MODEL_B_SCORES: Record<string, string> = {
  'Annie Castro': '61.75',
  'Charles Sapon': '58.85',
  'Frances Bequilla': '55.40',
  'Frank Prajes': '59.65',
  'James Autor': '54.30',
  'Marie Molde': '65.00',
  'Mariel Bayen': '61.15',
};

const EXPECTED_MODEL_C_SCORES: Record<string, string> = {
  'Annie Castro': '52.50',
  'Charles Sapon': '51.00',
  'Frances Bequilla': '48.00',
  'Frank Prajes': '51.00',
  'James Autor': '46.25',
  'Marie Molde': '52.50',
  'Mariel Bayen': '51.75',
};

async function main() {
  console.log('=== VERIFYING STUDENT SUBMISSIONS DISPLAY SCORES & EXPORTS ===\n');
  let passCount = 0;
  let failCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passCount++;
    } else {
      console.error(`[FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
      failCount++;
    }
  }

  // 1. Fetch admin evaluations as the frontend Submissions page does
  const evalRes = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', limit: 2000 });
  const rawEvals = evalRes.evaluations || [];
  assert(rawEvals.length > 0, '1. Fetched RESEARCH evaluations from backend', `Found ${rawEvals.length}`);

  // 2. Validate frontend isOfficialStudentSubmission filter accepts retest evaluations
  const officialEvals = rawEvals.filter((e) => isOfficialStudentSubmission(e as any));
  const retestsInFilter = officialEvals.filter((e) => e.datasetType === 'OFFICIAL_STUDENT_RETEST');
  assert(
    retestsInFilter.length === 315,
    '2. isOfficialStudentSubmission includes all 315 OFFICIAL_STUDENT_RETEST records',
    `Found ${retestsInFilter.length}`
  );

  // 3. Simulate frontend session grouping logic from SubmissionsExplorer.tsx
  const map = new Map<string, {
    group: any;
    retestEvals: any[];
    originalEvals: any[];
  }>();

  officialEvals.forEach((e) => {
    if (!isOfficialStudentSubmission(e as any)) return;

    if (!map.has(e.sessionId)) {
      map.set(e.sessionId, {
        group: {
          sessionId: e.sessionId,
          studentId: e.studentId,
          studentName: e.studentName || 'Student',
          studentEmail: e.studentEmail || 'student@example.com',
          submittedAt: e.createdAt,
          evaluations: [],
        },
        retestEvals: [],
        originalEvals: [],
      });
    }
    const entry = map.get(e.sessionId)!;
    const isRetest =
      (e.datasetType || '').toUpperCase() === 'OFFICIAL_STUDENT_RETEST' &&
      (e.researchVersion === 'V1.0_RETEST' || !e.researchVersion);

    if (isRetest) {
      entry.retestEvals.push(e);
    } else {
      entry.originalEvals.push(e);
    }
  });

  const sessionGroups: any[] = [];
  map.forEach(({ group, retestEvals, originalEvals }) => {
    group.evaluations = retestEvals.length > 0 ? retestEvals : originalEvals;
    sessionGroups.push(group);
  });

  assert(sessionGroups.length === 7, '3. Exactly 7 official student sessions grouped', `Found ${sessionGroups.length}`);

  // 4. Verify each session has exactly 45 retest evaluations and 15 unique questions
  let allHave45Evals = true;
  let allHave15Questions = true;
  for (const sub of sessionGroups) {
    if (sub.evaluations.length !== 45) {
      allHave45Evals = false;
      console.error(`Session ${sub.sessionId} (${sub.studentName}) has ${sub.evaluations.length} evals (expected 45)`);
    }
    const uniqueQCount = new Set(sub.evaluations.map((e: any) => e.questionId)).size;
    if (uniqueQCount !== 15) {
      allHave15Questions = false;
      console.error(`Session ${sub.sessionId} (${sub.studentName}) has ${uniqueQCount} questions (expected 15)`);
    }
  }
  assert(allHave45Evals, '4a. Each student submission contains exactly 45 active evaluations (15 per model)');
  assert(allHave15Questions, '4b. Each student submission covers exactly 15 unique questions');

  // 5. Verify MODEL_A display scores match expected attorney decimal scores
  console.log('\n--- Checking MODEL_A Scores (Student-Facing Default: Meta Llama 3.2 3B) ---');
  let allModelAMatch = true;
  for (const sub of sessionGroups) {
    const displayEvals = sub.evaluations.filter((e: any) => e.modelSlot === 'MODEL_A');
    const isSubDecimal = displayEvals.some((e: any) => isDecimalScoringRubric(e));
    const totalScore = displayEvals.reduce((sum: number, e: any) => {
      if (isSubDecimal) {
        const s = e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : 0);
        return sum + Number(s);
      }
      return sum + (e.roundedScore !== undefined ? e.roundedScore : percentageToCustomFivePoint(e.numericalScore ?? 0));
    }, 0);

    const formattedScore = totalScore.toFixed(2);
    const expected = EXPECTED_MODEL_A_SCORES[sub.studentName];
    const matches = formattedScore === expected && displayEvals.length === 15;
    if (!matches) {
      allModelAMatch = false;
    }
    console.log(`- ${sub.studentName}: ${formattedScore} / 75.00 [Expected: ${expected} / 75.00] (${displayEvals.length} evals) -> ${matches ? 'OK' : 'MISMATCH'}`);
  }
  assert(allModelAMatch, '5. All 7 students display exact verified MODEL_A scores out of 75.00');

  // 6. Verify MODEL_B display scores (Microsoft Phi-4-mini)
  console.log('\n--- Checking MODEL_B Scores (Microsoft Phi-4-mini) ---');
  let allModelBMatch = true;
  for (const sub of sessionGroups) {
    const displayEvals = sub.evaluations.filter((e: any) => e.modelSlot === 'MODEL_B');
    const isSubDecimal = displayEvals.some((e: any) => isDecimalScoringRubric(e));
    const totalScore = displayEvals.reduce((sum: number, e: any) => {
      if (isSubDecimal) {
        const s = e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : 0);
        return sum + Number(s);
      }
      return sum + (e.roundedScore !== undefined ? e.roundedScore : percentageToCustomFivePoint(e.numericalScore ?? 0));
    }, 0);

    const formattedScore = totalScore.toFixed(2);
    const expected = EXPECTED_MODEL_B_SCORES[sub.studentName];
    const matches = formattedScore === expected && displayEvals.length === 15;
    if (!matches) {
      allModelBMatch = false;
    }
    console.log(`- ${sub.studentName}: ${formattedScore} / 75.00 [Expected: ${expected} / 75.00] (${displayEvals.length} evals) -> ${matches ? 'OK' : 'MISMATCH'}`);
  }
  assert(allModelBMatch, '6. All 7 students display exact verified MODEL_B scores out of 75.00');

  // 7. Verify MODEL_C display scores (Google Gemma 2 2B)
  console.log('\n--- Checking MODEL_C Scores (Google Gemma 2 2B) ---');
  let allModelCMatch = true;
  for (const sub of sessionGroups) {
    const displayEvals = sub.evaluations.filter((e: any) => e.modelSlot === 'MODEL_C');
    const isSubDecimal = displayEvals.some((e: any) => isDecimalScoringRubric(e));
    const totalScore = displayEvals.reduce((sum: number, e: any) => {
      if (isSubDecimal) {
        const s = e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : 0);
        return sum + Number(s);
      }
      return sum + (e.roundedScore !== undefined ? e.roundedScore : percentageToCustomFivePoint(e.numericalScore ?? 0));
    }, 0);

    const formattedScore = totalScore.toFixed(2);
    const expected = EXPECTED_MODEL_C_SCORES[sub.studentName];
    const matches = formattedScore === expected && displayEvals.length === 15;
    if (!matches) {
      allModelCMatch = false;
    }
    console.log(`- ${sub.studentName}: ${formattedScore} / 75.00 [Expected: ${expected} / 75.00] (${displayEvals.length} evals) -> ${matches ? 'OK' : 'MISMATCH'}`);
  }
  assert(allModelCMatch, '7. All 7 students display exact verified MODEL_C scores out of 75.00');

  // 8. Verify No historical scores or 30-evaluations mixed
  let noMixing = true;
  for (const sub of sessionGroups) {
    for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
      const slotEvals = sub.evaluations.filter((e: any) => e.modelSlot === slot);
      if (slotEvals.length !== 15) {
        noMixing = false;
      }
      const hasHistorical = slotEvals.some((e: any) => e.datasetType !== 'OFFICIAL_STUDENT_RETEST');
      if (hasHistorical) {
        noMixing = false;
      }
    }
  }
  assert(noMixing, '8. No historical scores mixed into official retest totals');

  // 9. Verify Class Record Excel Export generates with retest decimal scores
  console.log('\n--- Checking Class Record Excel Export ---');
  const excelBuffer = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
  assert(excelBuffer.length > 5000, '9. Class Record Excel generated successfully', `Size: ${excelBuffer.length} bytes`);

  // 10. Verify Comparative Matrix CSV Export generates with retest decimal scores
  console.log('\n--- Checking Research Datasets CSV Export ---');
  const csvs = await ExportService.exportResearchDatasetsCSV({});
  const compMatrixCsv = csvs['05_model_comparative_matrix.csv'];
  assert(
    Boolean(compMatrixCsv && compMatrixCsv.includes('model_a_score') && compMatrixCsv.includes('maxDelta')),
    '10. Comparative Matrix CSV generated with model_a_score and maxDelta'
  );

  // 11. Verify Database Integrity: historical records unchanged
  const totalInDb = await prisma.evaluation.count();
  const historicalInDb = await prisma.evaluation.count({ where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' } });
  const retestsInDb = await prisma.evaluation.count({ where: { datasetType: 'OFFICIAL_STUDENT_RETEST' } });
  assert(
    historicalInDb === 315 && retestsInDb === 315,
    '11. SQLite database records intact: 315 historical + 315 retest evaluations',
    `Historical: ${historicalInDb}, Retest: ${retestsInDb}, Total: ${totalInDb}`
  );

  console.log(`\n========================================`);
  console.log(`SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
  console.log(`========================================\n`);

  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error during verification:', err);
  process.exit(1);
});
