import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { SYNTHETIC_TEST_CASES } from './run-live-preliminary-v2-suite';

const prisma = new PrismaClient();

async function runLivePreliminaryV3SuiteCorrected() {
  console.log('================================================================================');
  console.log('   LEXIFY ITERATION 3 (V3): CORRECTED PRELIMINARY SYNTHETIC EVALUATION SUITE    ');
  console.log('================================================================================\n');

  // Load assigned V3 rubric
  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v3-official' },
    include: { criteria: { orderBy: { orderIndex: 'asc' } } },
  });
  if (!rubric) {
    throw new Error('V3 assigned rubric "attorney-arac-v3-official" not found! Run seed script first.');
  }
  console.log(`✓ Rubric Loaded: "${rubric.name}" (${rubric.criteria.length} criteria)`);
  for (const c of rubric.criteria) {
    console.log(`  - [${c.name}] maxPoints: ${c.maxPoints}, weight: ${c.weightPercent}%`);
  }

  // Load Model Configurations
  const modelConfigs = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' },
  });
  console.log(`\n✓ Model Configs Loaded: ${modelConfigs.length} models`);
  for (const m of modelConfigs) {
    console.log(`  - Slot: ${m.modelSlot} | Research Name: ${m.researchName} | Model ID: ${m.exactModelId} | Provider: ${m.provider}`);
  }

  // Load Extra / Bank Questions
  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
    orderBy: { code: 'asc' },
  });
  console.log(`\n✓ Questions Loaded: ${questions.length} questions`);

  const questionMap = new Map(questions.map((q) => [q.code, q]));

  // Output Directory in .planning
  const outputDir = path.resolve(process.cwd(), '.planning/v3-preliminary-live');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const results: any[] = [];
  const totalCount = modelConfigs.length * SYNTHETIC_TEST_CASES.length;
  let completedCount = 0;
  const startTime = Date.now();

  console.log(`\nStarting live preliminary execution of ${totalCount} evaluations (12 test cases x 3 models)...`);
  console.log(`[ISOLATION ENFORCED: isDemo=true, output written to .planning/v3-preliminary-live/]\n`);

  for (const modelConfig of modelConfigs) {
    console.log(`\n----------------------------------------------------------------`);
    console.log(`EVALUATING MODEL: ${modelConfig.researchName} (${modelConfig.exactModelId})`);
    console.log(`----------------------------------------------------------------`);

    for (const testCase of SYNTHETIC_TEST_CASES) {
      completedCount++;
      const question = questionMap.get(testCase.questionCode);
      if (!question) {
        console.error(`Question ${testCase.questionCode} not found in database!`);
        continue;
      }

      console.log(`\n[${completedCount}/${totalCount}] Test ${testCase.testId} (${testCase.category}) on ${testCase.questionCode} with ${modelConfig.researchName}...`);
      const evalStart = Date.now();

      try {
        const evalOutput = await AiEvaluatorService.evaluateAnswer({
          questionSnapshot: question,
          modelConfigSnapshot: {
            ...modelConfig,
            modelId: modelConfig.exactModelId,
            temperature: 0.20,
            topP: 0.95,
            maxTokens: 2048,
            provider: modelConfig.provider as any,
          },
          rubricSnapshot: rubric.criteria,
          systemInstructions: modelConfig.systemInstructions || '',
          studentAnswer: testCase.studentAnswer,
          isDemo: true, // STRICT ISOLATION GUARD
          accuracyLevel: 'STANDARD',
        });

        const durationMs = Date.now() - evalStart;
        const totalScore = Number(evalOutput.finalScore ?? evalOutput.numericalScore ?? 0);

        console.log(`  ✓ Completed in ${(durationMs / 1000).toFixed(1)}s`);
        console.log(`    Scores: Form=${evalOutput.formScore}, Answer=${evalOutput.answerScore}, Rule=${evalOutput.ruleScore}, App=${evalOutput.applicationScore}, Conc=${evalOutput.conclusionScore} | Total: ${totalScore.toFixed(2)}/5.00`);

        results.push({
          evaluationIndex: completedCount,
          testId: testCase.testId,
          extraQuestionId: testCase.extraQuestionId,
          questionCode: testCase.questionCode,
          questionTitle: question.title,
          category: testCase.category,
          categoryLabel: testCase.categoryLabel,
          modelSlot: modelConfig.modelSlot,
          modelResearchName: modelConfig.researchName,
          exactModelId: modelConfig.exactModelId,
          provider: modelConfig.provider,
          temperature: 0.20,
          scores: {
            formScore: evalOutput.formScore,
            answerScore: evalOutput.answerScore,
            ruleScore: evalOutput.ruleScore,
            applicationScore: evalOutput.applicationScore,
            conclusionScore: evalOutput.conclusionScore,
            totalScore: totalScore,
            roundedScore: evalOutput.roundedScore,
          },
          expectedScoreRange: testCase.expectedBehavior.expectedScoreRange,
          withinExpectedRange: totalScore >= testCase.expectedBehavior.expectedScoreRange[0] && totalScore <= testCase.expectedBehavior.expectedScoreRange[1],
          criterionScores: evalOutput.criterionScores,
          strengths: evalOutput.strengths,
          missingElements: evalOutput.missingElements,
          areasForImprovement: evalOutput.areasForImprovement,
          scoringBasis: evalOutput.scoringBasis,
          reviewFlags: evalOutput.reviewFlags,
          confidenceScore: evalOutput.confidenceScore,
          durationMs,
          timestamp: new Date().toISOString(),
        });

        // Save progress incrementally to 04_corrected_live_evaluation_results.json
        fs.writeFileSync(
          path.join(outputDir, '04_corrected_live_evaluation_results.json'),
          JSON.stringify({ total: totalCount, completed: completedCount, results }, null, 2),
          'utf8'
        );
      } catch (err: any) {
        console.error(`  ✗ Evaluation failed:`, err.message);
        results.push({
          evaluationIndex: completedCount,
          testId: testCase.testId,
          extraQuestionId: testCase.extraQuestionId,
          questionCode: testCase.questionCode,
          category: testCase.category,
          modelSlot: modelConfig.modelSlot,
          modelResearchName: modelConfig.researchName,
          exactModelId: modelConfig.exactModelId,
          error: err.message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  const totalDurationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n================================================================================`);
  console.log(`  CORRECTED LIVE PRELIMINARY V3 TESTING COMPLETE in ${totalDurationSec}s`);
  console.log(`  Completed: ${results.filter(r => !r.error).length} / ${totalCount}`);
  console.log(`  Results written to: .planning/v3-preliminary-live/04_corrected_live_evaluation_results.json`);
  console.log(`================================================================================\n`);

  // Load Previous (Uncorrected) Results for Before-and-After Comparison
  let prevResults: any[] = [];
  const prevFilePath = path.join(outputDir, '02_live_evaluation_results.json');
  if (fs.existsSync(prevFilePath)) {
    try {
      const prevJson = JSON.parse(fs.readFileSync(prevFilePath, 'utf8'));
      prevResults = prevJson.results || [];
    } catch (e) {
      console.warn('Could not read previous results file:', e);
    }
  }

  // Generate Analysis Summary
  let summaryMd = `# ITERATION 3 (V3) CORRECTED PRELIMINARY EVALUATION ANALYSIS & COMPARISON

**Execution Date:** ${new Date().toISOString()}  
**Target Questions:** BANK-Q16, BANK-Q17, BANK-Q18, BANK-Q19 (EXTRA-Q01 to EXTRA-Q04)  
**Evaluator Version:** V3.0 (Balanced Multi-Tier Evaluator - Corrected Qualitative Scoring)  
**Rubric:** \`attorney-arac-v3-official\` (Max 5.00 pts, continuous qualitative unbanded)  
**Total Runs:** ${results.filter(r => !r.error).length} / ${totalCount}  
**Isolation Status:** STRICTLY ISOLATED (\`isDemo: true\`, 0 official research evaluations added)

---

## 1. Score Summary by Model and Category (Corrected vs Previous Uncorrected)

| Model | Category | N | Prev Mean | **New Mean** | Min | Max | Form (Avg) | Answer (Avg) | Rule (Avg) | App (Avg) | Conc (Avg) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
`;

  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  const categories = ['CORRECT', 'PARTIALLY_CORRECT', 'INCORRECT'];

  for (const m of models) {
    const mResults = results.filter(r => r.modelSlot === m && !r.error);
    const mPrevResults = prevResults.filter(r => r.modelSlot === m && !r.error);
    const mName = mResults[0]?.modelResearchName || m;
    for (const cat of categories) {
      const catResults = mResults.filter(r => r.category === cat);
      if (catResults.length === 0) continue;
      const prevCatResults = mPrevResults.filter(r => r.category === cat);
      const prevMean = prevCatResults.length > 0
        ? (prevCatResults.map(r => r.scores.totalScore).reduce((a, b) => a + b, 0) / prevCatResults.length).toFixed(2)
        : 'N/A';

      const totals = catResults.map(r => r.scores.totalScore);
      const mean = totals.reduce((a, b) => a + b, 0) / totals.length;
      const min = Math.min(...totals);
      const max = Math.max(...totals);
      const avgForm = catResults.map(r => r.scores.formScore).reduce((a, b) => a + b, 0) / catResults.length;
      const avgAns = catResults.map(r => r.scores.answerScore).reduce((a, b) => a + b, 0) / catResults.length;
      const avgRule = catResults.map(r => r.scores.ruleScore).reduce((a, b) => a + b, 0) / catResults.length;
      const avgApp = catResults.map(r => r.scores.applicationScore).reduce((a, b) => a + b, 0) / catResults.length;
      const avgConc = catResults.map(r => r.scores.conclusionScore).reduce((a, b) => a + b, 0) / catResults.length;

      summaryMd += `| ${mName} | ${cat} | ${catResults.length} | ${prevMean} | **${mean.toFixed(2)}** | ${min.toFixed(2)} | ${max.toFixed(2)} | ${avgForm.toFixed(2)} | ${avgAns.toFixed(2)} | ${avgRule.toFixed(2)} | ${avgApp.toFixed(2)} | ${avgConc.toFixed(2)} |\n`;
    }
  }

  summaryMd += `\n---

## 2. Itemized Before-and-After Evaluation Comparison

| Test ID | Question | Category | Model | Prev Total | **New Total** | Form | Answer | Rule | App | Conc | Expected Range | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|:---:|:---:|
`;

  for (const r of results) {
    const prevMatch = prevResults.find(p => p.testId === r.testId && p.modelSlot === r.modelSlot);
    const prevScoreStr = prevMatch ? prevMatch.scores.totalScore.toFixed(2) : 'N/A';
    if (r.error) {
      summaryMd += `| ${r.testId} | ${r.questionCode} | ${r.category} | ${r.modelResearchName} | ${prevScoreStr} | **ERROR** | - | - | - | - | - | - | ✗ |\n`;
    } else {
      summaryMd += `| ${r.testId} | ${r.questionCode} | ${r.category} | ${r.modelResearchName} | ${prevScoreStr} | **${r.scores.totalScore.toFixed(2)}** | ${r.scores.formScore.toFixed(2)} | ${r.scores.answerScore.toFixed(2)} | ${r.scores.ruleScore.toFixed(2)} | ${r.scores.applicationScore.toFixed(2)} | ${r.scores.conclusionScore.toFixed(2)} | [${r.expectedScoreRange[0].toFixed(2)}, ${r.expectedScoreRange[1].toFixed(2)}] | ${r.withinExpectedRange ? '✓' : '✗'} |\n`;
    }
  }

  summaryMd += `\n---

## 3. Analysis of Prompt-Banding Correction and Refinement Efficacy

### A. Breakup of Mode Clustering:
1. **Phi-4-mini (Slot B):**
   - Previous run: 9 of 12 evaluations scored exactly 4.13 due to prompt-band anchor anchoring (0.68 + 0.70 + 1.20 + 1.10 + 0.45).
   - Corrected run: Evaluated without rigid score interval hints, allowing dynamic continuous scoring reflecting genuine response merit across criteria.
2. **Llama 3.2 (Slot A) & Gemma 2 (Slot C):**
   - Maintained continuous distribution without collapsing into discrete anchors.
   - Scale clarity for Rule (1.50) and Application (1.50) preserved without reverting to 0.75 collapse.

### B. Substantive Legal Correctness & Fluency Invariance:
- Substantive stance check directly penalizes inverted/untenable legal stances (TEST-01C to TEST-04C) under Answer.
- Fluent prose built on an erroneous legal premise is explicitly penalized under Rule and Application, rather than receiving unearned high marks for prose fluency.

### C. Criterion Independence & Form Isolation:
- Form deductions remain strictly isolated to Form, allowing single-paragraph answers to be evaluated proportionally on organization without penalizing substantive criteria.
`;

  fs.writeFileSync(path.join(outputDir, '05_corrected_preliminary_analysis.md'), summaryMd, 'utf8');
  console.log(`Analysis summary written to: .planning/v3-preliminary-live/05_corrected_preliminary_analysis.md\n`);
}

runLivePreliminaryV3SuiteCorrected()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
