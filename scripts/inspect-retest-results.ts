import { PrismaClient } from '@prisma/client';
import { calculateStandardEvaluationScores } from '../src/utils/scoring';

const prisma = new PrismaClient();

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: OFFICIAL TEST 1 RETEST RESULTS AUDIT & BREAKDOWN');
  console.log('========================================================================\n');

  // 1. Total counts by datasetType
  const counts = await prisma.evaluation.groupBy({
    by: ['datasetType'],
    _count: { id: true },
  });
  console.log('Evaluations by datasetType in dev.db:');
  counts.forEach((c) => {
    console.log(`- ${c.datasetType || 'NULL'}: ${c._count.id} records`);
  });
  console.log('');

  // 2. Fetch all retest evaluations
  const retests = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' },
    include: { student: true },
    orderBy: [{ studentId: 'asc' }, { questionId: 'asc' }, { modelSlot: 'asc' }],
  });

  console.log(`Total OFFICIAL_STUDENT_RETEST records: ${retests.length} (expected 315)\n`);

  // Group by student and model slot
  const studentMap: Record<string, { name: string; email: string; scores: Record<string, number>; counts: Record<string, number> }> = {};

  for (const e of retests) {
    const sId = e.studentId;
    if (!studentMap[sId]) {
      studentMap[sId] = {
        name: e.student.name,
        email: e.student.email,
        scores: { MODEL_A: 0, MODEL_B: 0, MODEL_C: 0 },
        counts: { MODEL_A: 0, MODEL_B: 0, MODEL_C: 0 },
      };
    }
    const slot = e.modelSlot;
    studentMap[sId].scores[slot] = Number((studentMap[sId].scores[slot] + e.numericalScore).toFixed(2));
    studentMap[sId].counts[slot]++;
  }

  console.log('------------------------------------------------------------------------');
  console.log('OFFICIAL RETEST STUDENT TOTALS (/75.00):');
  console.log('------------------------------------------------------------------------');
  console.log('Student Name | Llama 3.2 (MODEL_A) | Phi-4-mini (MODEL_B) | Gemma 2 (MODEL_C)');
  console.log('------------------------------------------------------------------------');
  for (const sId of Object.keys(studentMap)) {
    const s = studentMap[sId];
    console.log(
      `${s.name.padEnd(20)} | ${s.scores['MODEL_A'].toFixed(2).padStart(8)}/75.00 (${s.counts['MODEL_A']}/15) | ${s.scores['MODEL_B'].toFixed(2).padStart(8)}/75.00 (${s.counts['MODEL_B']}/15) | ${s.scores['MODEL_C'].toFixed(2).padStart(8)}/75.00 (${s.counts['MODEL_C']}/15)`
    );
  }
  console.log('------------------------------------------------------------------------\n');

  // Sample inspection of Model A evaluations
  console.log('Inspecting Sample Llama 3.2 (MODEL_A) evaluation:');
  const sampleA = retests.find((e) => e.modelSlot === 'MODEL_A');
  if (sampleA) {
    console.log(`Question ID: ${sampleA.questionId}`);
    console.log(`Score: ${sampleA.numericalScore}/5.00`);
    console.log(`Review Flags: ${sampleA.reviewFlags}`);
    console.log(`Scoring Basis: ${sampleA.scoringBasis?.slice(0, 200)}...`);
    console.log(`Criterion Scores: ${sampleA.criterionScores}`);
  }

  // Sample inspection of Model B evaluations
  console.log('\nInspecting Sample Phi-4-mini (MODEL_B) evaluation:');
  const sampleB = retests.find((e) => e.modelSlot === 'MODEL_B');
  if (sampleB) {
    console.log(`Question ID: ${sampleB.questionId}`);
    console.log(`Score: ${sampleB.numericalScore}/5.00`);
    console.log(`Review Flags: ${sampleB.reviewFlags}`);
    console.log(`Scoring Basis: ${sampleB.scoringBasis?.slice(0, 200)}...`);
    console.log(`Criterion Scores: ${sampleB.criterionScores}`);
  }

  // Sample inspection of Model C evaluations
  console.log('\nInspecting Sample Gemma 2 (MODEL_C) evaluation:');
  const sampleC = retests.find((e) => e.modelSlot === 'MODEL_C');
  if (sampleC) {
    console.log(`Question ID: ${sampleC.questionId}`);
    console.log(`Score: ${sampleC.numericalScore}/5.00`);
    console.log(`Review Flags: ${sampleC.reviewFlags}`);
    console.log(`Scoring Basis: ${sampleC.scoringBasis?.slice(0, 200)}...`);
    console.log(`Criterion Scores: ${sampleC.criterionScores}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

