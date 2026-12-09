import { EvaluationService } from '../src/services/evaluation.service';
import { prisma } from '../src/lib/prisma';

async function main() {
  const sessionId = '355a4ff1-cf9f-4203-92bc-a26d5c102d3e';
  const session = await prisma.assessmentSession.findUnique({ where: { id: sessionId } });
  if (!session) {
    console.error('Session not found!');
    process.exit(1);
  }

  console.log('Session studentId:', session.studentId);
  const questionsSnapshot = JSON.parse(session.questionsSnapshot || '[]');
  console.log('Snapshot question count:', questionsSnapshot.length);
  console.log('Snapshot Q6:', questionsSnapshot[5]);

  const resModelA = await EvaluationService.getStudentSessionEvaluations(
    sessionId,
    session.studentId,
    'STUDENT',
    { version: 'V3', modelSlot: 'MODEL_A' }
  );

  console.log('ResModelA count:', resModelA.length);
  console.log('ResModelA items:', resModelA.map((r, i) => ({
    idx: i + 1,
    id: r.id,
    questionId: r.questionId,
    finalScore: r.finalScore,
    numericalScore: r.numericalScore
  })));

  const resModelB = await EvaluationService.getStudentSessionEvaluations(
    sessionId,
    session.studentId,
    'STUDENT',
    { version: 'V3', modelSlot: 'MODEL_B' }
  );

  const resModelC = await EvaluationService.getStudentSessionEvaluations(
    sessionId,
    session.studentId,
    'STUDENT',
    { version: 'V3', modelSlot: 'MODEL_C' }
  );

  console.log('\n--- Question 6 (Index 5) ---');
  console.log('Model A (Llama 3.2):', resModelA[5]);
  console.log('Model B (Phi-4-mini):', resModelB[5]);
  console.log('Model C (Gemma 2):', resModelC[5]);

  // Assertions for Question 6:
  const q6A = resModelA[5];
  const q6B = resModelB[5];
  const q6C = resModelC[5];

  if (q6A?.finalScore !== 0.70) throw new Error(`Model A score mismatch: expected 0.70, got ${q6A?.finalScore}`);
  if (q6B?.finalScore !== 2.75) throw new Error(`Model B score mismatch: expected 2.75, got ${q6B?.finalScore}`);
  if (q6C?.finalScore !== 3.50) throw new Error(`Model C score mismatch: expected 3.50, got ${q6C?.finalScore}`);

  console.log('\n✅ ALL ASSERTIONS PASSED! Student endpoint returns exact V3 official scores (0.70, 2.75, 3.50)!');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
}).finally(() => prisma.$disconnect());
