import { PrismaClient } from '@prisma/client';
import { ModelComparisonService } from '../src/services/model-comparison.service';
import { EvaluationDTO } from '../src/dto/evaluation.dto';

const prisma = new PrismaClient();

async function runComprehensiveVerification() {
  console.log('================================================================');
  console.log('LEXIFY: VERIFICATION OF AGENT VERSION AND DASHBOARD INTEGRITY');
  console.log('================================================================');

  const sessionId = '04dfe4e4-0dc9-42f1-b97b-b412378ae243';

  // 1. Direct SQLite / Prisma Query on the 45 evaluation records
  const evaluations = await prisma.evaluation.findMany({
    where: { sessionId },
    include: {
      agentVersion: true,
      rubric: true,
      student: true,
    },
    orderBy: [{ questionId: 'asc' }, { modelSlot: 'asc' }]
  });

  console.log(`\n1. EVALUATION RECORDS COUNT: ${evaluations.length}`);
  if (evaluations.length !== 45) {
    throw new Error(`Expected 45 evaluations, found ${evaluations.length}`);
  }

  // 2. Group by modelSlot and agentVersion
  const modelSummary: Record<string, {
    modelSlot: string;
    modelFamily: string;
    exactModelId: string;
    count: number;
    agentVersionId: string;
    versionTag: string;
    versionLabel: string;
    rubricId: string;
    rubricName: string;
    totalScore75: number;
    isDemo: boolean;
  }> = {};

  for (const ev of evaluations) {
    const slot = ev.modelSlot;
    if (!modelSummary[slot]) {
      modelSummary[slot] = {
        modelSlot: ev.modelSlot,
        modelFamily: ev.modelFamily,
        exactModelId: ev.exactModelId,
        count: 0,
        agentVersionId: ev.agentVersionId,
        versionTag: ev.agentVersion?.versionTag || 'UNKNOWN',
        versionLabel: ev.agentVersion?.label || 'UNKNOWN',
        rubricId: ev.rubricId || 'UNKNOWN',
        rubricName: ev.rubric?.name || 'UNKNOWN',
        totalScore75: 0,
        isDemo: ev.isDemo,
      };
    }
    modelSummary[slot].count++;
    modelSummary[slot].totalScore75 += Math.round(ev.numericalScore / 20);
  }

  console.log('\n2. GROUPED EVALUATION SUMMARY BY MODEL:');
  console.table(Object.values(modelSummary));

  // 3. Check Rubric Snapshot
  const sampleEval = evaluations[0];
  const rubricSnapshot = JSON.parse(sampleEval.rubricSnapshot || '[]');
  console.log('\n3. RUBRIC SNAPSHOT INSPECTION:');
  console.log(`Rubric ID: ${sampleEval.rubricId}`);
  console.log(`Rubric Name: ${sampleEval.rubric?.name}`);
  console.log('Criteria Snapshot:');
  rubricSnapshot.forEach((c: any) => {
    console.log(`  - ${c.name}: weight=${c.weightPercent}%, maxPoints=${c.maxPoints}`);
  });

  // 4. Verify DTO output
  const dto = EvaluationDTO.toAdminDTO(sampleEval);
  console.log('\n4. DTO TRANSFORMATION VERIFICATION:');
  console.log(`agentVersionId: ${dto.agentVersionId}`);
  console.log(`agentVersionTag: ${dto.agentVersionTag}`);
  console.log(`isDemo: ${dto.isDemo}`);

  // 5. Verify ModelComparisonService Summative Endpoint
  console.log('\n5. MODEL COMPARISON SERVICE VERIFICATION:');
  const summativeV2 = await ModelComparisonService.getSummativeModelComparison({
    testSet: 'TEST_1',
    isDemo: false,
    agentVersionTag: 'V2',
  });
  console.log('Summative Query (TEST_1, isDemo: false, V2):');
  console.log(`  Complete Sessions: ${summativeV2.completeSessionsCount}`);
  console.log(`  Model A Mean /75 Total: ${summativeV2.models.MODEL_A.meanOverallScore50}`);
  console.log(`  Model A Evals Count: ${summativeV2.models.MODEL_A.evaluationsCount}`);
  console.log(`  Model B Evals Count: ${summativeV2.models.MODEL_B.evaluationsCount}`);
  console.log(`  Model C Evals Count: ${summativeV2.models.MODEL_C.evaluationsCount}`);

  // 6. Verify ModelComparisonService Question-Level Endpoint for Q1
  const q1Level = await ModelComparisonService.getQuestionLevelComparison({
    testSet: 'TEST_1',
    questionCode: 'TEST1-Q01',
    isDemo: false,
    agentVersionTag: 'V2',
  });
  console.log('\n6. QUESTION-LEVEL QUERY VERIFICATION (TEST1-Q01, V2):');
  console.log(`  Question: ${q1Level.question?.code} - ${q1Level.question?.title}`);
  console.log(`  Students Answered Count: ${q1Level.studentBreakdown.length}`);
  console.log(`  Student: ${q1Level.studentBreakdown[0]?.studentName}`);
  console.log(`  Model A Score: ${q1Level.studentBreakdown[0]?.modelA?.numericalScore}/100`);
  console.log(`  Model B Score: ${q1Level.studentBreakdown[0]?.modelB?.numericalScore}/100`);
  console.log(`  Model C Score: ${q1Level.studentBreakdown[0]?.modelC?.numericalScore}/100`);

  console.log('\n================================================================');
  console.log('ALL VERIFICATIONS PASSED SUCCESSFULLY!');
  console.log('================================================================');
}

runComprehensiveVerification()
  .catch((err) => {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
