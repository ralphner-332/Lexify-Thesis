import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const gemmaEvals = await prisma.evaluation.findMany({
    where: {
      sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
      modelSlot: 'MODEL_C'
    },
    orderBy: { createdAt: 'asc' }
  });

  console.log(`Found ${gemmaEvals.length} Gemma evaluations in old session`);
  let totalNorm = 0;

  for (const ev of gemmaEvals as any[]) {
    const snap = JSON.parse(ev.questionSnapshot);
    const crits = JSON.parse(ev.criterionScores || '[]');
    const scores = crits.map((c: any) => `${c.criterionName}: ${c.score}/${c.maxPoints}`).join(', ');
    const norm = Math.round((ev.numericalScore / 100) * 5);
    totalNorm += norm;
    console.log(`${snap.code} | Raw: ${ev.numericalScore}% -> Norm: ${norm}/5 | ${scores}`);
    console.log(`   ScoringBasis: ${ev.scoringBasis.substring(0, 100)}...`);
  }
  for (let i = 0; i < 2; i++) {
    const ev = (gemmaEvals as any[])[i];
    const snap = JSON.parse(ev.questionSnapshot);
    console.log(`\n=== [OLD SESSION] ${snap.code} ===`);
    console.log('studentAnswer:\n', ev.studentAnswer);
  }
}

main().finally(() => prisma.$disconnect());
