import { EvaluationService } from '../src/services/evaluation.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const res = await EvaluationService.getAdminEvaluations({
    dataset: 'RESEARCH',
    testSet: 'TEST_1',
    limit: 2000,
  });

  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  // Simulate ModelComparisonDashboard logic
  const sessionMap = new Map<string, any>();

  res.evaluations.forEach((e: any) => {
    if (!sessionMap.has(e.sessionId)) {
      sessionMap.set(e.sessionId, {
        sessionId: e.sessionId,
        studentName: e.studentName || 'Student',
        questionMap: new Map<string, any>(),
      });
    }

    const st = sessionMap.get(e.sessionId)!;
    const qCode = e.questionSnapshot?.code || 'Q';
    if (!st.questionMap.has(qCode)) {
      st.questionMap.set(qCode, {
        questionCode: qCode,
        modelA: undefined,
        modelB: undefined,
        modelC: undefined,
      });
    }

    const qRow = st.questionMap.get(qCode)!;
    const shouldAssign = (currentEval: any, newEval: any) => {
      if (!currentEval) return true;
      const newIsRetest = newEval.datasetType === 'OFFICIAL_STUDENT_RETEST';
      const currentIsRetest = currentEval.datasetType === 'OFFICIAL_STUDENT_RETEST';
      if (newIsRetest && !currentIsRetest) return true;
      if (newIsRetest && currentIsRetest) {
        return new Date(newEval.createdAt).getTime() > new Date(currentEval.createdAt).getTime();
      }
      return false;
    };

    if (e.modelSlot === 'MODEL_A' || (!e.modelSlot && !qRow.modelA)) {
      if (shouldAssign(qRow.modelA, e)) qRow.modelA = e;
    } else if (e.modelSlot === 'MODEL_B') {
      if (shouldAssign(qRow.modelB, e)) qRow.modelB = e;
    } else if (e.modelSlot === 'MODEL_C') {
      if (shouldAssign(qRow.modelC, e)) qRow.modelC = e;
    }
  });

  console.log('\n--- Model Comparison Dashboard Simulation (All 3 Models) ---');
  sessionMap.forEach((st) => {
    const qList = Array.from(st.questionMap.values());
    let sumA = 0;
    let sumB = 0;
    let sumC = 0;

    for (const q of qList as any[]) {
      if (q.modelA) sumA += q.modelA.numericalScore ?? 0;
      if (q.modelB) sumB += q.modelB.numericalScore ?? 0;
      if (q.modelC) sumC += q.modelC.numericalScore ?? 0;
    }

    console.log(
      `${st.studentName.padEnd(20)} | Qs: ${qList.length} | Model A: ${sumA.toFixed(2)}/75 | Model B: ${sumB.toFixed(2)}/75 | Model C: ${sumC.toFixed(2)}/75`
    );
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
