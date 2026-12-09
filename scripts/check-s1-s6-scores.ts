import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const s1 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-01')!;
  const s6 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-06')!;

  const q6 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } }))!;
  const q2 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } }))!;

  console.log('=== STUDENT-01 TEST1-Q06 ===');
  const exp1 = await prisma.expertEvaluation.findFirst({
    where: { sessionId: s1.sessionId, questionId: q6.id }
  });
  console.log(`Expert: ${exp1?.numericalScore} / 5.00, criteria: ${exp1?.criterionScores}`);
  for (const v of ['V1', 'V2', 'V3']) {
    const evs = await prisma.evaluation.findMany({
      where: { sessionId: s1.sessionId, questionId: q6.id, researchVersion: v, isDemo: false },
      orderBy: { modelSlot: 'asc' }
    });
    console.log(`Version ${v} (n=${evs.length}):`);
    for (const e of evs) {
      console.log(`  ${e.modelSlot} (${e.exactModelId}): Score=${e.numericalScore}, Criteria=${e.criterionScores}`);
    }
  }

  console.log('\n=== STUDENT-06 TEST1-Q02 ===');
  const exp6 = await prisma.expertEvaluation.findFirst({
    where: { sessionId: s6.sessionId, questionId: q2.id }
  });
  console.log(`Expert: ${exp6?.numericalScore} / 5.00, criteria: ${exp6?.criterionScores}`);
  for (const v of ['V1', 'V2', 'V3']) {
    const evs = await prisma.evaluation.findMany({
      where: { sessionId: s6.sessionId, questionId: q2.id, researchVersion: v, isDemo: false },
      orderBy: { modelSlot: 'asc' }
    });
    console.log(`Version ${v} (n=${evs.length}):`);
    for (const e of evs) {
      console.log(`  ${e.modelSlot} (${e.exactModelId}): Score=${e.numericalScore}, Criteria=${e.criterionScores}`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
