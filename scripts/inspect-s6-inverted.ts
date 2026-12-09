import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const s6 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-06')!;
  const q2 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } }))!;
  const q3 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q03' } }))!;

  for (const q of [q2, q3]) {
    console.log(`\n================================================================================`);
    console.log(`STUDENT-06 on ${q.code}: ${q.title}`);
    console.log(`================================================================================`);
    
    const draft = await prisma.studentAnswerDraft.findFirst({
      where: { sessionId: s6.sessionId, questionId: q.id }
    });
    console.log(`\n[STUDENT ANSWER]:\n${draft?.answerText}\n`);

    const expert = await prisma.expertEvaluation.findFirst({
      where: { sessionId: s6.sessionId, questionId: q.id }
    });
    console.log(`[EXPERT EVALUATION]: Total = ${expert?.numericalScore} / 5.00`);
    console.log(`Criterion Scores: ${expert?.criterionScores}`);
    console.log(`Scoring Basis: ${expert?.scoringBasis}\n`);

    const v2Evals = await prisma.evaluation.findMany({
      where: { sessionId: s6.sessionId, questionId: q.id, researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
      orderBy: { modelSlot: 'asc' }
    });
    console.log(`[V2 EVALUATIONS]:`);
    for (const ev of v2Evals) {
      console.log(`  Model ${ev.modelSlot} (${ev.modelFamily}): Score = ${ev.numericalScore}`);
      console.log(`    Criterion: ${ev.criterionScores}`);
      console.log(`    Basis: ${ev.scoringBasis}`);
    }

    const v3Evals = await prisma.evaluation.findMany({
      where: { sessionId: s6.sessionId, questionId: q.id, researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
      orderBy: { modelSlot: 'asc' }
    });
    console.log(`\n[V3 EVALUATIONS]:`);
    for (const ev of v3Evals) {
      console.log(`  Model ${ev.modelSlot} (${ev.modelFamily}): Score = ${ev.numericalScore}`);
      console.log(`    Criterion: ${ev.criterionScores}`);
      console.log(`    Basis: ${ev.scoringBasis}`);
      console.log(`    Review Flags: ${ev.reviewFlags}`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
