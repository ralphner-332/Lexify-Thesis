import { prisma } from '../src/lib/prisma';

async function inspectQuestions() {
  console.log('=== INVESTIGATION: LEXIFY QUESTION BANK ASSIGNMENT ===\n');

  const questions = await prisma.question.findMany({
    orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }],
    select: {
      id: true,
      code: true,
      title: true,
      testSet: true,
      orderIndex: true,
      isArchived: true,
      isActive: true,
      approvalStatus: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  console.log(`Total questions in database: ${questions.length}\n`);

  // Group by testSet
  const testSetGroups: Record<string, typeof questions> = {};
  for (const q of questions) {
    const key = q.testSet === null ? 'NULL' : q.testSet === '' ? 'EMPTY_STRING' : q.testSet;
    if (!testSetGroups[key]) testSetGroups[key] = [];
    testSetGroups[key].push(q);
  }

  console.log('--- GROUPED BY testSet ---');
  for (const [key, group] of Object.entries(testSetGroups)) {
    console.log(`testSet: "${key}" => count: ${group.length}`);
    for (const q of group) {
      console.log(`  - [${q.code}] orderIndex: ${q.orderIndex}, isArchived: ${q.isArchived}, isActive: ${q.isActive}, approvalStatus: ${q.approvalStatus}, title: "${q.title.slice(0, 45)}..."`);
    }
  }

  // Check how frontend computes them:
  const test1Questions = questions.filter((q) => q.testSet === 'TEST_1');
  const test2Questions = questions.filter((q) => q.testSet === 'TEST_2');
  const test3Questions = questions.filter((q) => q.testSet === 'TEST_3');
  const unassignedQuestions = questions.filter((q) => !q.testSet && !q.isArchived);
  const archivedQuestions = questions.filter((q) => q.isArchived);
  const assignedQuestions = questions.filter((q) => Boolean(q.testSet) || q.isArchived);

  console.log('\n--- FRONTEND LOGIC REPRODUCTION ---');
  console.log(`All: ${questions.length}`);
  console.log(`Test 1 (q.testSet === 'TEST_1'): ${test1Questions.length}`);
  console.log(`Test 2 (q.testSet === 'TEST_2'): ${test2Questions.length}`);
  console.log(`Test 3 (q.testSet === 'TEST_3'): ${test3Questions.length}`);
  console.log(`Unassigned (!q.testSet && !q.isArchived): ${unassignedQuestions.length}`);
  console.log(`Assigned in frontend (questions.length - unassignedQuestions.length): ${questions.length - unassignedQuestions.length}`);
  console.log(`Archived (q.isArchived): ${archivedQuestions.length}`);

  // Specifically identify the 10 questions that are counted as assigned but not under TEST_1:
  const extraAssigned = questions.filter((q) => (!unassignedQuestions.includes(q)) && (!test1Questions.includes(q)));
  console.log(`\n--- THE ${extraAssigned.length} EXTRA ASSIGNED QUESTIONS (NOT IN TEST 1) ---`);
  for (const q of extraAssigned) {
    console.log(`ID: ${q.id} | Code: ${q.code} | testSet: "${q.testSet}" | orderIndex: ${q.orderIndex} | isArchived: ${q.isArchived} | Title: ${q.title}`);
  }

  // Also check if any questions have evaluations associated with them
  const evalCounts = await prisma.evaluation.groupBy({
    by: ['questionId'],
    _count: { id: true },
  });
  const evalCountMap = new Map(evalCounts.map((ec) => [ec.questionId, ec._count.id]));

  console.log('\n--- EVALUATIONS PER EXTRA QUESTION ---');
  for (const q of extraAssigned) {
    console.log(`Code: ${q.code} (ID: ${q.id}) has ${evalCountMap.get(q.id) || 0} evaluations.`);
  }

  // Also check the 15 Test 1 questions
  console.log('\n--- EVALUATIONS PER TEST 1 QUESTION ---');
  for (const q of test1Questions) {
    console.log(`Code: ${q.code} (ID: ${q.id}) has ${evalCountMap.get(q.id) || 0} evaluations.`);
  }
}

inspectQuestions()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
