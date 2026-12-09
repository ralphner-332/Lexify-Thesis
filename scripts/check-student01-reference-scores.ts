import { prisma } from '../src/lib/prisma';

async function checkStudent01Scores() {
  console.log('=== RETRIEVING ACTUAL STUDENT-01 TEST1-Q06 SCORES FROM DATABASE ===\n');

  const student = await prisma.user.findFirst({
    where: { email: 'annie.castro@urios.edu.ph' },
  });

  if (!student) throw new Error('Student not found');

  const session = await prisma.assessmentSession.findFirst({
    where: {
      studentId: student.id,
      status: 'SUBMITTED',
      testSet: 'TEST_1',
    },
  });

  if (!session) throw new Error('Session not found');

  console.log(`Student ID: ${student.id}, Session ID: ${session.id}\n`);

  const evals = await prisma.evaluation.findMany({
    where: {
      sessionId: session.id,
      isDemo: false,
      regrades: { none: {} },
    },
    orderBy: { createdAt: 'desc' },
  });

  const versions = ['V1', 'V2', 'V3'];
  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];

  for (const v of versions) {
    console.log(`--- RESEARCH ITERATION ${v} ---`);
    for (const m of models) {
      const match = evals.find((e) => {
        const rv = (e.researchVersion || '').toUpperCase();
        const vMatch = v === 'V1'
          ? (rv === 'V1' || rv === 'V1.0' || rv === 'V1.0_RETEST') && ((e.datasetType || '') === 'OFFICIAL_STUDENT_RETEST' || (e.datasetType || '') === 'OFFICIAL_STUDENT_EVALUATION')
          : rv === v;
        const qMatch = e.questionId === 'test1-q06' || (e.questionSnapshot && e.questionSnapshot.includes('TEST1-Q06'));
        const mMatch = e.modelSlot === m;
        return vMatch && qMatch && mMatch && !e.isSuperseded;
      });

      if (match) {
        console.log(`[${v}] ${m} (${match.exactModelId}): FinalScore=${match.finalScore}, Rounded=${match.roundedScore}, Numerical=${match.numericalScore}, VersionTag=${match.researchVersion}, Dataset=${match.datasetType}`);
      } else {
        console.log(`[${v}] ${m}: NOT FOUND`);
      }
    }
    console.log('');
  }

  // Also calculate total session scores for each iteration under MODEL_A, MODEL_B, MODEL_C
  for (const v of versions) {
    console.log(`--- TOTAL SESSION SCORES (SUM OF 15 QUESTIONS) FOR ITERATION ${v} ---`);
    for (const m of models) {
      const vEvals = evals.filter((e) => {
        const rv = (e.researchVersion || '').toUpperCase();
        const vMatch = v === 'V1'
          ? (rv === 'V1' || rv === 'V1.0' || rv === 'V1.0_RETEST') && ((e.datasetType || '') === 'OFFICIAL_STUDENT_RETEST' || (e.datasetType || '') === 'OFFICIAL_STUDENT_EVALUATION')
          : rv === v;
        const mMatch = e.modelSlot === m;
        return vMatch && mMatch && !e.isSuperseded;
      });
      const totalFinal = vEvals.reduce((sum, e) => sum + (e.finalScore ?? 0), 0);
      console.log(`Iteration ${v} - ${m}: ${vEvals.length} evals, Total Final Score = ${totalFinal.toFixed(2)} / 75.00`);
    }
    console.log('');
  }
}

checkStudent01Scores()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
