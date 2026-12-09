import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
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

async function unloadOllamaModel(modelId: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      const postData = JSON.stringify({ model: modelId, keep_alive: 0 });
      const req = http.request(
        {
          hostname: 'localhost',
          port: 11434,
          path: '/api/generate',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData),
          },
          timeout: 5000,
        },
        (res) => {
          res.on('data', () => {});
          res.on('end', () => resolve());
        }
      );
      req.on('error', () => resolve());
      req.write(postData);
      req.end();
    } catch {
      resolve();
    }
  });
}

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: OFFICIAL V1.0 ATTORNEY ARAC SCORING - QUESTION 6 ERRATUM RE-EVAL');
  console.log('========================================================================\n');

  // Step 0: Backup DB
  const dbPath = path.resolve(__dirname, '../prisma/dev.db');
  const backupPath = path.resolve(__dirname, '../prisma/dev.db.bak_before_q6_erratum_evals_' + Date.now());
  fs.copyFileSync(dbPath, backupPath);
  console.log(`✅ Database backed up to: ${backupPath}\n`);

  // Step 1: Fetch Official Rubric
  const officialRubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v1-official' },
    include: { criteria: true },
  });

  if (!officialRubric) {
    throw new Error('Official rubric "attorney-arac-v1-official" not found!');
  }
  console.log(`✅ Loaded Rubric: "${officialRubric.name}" (${officialRubric.id})`);
  console.log(
    `   Criteria: ${officialRubric.criteria.map((c) => `${c.name} (${c.maxPoints} pts / ${c.weightPercent}%)`).join(', ')}`
  );

  // Step 2: Fetch Active Agent Version V1
  const agentVersion = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V1' },
  });

  if (!agentVersion) {
    throw new Error('AgentVersion V1 not found!');
  }
  console.log(`✅ Loaded AgentVersion: "${agentVersion.label}" (${agentVersion.id})\n`);

  // Step 3: Fetch Question 6 (TEST1-Q06)
  const question = await prisma.question.findUnique({
    where: { code: 'TEST1-Q06' },
  });

  if (!question) {
    throw new Error('Question TEST1-Q06 not found!');
  }
  console.log(`✅ Loaded Target Question: ${question.code} - "${question.title}" (ID: ${question.id})`);
  console.log(`   Model Answer Length: ${question.modelAnswer.length} chars`);
  console.log(`   Statutory Elements: ${question.statutoryElements}`);

  const questionSnapshot = {
    ...question,
    maxScore: 5.00,
    maxPoints: 5.00,
  };

  // Step 4: Fetch the 7 Official Test 1 Students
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

  const officialSessions = sessions.filter(
    (s) => s.drafts.length === 15 && !s.student.email.includes('controlled.research')
  );

  console.log(`\n✅ Identified ${officialSessions.length} Official Student Assessment Sessions:`);
  officialSessions.forEach((s, idx) => {
    console.log(`   ${idx + 1}. ${s.student.name} (${s.student.email}) - Session ID: ${s.id}`);
  });
  console.log(`\nTotal student answers to evaluate: ${officialSessions.length} (TEST1-Q06 only)`);
  console.log(`Total evaluations to generate: ${officialSessions.length * 3} evaluations (7 students x 3 models = exactly 21).\n`);

  // Summary results tracker
  const resultsTable: Array<{
    studentName: string;
    modelSlot: string;
    modelId: string;
    oldScore: number;
    newScore: number;
    delta: number;
    evalId: string;
  }> = [];

  let completedCount = 0;
  let failedCount = 0;
  const overallStartTime = Date.now();

  for (let mIdx = 0; mIdx < MODELS.length; mIdx++) {
    const modelDef = MODELS[mIdx];
    console.log(`\n========================================================================`);
    console.log(`MODEL [${mIdx + 1}/3]: ${modelDef.name} (${modelDef.modelId}) [${modelDef.slot}]`);
    console.log(`========================================================================`);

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

    for (let sIdx = 0; sIdx < officialSessions.length; sIdx++) {
      const session = officialSessions[sIdx];
      const student = session.student;
      const draft = session.drafts.find((d) => d.questionId === question.id);

      if (!draft) {
        console.error(`❌ Draft not found for student ${student.name} on question ${question.code}!`);
        failedCount++;
        continue;
      }

      // Find the existing pre-erratum retest evaluation for provenance tracking
      const existingRetest = await prisma.evaluation.findFirst({
        where: {
          sessionId: session.id,
          questionId: question.id,
          modelSlot: modelDef.slot,
          datasetType: 'OFFICIAL_STUDENT_RETEST',
        },
        orderBy: { createdAt: 'desc' },
      });

      const oldScore = existingRetest ? existingRetest.numericalScore : 0;
      const progressLabel = `[M:${modelDef.slot} S:${sIdx + 1}/${officialSessions.length}]`;
      console.log(
        `\n${progressLabel} Evaluating ${student.name} | Answer: ${draft.answerText.length} chars | Old Score: ${oldScore.toFixed(2)}/5.00`
      );

      const evalStartTime = Date.now();
      try {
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
        const newScore = evalResult.numericalScore;

        // Save new evaluation with OFFICIAL_STUDENT_RETEST and link to old evaluation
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
            regradedFromEvaluationId: existingRetest ? existingRetest.id : null,
          },
        });

        completedCount++;
        const delta = newScore - oldScore;
        const deltaStr = (delta >= 0 ? '+' : '') + delta.toFixed(2);
        console.log(
          `${progressLabel} ✅ [${elapsedSec}s] Eval ID: ${created.id.slice(0, 8)} | New Score: ${newScore.toFixed(2)}/5.00 (Delta: ${deltaStr})`
        );

        resultsTable.push({
          studentName: student.name,
          modelSlot: modelDef.slot,
          modelId: modelDef.modelId,
          oldScore,
          newScore,
          delta,
          evalId: created.id,
        });
      } catch (err: any) {
        failedCount++;
        console.error(`${progressLabel} ❌ Failed evaluating ${student.name} with ${modelDef.name}:`, err.message);
      }
    }

    // Unload model after finishing all students for this model
    console.log(`\nUnloading ${modelDef.modelId} from Ollama VRAM...`);
    await unloadOllamaModel(modelDef.modelId);
  }

  const totalTimeMin = ((Date.now() - overallStartTime) / 60000).toFixed(1);
  console.log('\n========================================================================');
  console.log('RE-EVALUATION EXECUTION SUMMARY');
  console.log('========================================================================');
  console.log(`Total Time: ${totalTimeMin} minutes`);
  console.log(`Completed Evaluations: ${completedCount} / 21`);
  console.log(`Failed Evaluations: ${failedCount}`);

  console.log('\nDetailed Results Table:');
  console.log('---------------------------------------------------------------------------------------------');
  console.log(
    'Student'.padEnd(20) +
      ' | ' +
      'Model Slot'.padEnd(10) +
      ' | ' +
      'Old Q6'.padEnd(8) +
      ' | ' +
      'New Q6'.padEnd(8) +
      ' | ' +
      'Delta'.padEnd(8) +
      ' | ' +
      'Eval ID'
  );
  console.log('---------------------------------------------------------------------------------------------');
  for (const r of resultsTable) {
    const deltaStr = (r.delta >= 0 ? '+' : '') + r.delta.toFixed(2);
    console.log(
      r.studentName.padEnd(20) +
        ' | ' +
        r.modelSlot.padEnd(10) +
        ' | ' +
        r.oldScore.toFixed(2).padEnd(8) +
        ' | ' +
        r.newScore.toFixed(2).padEnd(8) +
        ' | ' +
        deltaStr.padEnd(8) +
        ' | ' +
        r.evalId.slice(0, 8)
    );
  }
  console.log('---------------------------------------------------------------------------------------------\n');
}

main()
  .catch((err) => {
    console.error('Fatal error during Q6 erratum re-evaluation:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
