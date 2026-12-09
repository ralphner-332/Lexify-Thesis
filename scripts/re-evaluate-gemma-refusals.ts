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
  console.log('Re-evaluating Gemma 2 2B on the 6 refusal questions...\n');

  const activeRubric = await RubricService.getActiveRubric();
  const rubricSnapshot = activeRubric!.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const gemmaConfig = modelConfigs.find(m => m.modelSlot === 'MODEL_C')!;

  const targetCodes = ['TEST1-Q02', 'TEST1-Q05', 'TEST1-Q08', 'TEST1-Q10', 'TEST1-Q11', 'TEST1-Q15'];
  const questions = await prisma.question.findMany({
    where: { code: { in: targetCodes } },
    orderBy: { orderIndex: 'asc' },
  });

  const checkpoint = JSON.parse(fs.readFileSync(CHECKPOINT_JSON, 'utf-8'));

  for (const q of questions) {
    const questionSnapshot = {
      ...q,
      legalSources: JSON.parse(q.legalSources || '[]'),
      statutoryElements: JSON.parse(q.statutoryElements || '[]'),
      caseCitations: JSON.parse(q.caseCitations || '[]'),
      conceptVariations: JSON.parse(q.conceptVariations || '[]'),
      relevantProvisions: JSON.parse(q.relevantProvisions || '[]'),
    };

    const studentAnswerText = stripHeaders(q.modelAnswer);
    const runKey = `${q.code}_MODEL_C`;

    console.log(`Running Gemma 2 2B on ${q.code}: ${q.title}...`);
    const startTime = Date.now();

    const evalRes = await AiEvaluatorService.evaluateAnswer({
      questionSnapshot,
      modelConfigSnapshot: gemmaConfig as any,
      rubricSnapshot,
      systemInstructions: gemmaConfig.systemInstructions,
      studentAnswer: studentAnswerText,
      isDemo: true,
      accuracyLevel: 'STANDARD',
    });

    const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(1));
    const rawPct = evalRes.weightedPercentage ?? evalRes.numericalScore;
    const normalizedScore = roundToCustomFivePoint(rawPct);

    const entry = {
      questionCode: q.code,
      questionTitle: q.title,
      modelSlot: 'MODEL_C',
      modelName: gemmaConfig.researchName,
      exactModelId: gemmaConfig.exactModelId,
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
    fs.writeFileSync(CHECKPOINT_JSON, JSON.stringify(checkpoint, null, 2), 'utf-8');

    console.log(`  Result: Form=${entry.formScore}, Answer=${entry.answerScore}, Rule=${entry.ruleScore}, App=${entry.applicationScore}, Concl=${entry.conclusionScore} => Raw=${entry.rawPercentage}% | Norm=${entry.normalizedScore}/5 (${elapsed}s)`);
  }

  // Update final JSON
  const allResults = Object.values(checkpoint);
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(allResults, null, 2), 'utf-8');
  console.log(`\nUpdated ${OUTPUT_JSON} with clean evaluations.`);

  // Print summary statistics
  console.log('\n========================================================================');
  console.log('FINAL SUMMARY OF PRELIMINARY WEIGHTED SCORES (OUT OF 75)');
  console.log('========================================================================');

  const sortedModels = [...modelConfigs].sort((a, b) => a.modelSlot.localeCompare(b.modelSlot));
  for (const model of sortedModels) {
    const modelRuns = allResults.filter((r: any) => r.modelSlot === model.modelSlot);
    const sumNorm = modelRuns.reduce((sum: number, r: any) => sum + r.normalizedScore, 0);
    const meanRaw = modelRuns.reduce((sum: number, r: any) => sum + r.rawPercentage, 0) / modelRuns.length;
    const meanForm = modelRuns.reduce((sum: number, r: any) => sum + r.formScore, 0) / modelRuns.length;
    const meanAnswer = modelRuns.reduce((sum: number, r: any) => sum + r.answerScore, 0) / modelRuns.length;
    const meanRule = modelRuns.reduce((sum: number, r: any) => sum + r.ruleScore, 0) / modelRuns.length;
    const meanApp = modelRuns.reduce((sum: number, r: any) => sum + r.applicationScore, 0) / modelRuns.length;
    const meanConcl = modelRuns.reduce((sum: number, r: any) => sum + r.conclusionScore, 0) / modelRuns.length;

    console.log(`\nMODEL: [${model.modelSlot}] ${model.researchName} (${model.exactModelId})`);
    console.log(`  WEIGHTED SCORE (SUM OF 15 QUESTIONS): ${sumNorm} / 75 (${((sumNorm / 75) * 100).toFixed(1)}%)`);
    console.log(`  RAW MEAN PERCENTAGE: ${meanRaw.toFixed(2)}% (Equivalent Unrounded: ${(meanRaw * 0.75).toFixed(2)} / 75)`);
    console.log(`  CRITERION MEANS: Form=${meanForm.toFixed(2)}/15 | Answer=${meanAnswer.toFixed(2)}/15 | Rule=${meanRule.toFixed(2)}/30 | App=${meanApp.toFixed(2)}/30 | Concl=${meanConcl.toFixed(2)}/10`);
  }
}

main().finally(() => prisma.$disconnect());
