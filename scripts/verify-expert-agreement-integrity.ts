import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  console.log('=== VERIFYING STATISTICAL & AGREEMENT INTEGRITY FOR EXPERT EVALUATIONS ===');

  // 1. Database level check
  const expertEvals = await prisma.expertEvaluation.findMany({
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Total expert records: ${expertEvals.length}`);
  const totalScore = expertEvals.reduce((sum, e) => sum + e.numericalScore, 0);
  console.log(`Exact Total Score: ${totalScore.toFixed(4)}`);
  console.log(`Exact Mean Score: ${(totalScore / expertEvals.length).toFixed(4)}`);

  // 2. Cross-check against CANONICAL_STUDENT_REGISTRY totals
  let registrySum = 0;
  for (const st of CANONICAL_STUDENT_REGISTRY) {
    const studentEvals = expertEvals.filter(e => e.sessionId === st.sessionId);
    const studentSum = studentEvals.reduce((sum, e) => sum + e.numericalScore, 0);
    console.log(`  ${st.code} (${st.name}): count=${studentEvals.length}, dbSum=${studentSum.toFixed(2)}, registryExpected=${st.expertScoreTotal.toFixed(2)}`);
    if (Math.abs(studentSum - st.expertScoreTotal) > 0.001) {
      console.error(`MISMATCH for ${st.code}!`);
    }
    registrySum += st.expertScoreTotal;
  }
  console.log(`Registry Expected Total Sum: ${registrySum.toFixed(2)}`);

  // 3. Check V2 and V3 model comparison against expert
  for (const v of ['V2', 'V3']) {
    const evals = await prisma.evaluation.findMany({
      where: { researchVersion: v, datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    });
    console.log(`\nVersion ${v}: count=${evals.length}`);
    for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
      const slotEvals = evals.filter(e => e.modelSlot === slot);
      const slotSum = slotEvals.reduce((sum, e) => sum + e.numericalScore, 0);
      const slotMean = slotSum / slotEvals.length;
      console.log(`  ${slot}: count=${slotEvals.length}, sum=${slotSum.toFixed(2)}, mean=${slotMean.toFixed(4)}`);
    }
  }

  // 4. Update verify-post-v3-preservation.ts to include the expert score sum check
  console.log('\nChecking if verify-post-v3-preservation.ts needs to explicitly assert 460.93...');
}

main().catch(console.error).finally(() => prisma.$disconnect());
