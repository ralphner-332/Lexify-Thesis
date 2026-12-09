import { prisma } from '../src/lib/prisma';

async function verifyQuestionBankCounts() {
  console.log('=== VERIFYING QUESTION BANK COUNTS & FILTERING ===\n');

  // Fetch questions as frontend does
  const questions = await prisma.question.findMany({
    orderBy: [{ testSet: 'asc' }, { orderIndex: 'asc' }, { code: 'asc' }],
  });

  console.log(`Total database records fetched: ${questions.length} (Expected: 40)`);
  if (questions.length !== 40) throw new Error(`Expected 40 database questions, got ${questions.length}`);

  // Replicate exact frontend QuestionManager derived counts
  const activeQuestions = questions.filter((q) => !q.isArchived);
  const test1Questions = questions.filter((q) => q.testSet === 'TEST_1' && !q.isArchived);
  const test2Questions = questions.filter((q) => q.testSet === 'TEST_2' && !q.isArchived);
  const test3Questions = questions.filter((q) => q.testSet === 'TEST_3' && !q.isArchived);
  const assignedQuestions = questions.filter((q) => Boolean(q.testSet) && !q.isArchived);
  const unassignedQuestions = questions.filter((q) => !q.testSet && !q.isArchived);
  const archivedQuestions = questions.filter((q) => q.isArchived);

  console.log('\n--- VERIFYING DISPLAYED BADGES ---');
  console.log(`1. All Active Bank Questions: ${activeQuestions.length} (Expected: 30)`);
  console.log(`2. Assigned Questions Badge: ${assignedQuestions.length} (Expected: 15)`);
  console.log(`3. Unassigned Questions Badge: ${unassignedQuestions.length} (Expected: 15)`);
  console.log(`4. Test 1 Badge: ${test1Questions.length}/15 (Expected: 15/15)`);
  console.log(`5. Test 2 Badge: ${test2Questions.length} (Expected: 0)`);
  console.log(`6. Test 3 Badge: ${test3Questions.length} (Expected: 0)`);
  console.log(`7. Archived Dropdown Count: ${archivedQuestions.length} (Expected: 10)`);

  if (activeQuestions.length !== 30) throw new Error(`Expected 30 active questions, got ${activeQuestions.length}`);
  if (assignedQuestions.length !== 15) throw new Error(`Expected 15 assigned questions, got ${assignedQuestions.length}`);
  if (unassignedQuestions.length !== 15) throw new Error(`Expected 15 unassigned questions, got ${unassignedQuestions.length}`);
  if (test1Questions.length !== 15) throw new Error(`Expected 15 Test 1 questions, got ${test1Questions.length}`);
  if (test2Questions.length !== 0) throw new Error(`Expected 0 Test 2 questions, got ${test2Questions.length}`);
  if (test3Questions.length !== 0) throw new Error(`Expected 0 Test 3 questions, got ${test3Questions.length}`);
  if (archivedQuestions.length !== 10) throw new Error(`Expected 10 archived questions, got ${archivedQuestions.length}`);

  // Replicate exact frontend filteredQuestions filter function
  function getFilteredQuestions(
    selectedTab: 'BANK' | 'TEST_1' | 'TEST_2' | 'TEST_3',
    bankFilter: 'ALL' | 'UNASSIGNED' | 'ASSIGNED',
    statusFilter: string
  ) {
    return questions.filter((q) => {
      // Tab filter
      if (selectedTab === 'TEST_1' && (q.testSet !== 'TEST_1' || q.isArchived)) return false;
      if (selectedTab === 'TEST_2' && (q.testSet !== 'TEST_2' || q.isArchived)) return false;
      if (selectedTab === 'TEST_3' && (q.testSet !== 'TEST_3' || q.isArchived)) return false;

      // Normal active bank view excludes archived unless statusFilter is specifically 'ARCHIVED'
      if (statusFilter === 'ARCHIVED') {
        if (!q.isArchived) return false;
      } else {
        if (q.isArchived) return false;
        if (statusFilter !== 'ALL' && q.approvalStatus !== statusFilter) return false;
      }

      // Sub-filter inside Question Bank tab
      if (selectedTab === 'BANK') {
        if (bankFilter === 'UNASSIGNED' && q.testSet) return false;
        if (bankFilter === 'ASSIGNED' && !q.testSet) return false;
      }

      return true;
    });
  }

  console.log('\n--- VERIFYING BADGE-TO-ROW ALIGNMENT ---');
  const bankAllRows = getFilteredQuestions('BANK', 'ALL', 'ALL');
  console.log(`Bank Tab [ALL] rows: ${bankAllRows.length} (Matches Badge: ${bankAllRows.length === activeQuestions.length})`);
  if (bankAllRows.length !== 30) throw new Error(`Expected 30 rows for Bank ALL, got ${bankAllRows.length}`);

  const bankAssignedRows = getFilteredQuestions('BANK', 'ASSIGNED', 'ALL');
  console.log(`Bank Tab [ASSIGNED] rows: ${bankAssignedRows.length} (Matches Badge: ${bankAssignedRows.length === assignedQuestions.length})`);
  if (bankAssignedRows.length !== 15) throw new Error(`Expected 15 rows for Bank ASSIGNED, got ${bankAssignedRows.length}`);

  const bankUnassignedRows = getFilteredQuestions('BANK', 'UNASSIGNED', 'ALL');
  console.log(`Bank Tab [UNASSIGNED] rows: ${bankUnassignedRows.length} (Matches Badge: ${bankUnassignedRows.length === unassignedQuestions.length})`);
  if (bankUnassignedRows.length !== 15) throw new Error(`Expected 15 rows for Bank UNASSIGNED, got ${bankUnassignedRows.length}`);

  const bankArchivedRows = getFilteredQuestions('BANK', 'ALL', 'ARCHIVED');
  console.log(`Bank Tab [Status: ARCHIVED] rows: ${bankArchivedRows.length} (Matches Dropdown: ${bankArchivedRows.length === archivedQuestions.length})`);
  if (bankArchivedRows.length !== 10) throw new Error(`Expected 10 rows for Bank ARCHIVED, got ${bankArchivedRows.length}`);

  const test1Rows = getFilteredQuestions('TEST_1', 'ALL', 'ALL');
  console.log(`Test 1 Tab rows: ${test1Rows.length} (Matches Badge: ${test1Rows.length === test1Questions.length})`);
  if (test1Rows.length !== 15) throw new Error(`Expected 15 rows for Test 1, got ${test1Rows.length}`);

  const test2Rows = getFilteredQuestions('TEST_2', 'ALL', 'ALL');
  console.log(`Test 2 Tab rows: ${test2Rows.length} (Matches Badge: ${test2Rows.length === test2Questions.length})`);
  if (test2Rows.length !== 0) throw new Error(`Expected 0 rows for Test 2, got ${test2Rows.length}`);

  const test3Rows = getFilteredQuestions('TEST_3', 'ALL', 'ALL');
  console.log(`Test 3 Tab rows: ${test3Rows.length} (Matches Badge: ${test3Rows.length === test3Questions.length})`);
  if (test3Rows.length !== 0) throw new Error(`Expected 0 rows for Test 3, got ${test3Rows.length}`);

  console.log('\n--- VERIFYING IMMUTABILITY & DATABASE PRESERVATION ---');
  // Check calibration evaluations
  const calibEvals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
  });
  const modelA = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_A');
  const modelB = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_B');
  const modelC = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_C');
  const sumA = modelA.reduce((s: number, e: any) => s + e.numericalScore, 0);
  const sumB = modelB.reduce((s: number, e: any) => s + e.numericalScore, 0);
  const sumC = modelC.reduce((s: number, e: any) => s + e.numericalScore, 0);
  console.log(`Scores check: Model A = ${sumA} (1018), Model B = ${sumB} (1354), Model C = ${sumC} (1434). Total = ${sumA + sumB + sumC} (3806)`);
  if (sumA !== 1018 || sumB !== 1354 || sumC !== 1434) {
    throw new Error('Evaluation scores modified! Immutability violated.');
  }

  // Check official evaluations count
  const officialCount = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_EVALUATION',
      sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    },
  });
  console.log(`Official Student Evaluations Count: ${officialCount} (Expected: 0)`);
  if (officialCount !== 0) throw new Error('Official student evaluations exist unexpectedly!');

  console.log('\n>>> ALL QUESTION BANK FILTER & COUNT CHECKS PASSED PERFECTLY! <<<');
}

verifyQuestionBankCounts()
  .catch((e) => {
    console.error('VERIFICATION FAILED:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
