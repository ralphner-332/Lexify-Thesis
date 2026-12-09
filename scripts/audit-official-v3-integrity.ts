import { prisma } from '../src/lib/prisma';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

interface CriterionScore {
  criterionName: string;
  score: number;
  maxPoints: number;
  reasoning?: string;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function main() {
  console.log('================================================================================');
  console.log('          LEXIFY OFFICIAL ITERATION 3 (V3) RESEARCH INTEGRITY AUDIT             ');
  console.log('================================================================================\n');

  // 1. Check baseline counts
  console.log('--- 1. HISTORICAL BASELINE & IMMUTABILITY AUDIT ---');
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expertCount = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const v2Count = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Count = await prisma.evaluation.count({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });

  console.log(`Active Official V1 Evaluations:   ${v1Active} (Target: 315) -> ${v1Active === 315 ? 'OK' : 'MISMATCH'}`);
  console.log(`Superseded Historical V1 Records: ${v1Superseded} (Target: 21) -> ${v1Superseded === 21 ? 'OK' : 'MISMATCH'}`);
  console.log(`Independent Expert Evaluations:   ${expertCount} (Target: 105) -> ${expertCount === 105 ? 'OK' : 'MISMATCH'}`);
  console.log(`Official V2 Evaluations:          ${v2Count} (Target: 315) -> ${v2Count === 315 ? 'OK' : 'MISMATCH'}`);
  console.log(`Official V3 Evaluations:          ${v3Count} (Target: 315) -> ${v3Count === 315 ? 'OK' : 'MISMATCH'}`);

  // Check V2 total score preservation
  const v2Evals = await prisma.evaluation.findMany({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    select: { numericalScore: true },
  });
  const v2Sum = v2Evals.reduce((acc, e) => acc + e.numericalScore, 0);
  console.log(`Official V2 Score Sum:            ${v2Sum.toFixed(2)} (Target: 1322.67) -> ${Math.abs(v2Sum - 1322.67) < 0.01 ? 'OK' : 'MISMATCH'}`);

  // Check 105 original student answers
  const canonicalSessions = await prisma.assessmentSession.findMany({
    where: {
      isDemo: false,
      status: 'SUBMITTED',
      id: { in: CANONICAL_STUDENT_REGISTRY.map((c) => c.sessionId) },
    },
    include: { drafts: true },
  });
  const totalStudentDrafts = canonicalSessions.reduce((acc, s) => acc + s.drafts.length, 0);
  console.log(`Official Student Answers:         ${totalStudentDrafts} (Target: 105) -> ${totalStudentDrafts === 105 ? 'OK' : 'MISMATCH'}`);

  // 2. Official V3 evaluations detailed audit
  console.log('\n--- 2. OFFICIAL V3 EVALUATIONS AUDIT ---');
  const allQuestions = await prisma.question.findMany({ where: { testSet: 'TEST_1' } });
  const questionMap = new Map(allQuestions.map((q) => [q.id, q]));

  const v3Evals = await prisma.evaluation.findMany({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    orderBy: [{ studentId: 'asc' }, { questionId: 'asc' }, { modelSlot: 'asc' }],
  });

  console.log(`Total V3 Records in Database: ${v3Evals.length}`);

  // Group by model
  const modelSlots = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  const modelNames: Record<string, string> = {
    MODEL_A: 'Meta Llama 3.2 3B (llama3.2:3b)',
    MODEL_B: 'Microsoft Phi-4-mini (phi4-mini:3.8b)',
    MODEL_C: 'Google Gemma 2 2B (gemma2:2b)',
  };

  const modelStats: Record<string, { scores: number[]; count: number; formScores: number[]; ansScores: number[]; ruleScores: number[]; appScores: number[]; concScores: number[] }> = {};
  for (const m of modelSlots) {
    modelStats[m] = { scores: [], count: 0, formScores: [], ansScores: [], ruleScores: [], appScores: [], concScores: [] };
  }

  // Duplicate check
  const seenCombos = new Set<string>();
  let duplicateCount = 0;
  let arithmeticMismatchCount = 0;

  for (const e of v3Evals) {
    const key = `${e.studentId}_${e.questionId}_${e.exactModelId}`;
    if (seenCombos.has(key)) {
      duplicateCount++;
      console.warn(`DUPLICATE FOUND: ${key}`);
    }
    seenCombos.add(key);

    // Check criteria sum vs numericalScore
    const criteria = safeParseJson<CriterionScore[]>(e.criterionScores, []);
    let critSum = 0;
    let form = 0, ans = 0, rule = 0, app = 0, conc = 0;

    for (const c of criteria) {
      critSum += c.score;
      const n = c.criterionName.toLowerCase();
      if (n.includes('form')) form = c.score;
      else if (n.includes('answer')) ans = c.score;
      else if (n.includes('rule')) rule = c.score;
      else if (n.includes('app')) app = c.score;
      else if (n.includes('conc')) conc = c.score;
    }

    const diff = Math.abs(critSum - e.numericalScore);
    if (diff > 0.015) {
      arithmeticMismatchCount++;
      console.warn(`ARITHMETIC MISMATCH in eval ${e.id}: critSum=${critSum.toFixed(2)} vs stored=${e.numericalScore.toFixed(2)} (diff=${diff.toFixed(3)})`);
    }

    if (modelStats[e.modelSlot]) {
      modelStats[e.modelSlot].scores.push(e.numericalScore);
      modelStats[e.modelSlot].count++;
      modelStats[e.modelSlot].formScores.push(form);
      modelStats[e.modelSlot].ansScores.push(ans);
      modelStats[e.modelSlot].ruleScores.push(rule);
      modelStats[e.modelSlot].appScores.push(app);
      modelStats[e.modelSlot].concScores.push(conc);
    }
  }

  console.log(`Unique (Student, Question, Model) Tuples: ${seenCombos.size} / 315`);
  console.log(`Duplicates Count:                         ${duplicateCount} (Target: 0)`);
  console.log(`Arithmetic Mismatch Count:                ${arithmeticMismatchCount} (Target: 0)`);

  // Model statistics calculation
  console.log('\n--- 3. MODEL DESCRIPTIVE STATISTICS (OFFICIAL V3) ---');
  let grandTotal = 0;

  for (const slot of modelSlots) {
    const data = modelStats[slot];
    const n = data.scores.length;
    const sum = data.scores.reduce((a, b) => a + b, 0);
    grandTotal += sum;
    const mean = n > 0 ? sum / n : 0;
    const variance = n > 0 ? data.scores.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / n : 0;
    const stdDev = Math.sqrt(variance);
    const min = n > 0 ? Math.min(...data.scores) : 0;
    const max = n > 0 ? Math.max(...data.scores) : 0;

    const meanForm = n > 0 ? data.formScores.reduce((a, b) => a + b, 0) / n : 0;
    const meanAns = n > 0 ? data.ansScores.reduce((a, b) => a + b, 0) / n : 0;
    const meanRule = n > 0 ? data.ruleScores.reduce((a, b) => a + b, 0) / n : 0;
    const meanApp = n > 0 ? data.appScores.reduce((a, b) => a + b, 0) / n : 0;
    const meanConc = n > 0 ? data.concScores.reduce((a, b) => a + b, 0) / n : 0;

    console.log(`\n${slot}: ${modelNames[slot]}`);
    console.log(`  Count:       ${n} / 105`);
    console.log(`  Sum:         ${sum.toFixed(2)} pts`);
    console.log(`  Mean Score:  ${mean.toFixed(3)} / 5.00`);
    console.log(`  Std Dev:     ${stdDev.toFixed(3)}`);
    console.log(`  Range:       [${min.toFixed(2)}, ${max.toFixed(2)}]`);
    console.log(`  Criterion Means:`);
    console.log(`    Form (15%):        ${meanForm.toFixed(3)} / 0.75`);
    console.log(`    Answer (15%):      ${meanAns.toFixed(3)} / 0.75`);
    console.log(`    Rule (30%):        ${meanRule.toFixed(3)} / 1.50`);
    console.log(`    Application (30%): ${meanApp.toFixed(3)} / 1.50`);
    console.log(`    Conclusion (10%):  ${meanConc.toFixed(3)} / 0.50`);
  }

  const grandMean = v3Evals.length > 0 ? grandTotal / v3Evals.length : 0;
  console.log(`\nGRAND TOTAL V3 EVALUATIONS: ${v3Evals.length} / 315`);
  console.log(`GRAND TOTAL SCORE SUM:      ${grandTotal.toFixed(2)} pts`);
  console.log(`GRAND MEAN SCORE:           ${grandMean.toFixed(3)} / 5.00`);

  // Participant level totals
  console.log('\n--- 4. PARTICIPANT TOTALS MATRIX (7 STUDENTS x 15 QUESTIONS) ---');
  for (const reg of CANONICAL_STUDENT_REGISTRY) {
    const studentEvals = v3Evals.filter((e) => e.studentId === reg.studentId);
    const scoreA = studentEvals.filter((e) => e.modelSlot === 'MODEL_A').reduce((a, b) => a + b.numericalScore, 0);
    const scoreB = studentEvals.filter((e) => e.modelSlot === 'MODEL_B').reduce((a, b) => a + b.numericalScore, 0);
    const scoreC = studentEvals.filter((e) => e.modelSlot === 'MODEL_C').reduce((a, b) => a + b.numericalScore, 0);
    console.log(`  ${reg.code} (${reg.name}): Llama=${scoreA.toFixed(2)}, Phi=${scoreB.toFixed(2)}, Gemma=${scoreC.toFixed(2)} | Mean Total=${((scoreA + scoreB + scoreC) / 3).toFixed(2)}/75.00`);
  }

  console.log('\n================================================================================');
  console.log('AUDIT COMPLETE: All checks executed.');
  console.log('================================================================================\n');

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
