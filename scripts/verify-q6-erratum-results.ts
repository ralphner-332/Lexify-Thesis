import { PrismaClient } from '@prisma/client';
import { isDecimalScoringRubric } from '../src/utils/scoring';

const prisma = new PrismaClient();

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: VERIFICATION OF Q6 ERRATUM RE-EVALUATION RESULTS');
  console.log('========================================================================\n');

  // 1. Total counts
  const totalRetests = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' },
  });
  console.log(`Total OFFICIAL_STUDENT_RETEST evaluations: ${totalRetests} (expected 336: 315 original + 21 erratum)`);

  const q6 = await prisma.question.findUnique({ where: { code: 'TEST1-Q06' } });
  if (!q6) throw new Error('Q6 not found');

  const q6Evals = await prisma.evaluation.findMany({
    where: { questionId: q6.id, datasetType: 'OFFICIAL_STUDENT_RETEST' },
    include: { student: true },
    orderBy: { createdAt: 'desc' },
  });
  console.log(`Total Q6 OFFICIAL_STUDENT_RETEST evaluations: ${q6Evals.length} (expected 42: 21 old + 21 new)`);

  // 2. Fetch the 7 official sessions
  const sessions = await prisma.assessmentSession.findMany({
    where: {
      status: 'SUBMITTED',
      testSet: 'TEST_1',
      student: { role: 'STUDENT' },
      drafts: { some: {} },
    },
    include: {
      student: true,
      drafts: true,
    },
    orderBy: { submittedAt: 'asc' },
  });

  const officialSessions = sessions.filter(
    (s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research')
  );

  console.log(`\nVerified ${officialSessions.length} Official Student Sessions.`);

  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  console.log('\n---------------------------------------------------------------------------------------------------------');
  console.log('STUDENT TOTAL SCORES ACROSS 15 QUESTIONS (OUT OF 75.00)');
  console.log('---------------------------------------------------------------------------------------------------------');
  console.log(
    'Student Name'.padEnd(20) +
      ' | ' +
      'Model A (Old -> New)'.padEnd(24) +
      ' | ' +
      'Model B (Old -> New)'.padEnd(24) +
      ' | ' +
      'Model C (Old -> New)'
  );
  console.log('---------------------------------------------------------------------------------------------------------');

  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];

  for (const session of officialSessions) {
    const allSessionEvals = await prisma.evaluation.findMany({
      where: {
        sessionId: session.id,
        datasetType: 'OFFICIAL_STUDENT_RETEST',
      },
      orderBy: { createdAt: 'desc' },
    });

    const studentSummary: Record<string, { oldTotal: number; newTotal: number; oldQ6: number; newQ6: number }> = {};

    for (const mSlot of models) {
      // Find old Q6 and new Q6
      const q6SlotEvals = allSessionEvals.filter((e) => e.questionId === q6.id && e.modelSlot === mSlot);
      const newQ6Eval = q6SlotEvals[0]; // newest
      const oldQ6Eval = q6SlotEvals[q6SlotEvals.length - 1]; // oldest

      const newQ6Score = newQ6Eval ? newQ6Eval.numericalScore : 0;
      const oldQ6Score = oldQ6Eval ? oldQ6Eval.numericalScore : 0;

      // Compute total for all 15 questions using:
      // (a) old Q6
      // (b) new Q6
      let oldSum = 0;
      let newSum = 0;
      let count = 0;

      for (const q of questions) {
        const qSlotEvals = allSessionEvals.filter((e) => e.questionId === q.id && e.modelSlot === mSlot);
        if (q.id === q6.id) {
          oldSum += oldQ6Score;
          newSum += newQ6Score;
          count++;
        } else {
          // Unaffected questions
          const latestEval = qSlotEvals[0];
          if (latestEval) {
            oldSum += latestEval.numericalScore;
            newSum += latestEval.numericalScore;
            count++;
          }
        }
      }

      studentSummary[mSlot] = {
        oldTotal: Number(oldSum.toFixed(2)),
        newTotal: Number(newSum.toFixed(2)),
        oldQ6: oldQ6Score,
        newQ6: newQ6Score,
      };
    }

    const aStr = `${studentSummary['MODEL_A'].oldTotal.toFixed(2)} -> ${studentSummary['MODEL_A'].newTotal.toFixed(2)}`;
    const bStr = `${studentSummary['MODEL_B'].oldTotal.toFixed(2)} -> ${studentSummary['MODEL_B'].newTotal.toFixed(2)}`;
    const cStr = `${studentSummary['MODEL_C'].oldTotal.toFixed(2)} -> ${studentSummary['MODEL_C'].newTotal.toFixed(2)}`;

    console.log(
      session.student.name.padEnd(20) +
        ' | ' +
        aStr.padEnd(24) +
        ' | ' +
        bStr.padEnd(24) +
        ' | ' +
        cStr
    );
  }
  console.log('---------------------------------------------------------------------------------------------------------\n');

  // Verify regradedFrom linkage
  const newEvalsWithParent = await prisma.evaluation.count({
    where: {
      questionId: q6.id,
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      regradedFromEvaluationId: { not: null },
    },
  });
  console.log(`✅ New Erratum Evaluations with explicit lineage link (regradedFromEvaluationId): ${newEvalsWithParent} / 21`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
