/**
 * Isolated Unit & Integration Test for Safe Resume & Duplicate Prevention
 * Uses isolated mock data without touching production research tables.
 */

import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

interface MockEval {
  id: string;
  sessionId: string;
  questionId: string;
  modelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C';
  agentVersionId: string;
  numericalScore: number | null;
  criterionScores: string;
  researchVersion: string;
}

interface ResumeAnalysisResult {
  totalStudySize: number;
  validCompletedCount: number;
  remainingCount: number;
  duplicateKeysCount: number;
  malformedCount: number;
  status: 'CLEAN_INITIAL_STATE' | 'PARTIAL_RESUME' | 'FULLY_COMPLETED' | 'MALFORMED_WARNING';
  remainingTargets: { sessionId: string; questionId: string; modelSlot: string }[];
}

function analyzeResumeWorkload(
  allPlanned: { sessionId: string; questionId: string; modelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C' }[],
  existingEvaluations: MockEval[],
  targetAgentVersionId: string
): ResumeAnalysisResult {
  const completedKeys = new Set<string>();
  const duplicateKeys = new Set<string>();
  const malformedIds: string[] = [];
  let validCompletedCount = 0;

  existingEvaluations.forEach((ev) => {
    const key = `${ev.sessionId}_${ev.questionId}_${ev.modelSlot}`;
    const criteria = safeParseJson(ev.criterionScores, []);
    const isValid =
      ev.numericalScore !== null &&
      ev.numericalScore !== undefined &&
      ev.numericalScore >= 0 &&
      ev.numericalScore <= 5.00 &&
      Array.isArray(criteria) &&
      criteria.length === 5 &&
      ev.agentVersionId === targetAgentVersionId &&
      ev.researchVersion === 'V2';

    if (!isValid) {
      malformedIds.push(ev.id);
      return;
    }

    if (completedKeys.has(key)) {
      duplicateKeys.add(key);
    } else {
      completedKeys.add(key);
      validCompletedCount++;
    }
  });

  const remainingTargets = allPlanned.filter(
    (p) => !completedKeys.has(`${p.sessionId}_${p.questionId}_${p.modelSlot}`)
  );

  let status: ResumeAnalysisResult['status'] = 'CLEAN_INITIAL_STATE';
  if (malformedIds.length > 0 || duplicateKeys.size > 0) {
    status = 'MALFORMED_WARNING';
  } else if (validCompletedCount === 0) {
    status = 'CLEAN_INITIAL_STATE';
  } else if (validCompletedCount === allPlanned.length && remainingTargets.length === 0) {
    status = 'FULLY_COMPLETED';
  } else {
    status = 'PARTIAL_RESUME';
  }

  return {
    totalStudySize: allPlanned.length,
    validCompletedCount,
    remainingCount: remainingTargets.length,
    duplicateKeysCount: duplicateKeys.size,
    malformedCount: malformedIds.length,
    status,
    remainingTargets,
  };
}

async function runResumeTestSuite() {
  console.log('================================================================================');
  console.log('        SAFE RESUME & DUPLICATE PREVENTION: ISOLATED TEST SUITE                 ');
  console.log('================================================================================\n');

  const TARGET_AGENT_VERSION_ID = '2f254b86-9a95-4042-a3a0-19b9d2d3346a'; // V2 Agent Version

  // Build 315 planned targets across 7 canonical sessions x 15 questions x 3 models
  const mockQuestions = Array.from({ length: 15 }, (_, i) => `q-test1-${String(i + 1).padStart(2, '0')}`);
  const modelSlots: ('MODEL_A' | 'MODEL_B' | 'MODEL_C')[] = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  const allPlanned: { sessionId: string; questionId: string; modelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C' }[] = [];

  for (const st of CANONICAL_STUDENT_REGISTRY) {
    for (const qId of mockQuestions) {
      for (const slot of modelSlots) {
        allPlanned.push({ sessionId: st.sessionId, questionId: qId, modelSlot: slot });
      }
    }
  }

  const validCriterionScores = JSON.stringify([
    { criterionName: 'Form', score: 0.65 },
    { criterionName: 'Answer', score: 0.75 },
    { criterionName: 'Rule', score: 1.30 },
    { criterionName: 'Application', score: 1.35 },
    { criterionName: 'Conclusion', score: 0.45 },
  ]);

  let passedTests = 0;
  let totalTests = 0;

  // TEST 1: Zero completed evaluations
  totalTests++;
  console.log('--- TEST 1: Initial Clean State (0 Completed) ---');
  const res1 = analyzeResumeWorkload(allPlanned, [], TARGET_AGENT_VERSION_ID);
  const test1Passed =
    res1.status === 'CLEAN_INITIAL_STATE' &&
    res1.validCompletedCount === 0 &&
    res1.remainingCount === 315;
  console.log(`Result: Completed=${res1.validCompletedCount}, Remaining=${res1.remainingCount}, Status=${res1.status}`);
  console.log(`Verdict: ${test1Passed ? 'PASS' : 'FAIL'}\n`);
  if (test1Passed) passedTests++;

  // TEST 2: Partial completion (45 evaluations completed for Model A)
  totalTests++;
  console.log('--- TEST 2: Partial Completion Resume (45 Completed, 270 Remaining) ---');
  const partialMockEvals: MockEval[] = [];
  // Complete 15 questions for Student-01, Student-02, Student-03 on MODEL_A = 45 evals
  for (let i = 0; i < 3; i++) {
    const st = CANONICAL_STUDENT_REGISTRY[i];
    for (const qId of mockQuestions) {
      partialMockEvals.push({
        id: `mock-eval-${st.code}-${qId}-A`,
        sessionId: st.sessionId,
        questionId: qId,
        modelSlot: 'MODEL_A',
        agentVersionId: TARGET_AGENT_VERSION_ID,
        numericalScore: 4.50,
        criterionScores: validCriterionScores,
        researchVersion: 'V2',
      });
    }
  }

  const res2 = analyzeResumeWorkload(allPlanned, partialMockEvals, TARGET_AGENT_VERSION_ID);
  const test2Passed =
    res2.status === 'PARTIAL_RESUME' &&
    res2.validCompletedCount === 45 &&
    res2.remainingCount === 270 &&
    // Ensure all 45 completed items are NOT in remaining targets
    !res2.remainingTargets.some(
      (t) =>
        ['Student-01', 'Student-02', 'Student-03'].includes(CANONICAL_STUDENT_REGISTRY.find((c) => c.sessionId === t.sessionId)?.code || '') &&
        t.modelSlot === 'MODEL_A'
    );
  console.log(`Result: Completed=${res2.validCompletedCount}, Remaining=${res2.remainingCount}, Status=${res2.status}`);
  console.log(`Verdict: ${test2Passed ? 'PASS' : 'FAIL'}\n`);
  if (test2Passed) passedTests++;

  // TEST 3: All 315 evaluations completed
  totalTests++;
  console.log('--- TEST 3: Full Completion Detection (315 Completed, 0 Remaining) ---');
  const fullMockEvals: MockEval[] = allPlanned.map((p, idx) => ({
    id: `mock-eval-${idx + 1}`,
    sessionId: p.sessionId,
    questionId: p.questionId,
    modelSlot: p.modelSlot,
    agentVersionId: TARGET_AGENT_VERSION_ID,
    numericalScore: 4.25,
    criterionScores: validCriterionScores,
    researchVersion: 'V2',
  }));

  const res3 = analyzeResumeWorkload(allPlanned, fullMockEvals, TARGET_AGENT_VERSION_ID);
  const test3Passed =
    res3.status === 'FULLY_COMPLETED' &&
    res3.validCompletedCount === 315 &&
    res3.remainingCount === 0;
  console.log(`Result: Completed=${res3.validCompletedCount}, Remaining=${res3.remainingCount}, Status=${res3.status}`);
  console.log(`Verdict: ${test3Passed ? 'PASS' : 'FAIL'}\n`);
  if (test3Passed) passedTests++;

  // TEST 4: Duplicate record detection
  totalTests++;
  console.log('--- TEST 4: Duplicate Record Detection ---');
  const duplicateMockEvals: MockEval[] = [
    ...partialMockEvals,
    // Duplicate of the first record
    {
      ...partialMockEvals[0],
      id: 'mock-eval-duplicate-entry',
    },
  ];
  const res4 = analyzeResumeWorkload(allPlanned, duplicateMockEvals, TARGET_AGENT_VERSION_ID);
  const test4Passed =
    res4.status === 'MALFORMED_WARNING' &&
    res4.duplicateKeysCount === 1;
  console.log(`Result: DuplicateKeys=${res4.duplicateKeysCount}, Status=${res4.status}`);
  console.log(`Verdict: ${test4Passed ? 'PASS' : 'FAIL'}\n`);
  if (test4Passed) passedTests++;

  // TEST 5: Malformed record detection (score null or wrong agent version)
  totalTests++;
  console.log('--- TEST 5: Malformed Evaluation Handling ---');
  const malformedMockEvals: MockEval[] = [
    {
      id: 'mock-eval-corrupt-score',
      sessionId: CANONICAL_STUDENT_REGISTRY[0].sessionId,
      questionId: mockQuestions[0],
      modelSlot: 'MODEL_A',
      agentVersionId: TARGET_AGENT_VERSION_ID,
      numericalScore: null, // Null score
      criterionScores: validCriterionScores,
      researchVersion: 'V2',
    },
    {
      id: 'mock-eval-wrong-agent',
      sessionId: CANONICAL_STUDENT_REGISTRY[0].sessionId,
      questionId: mockQuestions[1],
      modelSlot: 'MODEL_A',
      agentVersionId: 'wrong-agent-v1-id', // Wrong agent version
      numericalScore: 4.00,
      criterionScores: validCriterionScores,
      researchVersion: 'V2',
    },
  ];
  const res5 = analyzeResumeWorkload(allPlanned, malformedMockEvals, TARGET_AGENT_VERSION_ID);
  const test5Passed =
    res5.status === 'MALFORMED_WARNING' &&
    res5.malformedCount === 2 &&
    res5.validCompletedCount === 0;
  console.log(`Result: MalformedCount=${res5.malformedCount}, ValidCompleted=${res5.validCompletedCount}, Status=${res5.status}`);
  console.log(`Verdict: ${test5Passed ? 'PASS' : 'FAIL'}\n`);
  if (test5Passed) passedTests++;

  console.log('================================================================================');
  console.log(`SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log(`OVERALL RESUME SAFETY: ${passedTests === totalTests ? 'VERIFIED' : 'FAILED'}`);
  console.log('================================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

runResumeTestSuite().catch((err) => {
  console.error('[TEST ERROR]', err);
  process.exit(1);
});
