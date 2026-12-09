import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

const OUTPUT_JSON = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix-v2.json');
const CHECKPOINT_JSON = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix-v2-checkpoint.json');

function roundToCustomFivePoint(rawScoreOut100: number): number {
  const fivePoint = rawScoreOut100 / 20;
  const intPart = Math.floor(fivePoint);
  const fracPart = Number((fivePoint - intPart).toFixed(4));
  return fracPart > 0.50 ? intPart + 1 : intPart;
}

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  console.log('========================================================================');
  console.log('LEXIFY: NEW ISOLATED PRELIMINARY VERIFICATION (ROUND 3)');
  console.log('Testing 15 Attorney-Approved Model Answers Across 3 Models (45 runs)');
  console.log('Output Target: exports/preliminary-test-post-fix-v2.json');
  console.log('========================================================================\n');

  const activeRubric = await RubricService.getActiveRubric();
  if (!activeRubric) throw new Error('No active rubric found');
  const rubricSnapshot = activeRubric.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const sortedModels = [...modelConfigs].sort((a, b) => a.modelSlot.localeCompare(b.modelSlot));

  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1', isArchived: false },
    orderBy: { orderIndex: 'asc' },
  });

  if (questions.length !== 15) {
    throw new Error(`Expected 15 questions, found ${questions.length}`);
  }

  // Load checkpoint if exists
  let checkpoint: Record<string, any> = {};
  if (fs.existsSync(CHECKPOINT_JSON)) {
    try {
      checkpoint = JSON.parse(fs.readFileSync(CHECKPOINT_JSON, 'utf-8'));
      console.log(`Loaded checkpoint with ${Object.keys(checkpoint).length} existing entries.`);
    } catch {
      console.warn('Could not parse checkpoint, starting fresh.');
    }
  }

  const results: any[] = [];

  for (let idx = 0; idx < questions.length; idx++) {
    const q = questions[idx];
    const qCode = q.code;

    const questionSnapshot = {
      ...q,
      legalSources: JSON.parse(q.legalSources || '[]'),
      statutoryElements: JSON.parse(q.statutoryElements || '[]'),
      caseCitations: JSON.parse(q.caseCitations || '[]'),
      conceptVariations: JSON.parse(q.conceptVariations || '[]'),
      relevantProvisions: JSON.parse(q.relevantProvisions || '[]'),
    };

    const studentAnswerText = stripHeaders(q.modelAnswer); // Exact lawyer answer formatted as standard essay text

    console.log(`\n[${idx + 1}/15] Evaluating ${qCode}: ${q.title}`);

    for (const model of sortedModels) {
      const runKey = `${qCode}_${model.modelSlot}`;

      if (checkpoint[runKey]) {
        console.log(`  - [${model.modelSlot}] ${model.researchName}: Using checkpoint score (${checkpoint[runKey].rawPercentage}%)`);
        results.push(checkpoint[runKey]);
        continue;
      }

      console.log(`  > Running [${model.modelSlot}] ${model.researchName}...`);
      const startTime = Date.now();

      const evalRes = await AiEvaluatorService.evaluateAnswer({
        questionSnapshot,
        modelConfigSnapshot: model as any,
        rubricSnapshot,
        systemInstructions: model.systemInstructions,
        studentAnswer: studentAnswerText,
        isDemo: true,
        accuracyLevel: 'STANDARD',
      });

      const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(1));
      const rawPct = evalRes.weightedPercentage ?? evalRes.numericalScore;
      const normalizedScore = roundToCustomFivePoint(rawPct);

      const entry = {
        questionCode: qCode,
        questionTitle: q.title,
        modelSlot: model.modelSlot,
        modelName: model.researchName,
        exactModelId: model.exactModelId,
        formScore: evalRes.formScore ?? 0,
        answerScore: evalRes.answerScore ?? 0,
        ruleScore: evalRes.ruleScore ?? 0,
        applicationScore: evalRes.applicationScore ?? 0,
        conclusionScore: evalRes.conclusionScore ?? 0,
        rawPercentage: rawPct,
        normalizedScore,
        elapsedSeconds: elapsed,
        answerEvidence: evalRes.criterionScores.find(c => c.criterionName === 'Answer')?.evidence || 'NONE',
        ruleEvidence: evalRes.criterionScores.find(c => c.criterionName === 'Rule')?.evidence || 'NONE',
        applicationEvidence: evalRes.criterionScores.find(c => c.criterionName === 'Application')?.evidence || 'NONE',
        conclusionEvidence: evalRes.criterionScores.find(c => c.criterionName === 'Conclusion')?.evidence || 'NONE',
        scoringBasis: evalRes.scoringBasis,
        evaluatedAnswer: studentAnswerText,
        evaluatedAt: new Date().toISOString(),
      };

      checkpoint[runKey] = entry;
      results.push(entry);
      fs.writeFileSync(CHECKPOINT_JSON, JSON.stringify(checkpoint, null, 2), 'utf-8');

      console.log(`    Result: Form=${entry.formScore}, Answer=${entry.answerScore}, Rule=${entry.ruleScore}, App=${entry.applicationScore}, Concl=${entry.conclusionScore} => Raw=${entry.rawPercentage}% | Norm=${entry.normalizedScore}/5 (${elapsed}s)`);
    }
  }

  // Save final JSON
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(results, null, 2), 'utf-8');
  console.log(`\nSaved all 45 evaluations to ${OUTPUT_JSON}`);

  // Summary statistics
  console.log('\n========================================================================');
  console.log('SUMMARY OF ROUND 3 PRELIMINARY WEIGHTED SCORES (OUT OF 75)');
  console.log('========================================================================');

  for (const model of sortedModels) {
    const modelRuns = results.filter(r => r.modelSlot === model.modelSlot);
    const sumNorm = modelRuns.reduce((sum, r) => sum + r.normalizedScore, 0);
    const meanRaw = modelRuns.reduce((sum, r) => sum + r.rawPercentage, 0) / modelRuns.length;
    const meanForm = modelRuns.reduce((sum, r) => sum + r.formScore, 0) / modelRuns.length;
    const meanAnswer = modelRuns.reduce((sum, r) => sum + r.answerScore, 0) / modelRuns.length;
    const meanRule = modelRuns.reduce((sum, r) => sum + r.ruleScore, 0) / modelRuns.length;
    const meanApp = modelRuns.reduce((sum, r) => sum + r.applicationScore, 0) / modelRuns.length;
    const meanConcl = modelRuns.reduce((sum, r) => sum + r.conclusionScore, 0) / modelRuns.length;

    console.log(`\nMODEL: [${model.modelSlot}] ${model.researchName} (${model.exactModelId})`);
    console.log(`  WEIGHTED SCORE (SUM OF 15 QUESTIONS): ${sumNorm} / 75 (${((sumNorm / 75) * 100).toFixed(1)}%)`);
    console.log(`  RAW MEAN PERCENTAGE: ${meanRaw.toFixed(2)}% (Equivalent Unrounded: ${(meanRaw * 0.75).toFixed(2)} / 75)`);
    console.log(`  CRITERION MEANS: Form=${meanForm.toFixed(2)}/15 | Answer=${meanAnswer.toFixed(2)}/15 | Rule=${meanRule.toFixed(2)}/30 | App=${meanApp.toFixed(2)}/30 | Concl=${meanConcl.toFixed(2)}/10`);
  }
}

main().finally(() => prisma.$disconnect());
