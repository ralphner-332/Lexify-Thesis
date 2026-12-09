import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const s6 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-06')!;
  const q2 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } }))!;

  console.log('=== EXACT DOSSIER: STUDENT-06 TEST1-Q02 ===');
  console.log(`Student: ${s6.code} (${s6.name})`);
  console.log(`Session ID: ${s6.sessionId}`);
  console.log(`Question: ${q2.code} - ${q2.title}`);

  const draft = await prisma.studentAnswerDraft.findFirst({
    where: { sessionId: s6.sessionId, questionId: q2.id },
  });
  console.log(`\nStudent Verbatim Answer:\n"${draft?.answerText}"\n`);

  const expert = await prisma.expertEvaluation.findFirst({
    where: { sessionId: s6.sessionId, questionId: q2.id },
  });
  console.log(`Expert Score: ${expert?.numericalScore} / 5.00`);
  console.log(`Expert Criteria: ${expert?.criterionScores}`);
  console.log(`Expert Rationale: ${expert?.scoringBasis}\n`);

  const v3Llama = await prisma.evaluation.findFirst({
    where: {
      sessionId: s6.sessionId,
      questionId: q2.id,
      researchVersion: 'V3',
      modelSlot: 'MODEL_A',
    },
  });

  console.log('--- V3 Llama 3.2 Evaluation ---');
  console.log(`ID: ${v3Llama?.id}`);
  console.log(`CreatedAt: ${v3Llama?.createdAt}`);
  console.log(`Numerical Score: ${v3Llama?.numericalScore}`);
  console.log(`Form Score: ${v3Llama?.formScore}`);
  console.log(`Answer Score: ${v3Llama?.answerScore}`);
  console.log(`Rule Score: ${v3Llama?.ruleScore}`);
  console.log(`Application Score: ${v3Llama?.applicationScore}`);
  console.log(`Conclusion Score: ${v3Llama?.conclusionScore}`);
  console.log(`Criterion Scores JSON: ${v3Llama?.criterionScores}`);
  console.log(`Scoring Basis:\n${v3Llama?.scoringBasis}`);
  console.log(`Review Flags: ${v3Llama?.reviewFlags}`);
  console.log(`Strengths: ${v3Llama?.strengths}`);
  console.log(`Missing Elements: ${v3Llama?.missingElements}`);
  console.log(`Areas for Improvement: ${v3Llama?.areasForImprovement}`);

  const allV3 = await prisma.evaluation.findMany({
    where: {
      sessionId: s6.sessionId,
      questionId: q2.id,
      researchVersion: 'V3',
    },
    orderBy: { modelSlot: 'asc' },
  });

  console.log('\n--- All V3 Models for Student-06 Q02 ---');
  for (const ev of allV3) {
    console.log(`[${ev.modelSlot}] ${ev.exactModelId}: Total = ${ev.numericalScore}`);
    console.log(`  Criteria: ${ev.criterionScores}`);
  }

  // Check all V3 Llama scores across the entire cohort (105 evaluations) to find the absolute minimum
  const allV3Llama = await prisma.evaluation.findMany({
    where: {
      researchVersion: 'V3',
      modelSlot: 'MODEL_A',
      datasetType: 'OFFICIAL_STUDENT_EVALUATION',
    },
    orderBy: { numericalScore: 'asc' },
    select: {
      id: true,
      sessionId: true,
      questionId: true,
      numericalScore: true,
      formScore: true,
      questionSnapshot: true,
    },
  });

  console.log(`\nTotal V3 Llama official evaluations: ${allV3Llama.length}`);
  console.log('Lowest 5 V3 Llama scores:');
  for (let i = 0; i < Math.min(5, allV3Llama.length); i++) {
    const item = allV3Llama[i];
    const stCode = CANONICAL_STUDENT_REGISTRY.find(s => s.sessionId === item.sessionId)?.code || 'Unknown';
    const qSnapshot = typeof item.questionSnapshot === 'string' ? JSON.parse(item.questionSnapshot) : item.questionSnapshot;
    console.log(`  Rank ${i+1}: ${stCode} on ${qSnapshot?.code || item.questionId} => Score: ${item.numericalScore} (Form: ${item.formScore})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
