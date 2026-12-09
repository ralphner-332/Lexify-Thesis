import { PrismaClient } from '@prisma/client';
import { calculateStandardEvaluationScores } from '../src/utils/scoring';

const prisma = new PrismaClient();

async function main() {
  console.log('========================================================================');
  console.log('DIAGNOSING SUBMISSIONS SCORES & EVALUATION RECORDS');
  console.log('========================================================================\n');

  // Find all official student sessions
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
      evaluations: true,
    },
    orderBy: { submittedAt: 'asc' },
  });

  const officialSessions = sessions.filter(
    (s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research')
  );

  console.log(`Found ${officialSessions.length} Official Student Sessions:\n`);

  for (const s of officialSessions) {
    console.log(`------------------------------------------------------------------------`);
    console.log(`Student: ${s.student.name} (${s.student.email})`);
    console.log(`Session ID: ${s.id} | Submitted: ${s.submittedAt?.toISOString()}`);
    console.log(`Drafts count: ${s.drafts.length}`);
    console.log(`Evaluations count: ${s.evaluations.length}`);

    // Break down evaluations by datasetType and modelSlot
    const breakdown: Record<string, Record<string, { count: number; sum: number }>> = {};

    for (const e of s.evaluations) {
      const dt = e.datasetType || 'NULL';
      const slot = e.modelSlot || 'NULL';
      if (!breakdown[dt]) breakdown[dt] = {};
      if (!breakdown[dt][slot]) breakdown[dt][slot] = { count: 0, sum: 0 };

      const scores = calculateStandardEvaluationScores(e);
      const scoreVal = scores.isDecimal
        ? Number(scores.finalScore ?? 0)
        : Number(scores.roundedScore ?? (scores.weightedPercentage / 20));

      breakdown[dt][slot].count++;
      breakdown[dt][slot].sum = Number((breakdown[dt][slot].sum + scoreVal).toFixed(2));
    }

    console.log('Evaluations breakdown:');
    for (const dt of Object.keys(breakdown)) {
      console.log(`  Dataset: ${dt}`);
      for (const slot of Object.keys(breakdown[dt])) {
        const info = breakdown[dt][slot];
        console.log(`    ${slot}: ${info.count} evals, Sum: ${info.sum.toFixed(2)}`);
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
