import { prisma } from '../src/lib/prisma';
import { EvaluationService } from '../src/services/evaluation.service';

async function main() {
  const sessionId = '355a4ff1-cf9f-4203-92bc-a26d5c102d3e';
  const session = await prisma.assessmentSession.findUnique({ where: { id: sessionId } });
  const snapshot = JSON.parse(session?.questionsSnapshot || '[]');
  const evals = await EvaluationService.getStudentSessionEvaluations(
    sessionId,
    session!.studentId,
    'STUDENT',
    { version: 'V3', modelSlot: 'MODEL_A' }
  );

  console.log('Snapshot Q6 ID:', snapshot[5]?.id, 'Code:', snapshot[5]?.code);
  console.log('Evaluation 6 questionId:', evals[5]?.questionId);

  // Check matching:
  for (let i = 0; i < snapshot.length; i++) {
    const qSnap = snapshot[i];
    const matchById = evals.find(e => e.questionId === qSnap.id);
    console.log(`Index ${i} (${qSnap.code}): matchById = ${Boolean(matchById)} | snapId=${qSnap.id} | evalQId=${evals[i]?.questionId}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
