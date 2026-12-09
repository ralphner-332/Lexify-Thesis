import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

const LLAMA_CONFIG = {
  slot: 'MODEL_A',
  name: 'Meta Llama 3.2 3B',
  family: 'Llama 3.2',
  modelId: 'llama3.2:3b',
  provider: 'ollama',
  temperature: 0.1,
  topP: 0.9,
  maxTokens: 2048,
};

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: RE-EVALUATING LLAMA 3.2 3B (MODEL_A) FOR OFFICIAL RETEST');
  console.log('========================================================================\n');

  // 1. Fetch Official Rubric
  const officialRubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });

  if (!officialRubric) {
    throw new Error('Official rubric "attorney-arac-v1-official" not found!');
  }
  console.log(`✅ Loaded Rubric: "${officialRubric.name}" (${officialRubric.id})`);

  // 2. Fetch Active Agent Version V1
  const agentVersion = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V1' },
  });

  if (!agentVersion) {
    throw new Error('AgentVersion V1 not found!');
  }
  console.log(`✅ Loaded AgentVersion: "${agentVersion.label}" (${agentVersion.id})\n`);

  // 3. Fetch Test 1 Questions
  const questionsInDb = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });
  console.log(`✅ Loaded ${questionsInDb.length} Test 1 Questions from Question Bank.\n`);

  // 4. Fetch the 7 Official Test 1 Students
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
    },
    orderBy: { submittedAt: 'asc' },
  });

  const officialSessions = sessions.filter((s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research'));
  console.log(`✅ Identified ${officialSessions.length} Official Student Assessment Sessions (105 answers).\n`);

  // 5. Purge old zeroed MODEL_A records under OFFICIAL_STUDENT_RETEST
  const deletedOld = await prisma.evaluation.deleteMany({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      modelSlot: 'MODEL_A',
    },
  });
  console.log(`🗑️  Deleted ${deletedOld.count} previous MODEL_A records under OFFICIAL_STUDENT_RETEST.\n`);

  let completedCount = 0;
  let failedCount = 0;
  const startTime = Date.now();

  for (let sIdx = 0; sIdx < officialSessions.length; sIdx++) {
    const session = officialSessions[sIdx];
    const student = session.student;

    console.log(`------------------------------------------------------------------------`);
    console.log(`STUDENT [${sIdx + 1}/${officialSessions.length}]: ${student.name} (${student.email})`);
    console.log(`------------------------------------------------------------------------`);

    // Sort drafts by question order
    const sortedDrafts = session.drafts.slice().sort((a, b) => {
      const qA = questionsInDb.find((q) => q.id === a.questionId);
      const qB = questionsInDb.find((q) => q.id === b.questionId);
      return (qA?.orderIndex ?? 0) - (qB?.orderIndex ?? 0);
    });

    let studentScore = 0;

    for (let qIdx = 0; qIdx < sortedDrafts.length; qIdx++) {
      const draft = sortedDrafts[qIdx];
      const question = questionsInDb.find((q) => q.id === draft.questionId);

      if (!question) continue;

      const questionSnapshot = {
        ...question,
        maxScore: 5.0,
        maxPoints: 5.0,
      };

      const progressLabel = `[S:${sIdx + 1}/${officialSessions.length} Q:${qIdx + 1}/15 M:MODEL_A]`;
      const evalStartTime = Date.now();

      try {
        const modelConfig: any = {
          provider: LLAMA_CONFIG.provider,
          modelId: LLAMA_CONFIG.modelId,
          temperature: LLAMA_CONFIG.temperature,
          topP: LLAMA_CONFIG.topP,
          maxTokens: LLAMA_CONFIG.maxTokens,
          modelSlot: LLAMA_CONFIG.slot,
          modelFamily: LLAMA_CONFIG.family,
          exactModelId: LLAMA_CONFIG.modelId,
        };

        const evalResult = await AiEvaluatorService.evaluateAnswer({
          questionSnapshot,
          modelConfigSnapshot: modelConfig,
          rubricSnapshot: officialRubric.criteria,
          systemInstructions: officialRubric.scoringInstructions || '',
          studentAnswer: draft.answerText,
          isDemo: false,
          accuracyLevel: 'STANDARD',
        });

        const elapsedSec = ((Date.now() - evalStartTime) / 1000).toFixed(1);
        const finalScore = Number(evalResult.finalScore ?? 0);
        studentScore += finalScore;

        const created = await prisma.evaluation.create({
          data: {
            sessionId: session.id,
            studentId: session.studentId,
            questionId: question.id,
            agentVersionId: agentVersion.id,
            rubricId: officialRubric.id,
            rubricVersion: '1.0',
            comparisonMode: 'COMMON',
            modelSlot: LLAMA_CONFIG.slot,
            modelFamily: LLAMA_CONFIG.family,
            exactModelId: LLAMA_CONFIG.modelId,
            questionSnapshot: JSON.stringify(questionSnapshot),
            modelConfigSnapshot: JSON.stringify(modelConfig),
            rubricSnapshot: JSON.stringify(officialRubric.criteria),
            studentAnswer: draft.answerText,
            numericalScore: evalResult.numericalScore,
            maxScore: 5.0,
            scoringBasis: evalResult.scoringBasis,
            criterionScores: JSON.stringify(evalResult.criterionScores),
            strengths: JSON.stringify(evalResult.strengths),
            missingElements: JSON.stringify(evalResult.missingElements),
            areasForImprovement: JSON.stringify(evalResult.areasForImprovement),
            lexicalAnalysis: JSON.stringify(evalResult.lexicalAnalysis || {}),
            semanticAnalysis: JSON.stringify(evalResult.semanticAnalysis || {}),
            confidenceScore: evalResult.confidenceScore || 1.0,
            reviewFlags: JSON.stringify(evalResult.reviewFlags || []),
            testNumber: 1,
            testSet: 'TEST_1',
            researchVersion: 'V1.0_RETEST',
            datasetType: 'OFFICIAL_STUDENT_RETEST',
            answerSource: 'STUDENT_SUBMISSION',
            isDemo: false,
          },
        });

        completedCount++;
        console.log(
          `${progressLabel} ✅ [${elapsedSec}s] ${question.code} => ${finalScore.toFixed(2)}/5.00 (${evalResult.weightedPercentage?.toFixed(2)}%)`
        );
      } catch (err: any) {
        failedCount++;
        console.error(`${progressLabel} ❌ Failed evaluating:`, err.message);
      }
    }

    console.log(`Student ${student.name} MODEL_A Total: ${studentScore.toFixed(2)}/75.00\n`);
  }

  const totalTimeMin = ((Date.now() - startTime) / 60000).toFixed(1);
  console.log('========================================================================');
  console.log('LLAMA 3.2 3B RE-EVALUATION SUMMARY');
  console.log('========================================================================');
  console.log(`Total Time: ${totalTimeMin} minutes`);
  console.log(`Evaluations Completed: ${completedCount} / 105`);
  console.log(`Evaluations Failed: ${failedCount}`);
  console.log('========================================================================\n');
}

main()
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

