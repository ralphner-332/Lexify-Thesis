import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

interface ModelConfigDef {
  slot: string;
  name: string;
  family: string;
  modelId: string;
  provider: string;
  temperature: number;
  topP: number;
  maxTokens: number;
}

const MODELS: ModelConfigDef[] = [
  {
    slot: 'MODEL_A',
    name: 'Meta Llama 3.2 3B',
    family: 'Llama 3.2',
    modelId: 'llama3.2:3b',
    provider: 'ollama',
    temperature: 0.1,
    topP: 0.9,
    maxTokens: 2048,
  },
  {
    slot: 'MODEL_B',
    name: 'Microsoft Phi-4-mini 3.8B',
    family: 'Phi-4-mini',
    modelId: 'phi4-mini:3.8b',
    provider: 'ollama',
    temperature: 0.1,
    topP: 0.9,
    maxTokens: 2048,
  },
  {
    slot: 'MODEL_C',
    name: 'Google Gemma 2 2B',
    family: 'Gemma 2',
    modelId: 'gemma2:2b',
    provider: 'ollama',
    temperature: 0.1,
    topP: 0.9,
    maxTokens: 2048,
  },
];

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: OFFICIAL V1.0 ATTORNEY ARAC SCORING BATCH RE-EVALUATION');
  console.log('========================================================================\n');

  // 1. Fetch Official Rubric
  const officialRubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });

  if (!officialRubric) {
    throw new Error('Official rubric "attorney-arac-v1-official" not found! Run seed script first.');
  }
  console.log(`✅ Loaded Rubric: "${officialRubric.name}" (${officialRubric.id})`);
  console.log(`   Criteria: ${officialRubric.criteria.map((c) => `${c.name} (${c.maxPoints} pts / ${c.weightPercent}%)`).join(', ')}`);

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
  console.log(`✅ Loaded ${questionsInDb.length} Test 1 Questions from Question Bank:`);
  questionsInDb.forEach((q, i) => {
    console.log(`   ${i + 1}. ${q.code} (max: 5.00 pts) - ${q.title}`);
  });
  console.log('');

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

  // Filter to the 7 genuine official student participants
  const officialSessions = sessions.filter((s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research'));

  console.log(`✅ Identified ${officialSessions.length} Official Student Assessment Sessions:`);
  officialSessions.forEach((s, idx) => {
    console.log(`   ${idx + 1}. ${s.student.name} (${s.student.email}) - 15 answers, Submitted: ${s.submittedAt?.toISOString()}`);
  });
  console.log('\nTotal student answers to evaluate: ' + officialSessions.length * 15 + ' answers.');
  console.log('Total evaluations across 3 models: ' + officialSessions.length * 15 * 3 + ' evaluations.\n');

  let completedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  const overallStartTime = Date.now();

  for (let sIdx = 0; sIdx < officialSessions.length; sIdx++) {
    const session = officialSessions[sIdx];
    const student = session.student;

    console.log(`\n========================================================================`);
    console.log(`STUDENT [${sIdx + 1}/${officialSessions.length}]: ${student.name} (${student.email})`);
    console.log(`Session ID: ${session.id}`);
    console.log(`========================================================================`);

    // Sort drafts by question order
    const sortedDrafts = session.drafts.slice().sort((a, b) => {
      const qA = questionsInDb.find((q) => q.id === a.questionId);
      const qB = questionsInDb.find((q) => q.id === b.questionId);
      return (qA?.orderIndex ?? 0) - (qB?.orderIndex ?? 0);
    });

    for (let qIdx = 0; qIdx < sortedDrafts.length; qIdx++) {
      const draft = sortedDrafts[qIdx];
      const question = questionsInDb.find((q) => q.id === draft.questionId);

      if (!question) {
        console.warn(`⚠️ Warning: Question not found for draft ${draft.id} (questionId: ${draft.questionId})`);
        continue;
      }

      console.log(`\n--- Question [${qIdx + 1}/15]: ${question.code} - "${question.title}" ---`);
      console.log(`Answer Length: ${draft.answerText.length} characters`);

      // Prepare question object with guaranteed 5.00 maxScore
      const questionSnapshot = {
        ...question,
        maxScore: 5.00,
        maxPoints: 5.00,
      };

      for (let mIdx = 0; mIdx < MODELS.length; mIdx++) {
        const modelDef = MODELS[mIdx];
        const progressLabel = `[S:${sIdx + 1}/${officialSessions.length} Q:${qIdx + 1}/15 M:${modelDef.slot}]`;

        // Checkpoint check: Has this exact answer been evaluated with OFFICIAL_STUDENT_RETEST?
        const existingRetest = await prisma.evaluation.findFirst({
          where: {
            sessionId: session.id,
            questionId: question.id,
            modelSlot: modelDef.slot,
            datasetType: 'OFFICIAL_STUDENT_RETEST',
          },
        });

        if (existingRetest) {
          console.log(`${progressLabel} [CHECKPOINT SKIP] Already evaluated: ${modelDef.name} => Score: ${existingRetest.numericalScore.toFixed(2)}/5.00`);
          skippedCount++;
          continue;
        }

        console.log(`${progressLabel} Evaluating with ${modelDef.name} (${modelDef.modelId})...`);
        const evalStartTime = Date.now();

        try {
          const modelConfig: any = {
            provider: modelDef.provider,
            modelId: modelDef.modelId,
            temperature: modelDef.temperature,
            topP: modelDef.topP,
            maxTokens: modelDef.maxTokens,
            modelSlot: modelDef.slot,
            modelFamily: modelDef.family,
            exactModelId: modelDef.modelId,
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

          // Save new evaluation with OFFICIAL_STUDENT_RETEST tag
          const created = await prisma.evaluation.create({
            data: {
              sessionId: session.id,
              studentId: session.studentId,
              questionId: question.id,
              agentVersionId: agentVersion.id,
              rubricId: officialRubric.id,
              rubricVersion: '1.0',
              comparisonMode: 'COMMON',
              modelSlot: modelDef.slot,
              modelFamily: modelDef.family,
              exactModelId: modelDef.modelId,
              questionSnapshot: JSON.stringify(questionSnapshot),
              modelConfigSnapshot: JSON.stringify(modelConfig),
              rubricSnapshot: JSON.stringify(officialRubric.criteria),
              studentAnswer: draft.answerText,
              numericalScore: evalResult.numericalScore,
              maxScore: 5.00,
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
            `${progressLabel} ✅ [${elapsedSec}s] Saved Eval ${created.id.slice(0, 8)} | Score: ${evalResult.finalScore?.toFixed(2)}/5.00 (${evalResult.weightedPercentage?.toFixed(2)}%)`
          );
        } catch (err: any) {
          failedCount++;
          console.error(`${progressLabel} ❌ Failed evaluating ${modelDef.name}:`, err.message);
        }
      }
    }
  }

  const totalTimeMin = ((Date.now() - overallStartTime) / 60000).toFixed(1);
  console.log('\n========================================================================');
  console.log('BATCH RE-EVALUATION SUMMARY');
  console.log('========================================================================');
  console.log(`Total Time: ${totalTimeMin} minutes`);
  console.log(`New Evaluations Saved: ${completedCount}`);
  console.log(`Evaluations Skipped (Already Completed): ${skippedCount}`);
  console.log(`Evaluations Failed: ${failedCount}`);
  console.log(`Total Target: ${officialSessions.length * 15 * 3} evaluations (315 expected)`);
  console.log('========================================================================\n');
}

main()
  .catch((err) => {
    console.error('Fatal batch evaluation error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

