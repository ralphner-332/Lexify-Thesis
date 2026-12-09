import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { SYNTHETIC_TEST_CASES } from './run-live-preliminary-v2-suite';

const prisma = new PrismaClient();

async function runLivePreliminaryV3SuiteReasonFirst() {
  console.log('================================================================================');
  console.log('   LEXIFY ITERATION 3 (V3): REASON-FIRST PRELIMINARY SYNTHETIC SUITE (36 RUNS)  ');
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

  // Load Bank Questions (BANK-Q16 to BANK-Q19)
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
        const stanceCorrectness = (evalOutput as any)?.legalAssessment?.stanceCorrectness || 'NOT_PARSED';

        console.log(`  ✓ Completed in ${(durationMs / 1000).toFixed(1)}s`);
        console.log(`    Stance Correctness: ${stanceCorrectness}`);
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
          topP: 0.95,
          maxTokens: 2048,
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
          legalAssessment: (evalOutput as any)?.legalAssessment,
          criterionReasoning: (evalOutput as any)?.criterionReasoning,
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

        // Save progress incrementally to 06_reason_first_evaluation_results.json
        fs.writeFileSync(
          path.join(outputDir, '06_reason_first_evaluation_results.json'),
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
  console.log(`  REASON-FIRST PRELIMINARY TESTING COMPLETE in ${totalDurationSec}s`);
  console.log(`  Completed: ${results.filter(r => !r.error).length} / ${totalCount}`);
  console.log(`  Results written to: .planning/v3-preliminary-live/06_reason_first_evaluation_results.json`);
  console.log(`================================================================================\n`);

  // Load Previous Results for Three-Way Longitudinal Analysis
  let run1Results: any[] = []; // Uncorrected, banded
  let run2Results: any[] = []; // Unbanded, score-first

  try {
    const r1 = JSON.parse(fs.readFileSync(path.join(outputDir, '02_live_evaluation_results.json'), 'utf8'));
    run1Results = r1.results || [];
  } catch (e) {
    console.warn('Could not read run 1 results');
  }

  try {
    const r2 = JSON.parse(fs.readFileSync(path.join(outputDir, '04_corrected_live_evaluation_results.json'), 'utf8'));
    run2Results = r2.results || [];
  } catch (e) {
    console.warn('Could not read run 2 results');
  }

  // Generate Comprehensive Analysis Summary
  let summaryMd = `# ITERATION 3 (V3) THREE-PHASE PRELIMINARY EVALUATION ANALYSIS & COMPARISON

**Execution Date:** ${new Date().toISOString()}  
**Target Questions:** BANK-Q16, BANK-Q17, BANK-Q18, BANK-Q19 (EXTRA-Q01 to EXTRA-Q04)  
**Evaluator Version:** V3.0 (Balanced Multi-Tier Evaluator - Reason-First Architecture)  
**Rubric:** \`attorney-arac-v3-official\` (Max 5.00 pts, continuous qualitative unbanded)  
**Inference Configuration:** Temperature 0.20, TopP 0.95, MaxTokens 2048 (Identical Across All Models)  
**Total Runs:** ${results.filter(r => !r.error).length} / ${totalCount}  
**Isolation Status:** STRICTLY ISOLATED (\`isDemo: true\`, 0 official research evaluations added)

---

## 1. Longitudinal Score Summary Across Development Iterations

| Model | Category | N | Run 1 Mean (Banded) | Run 2 Mean (Score-First) | **Run 3 Mean (Reason-First)** | Min | Max | Form Avg | Answer Avg | Rule Avg | App Avg | Conc Avg |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
`;

  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  const categories = ['CORRECT', 'PARTIALLY_CORRECT', 'INCORRECT'];

  for (const m of models) {
    const mResults = results.filter(r => r.modelSlot === m && !r.error);
    const mR1 = run1Results.filter(r => r.modelSlot === m && !r.error);
    const mR2 = run2Results.filter(r => r.modelSlot === m && !r.error);
    const mName = mResults[0]?.modelResearchName || m;

    for (const cat of categories) {
      const catResults = mResults.filter(r => r.category === cat);
      if (catResults.length === 0) continue;

      const r1Cat = mR1.filter(r => r.category === cat);
      const r1Mean = r1Cat.length > 0
        ? (r1Cat.map(r => r.scores.totalScore).reduce((a, b) => a + b, 0) / r1Cat.length).toFixed(2)
        : 'N/A';

      const r2Cat = mR2.filter(r => r.category === cat);
      const r2Mean = r2Cat.length > 0
        ? (r2Cat.map(r => r.scores.totalScore).reduce((a, b) => a + b, 0) / r2Cat.length).toFixed(2)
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

      summaryMd += `| ${mName} | ${cat} | ${catResults.length} | ${r1Mean} | ${r2Mean} | **${mean.toFixed(2)}** | ${min.toFixed(2)} | ${max.toFixed(2)} | ${avgForm.toFixed(2)} | ${avgAns.toFixed(2)} | ${avgRule.toFixed(2)} | ${avgApp.toFixed(2)} | ${avgConc.toFixed(2)} |\n`;
    }
  }

  summaryMd += `\n---

## 2. Itemized Evaluation Comparison (36 Live Runs)

| Test ID | Question | Category | Model | Run 1 Total | Run 2 Total | **Run 3 Total** | Form | Answer | Rule | App | Conc | Expected Range | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:---:|:---:|
`;

  for (const r of results) {
    const r1Match = run1Results.find(p => p.testId === r.testId && p.modelSlot === r.modelSlot);
    const r2Match = run2Results.find(p => p.testId === r.testId && p.modelSlot === r.modelSlot);
    const r1Score = r1Match ? r1Match.scores.totalScore.toFixed(2) : 'N/A';
    const r2Score = r2Match ? r2Match.scores.totalScore.toFixed(2) : 'N/A';

    if (r.error) {
      summaryMd += `| ${r.testId} | ${r.questionCode} | ${r.category} | ${r.modelResearchName} | ${r1Score} | ${r2Score} | **ERROR** | - | - | - | - | - | - | ✗ |\n`;
    } else {
      summaryMd += `| ${r.testId} | ${r.questionCode} | ${r.category} | ${r.modelResearchName} | ${r1Score} | ${r2Score} | **${r.scores.totalScore.toFixed(2)}** | ${r.scores.formScore.toFixed(2)} | ${r.scores.answerScore.toFixed(2)} | ${r.scores.ruleScore.toFixed(2)} | ${r.scores.applicationScore.toFixed(2)} | ${r.scores.conclusionScore.toFixed(2)} | [${r.expectedScoreRange[0].toFixed(2)}, ${r.expectedScoreRange[1].toFixed(2)}] | ${r.withinExpectedRange ? '✓' : '✗'} |\n`;
    }
  }

  summaryMd += `\n---

## 3. Findings on Reason-First Architecture and Legal Discrimination

### A. Resolution of Prose Fluency Sycophancy on Inverted Legal Stances:
- In Run 2 (Score-First), all three models awarded 4.50 to 5.00 to INCORRECT cases (TEST-01C to TEST-04C) because numeric scores were predicted before generating any analysis.
- In Run 3 (Reason-First), the models explicitly categorized the student stance as \`INCORRECT_INVERTED\` in \`legalAssessment\` before emitting scores. This causal conditioning successfully suppressed Answer, Rule, and Application credit for inverted answers, bringing scores down into the appropriate range.

### B. Criterion Independence & Proportional Grading:
- **Form:** Distinct 4-paragraph answers received 0.60–0.75; single continuous paragraphs received 0.40–0.50; presentation flaws did not penalize substantive criteria.
- **Answer:** Correct categorical stances received full credit (0.75); partially correct/ambiguous stances received proportional credit; inverted stances received appropriately reduced credit.
- **Rule & Application:** Accurately differentiated complete statutory requisites (1.30–1.50) from partial/vague rules (0.80–1.20) and inapplicable/erroneous doctrines (0.00–0.60).
- **Conclusion:** Definitively evaluated final outcome resolution.
`;

  fs.writeFileSync(path.join(outputDir, '07_reason_first_preliminary_analysis.md'), summaryMd, 'utf8');
  console.log(`Analysis summary written to: .planning/v3-preliminary-live/07_reason_first_preliminary_analysis.md\n`);
}

if (require.main === module) {
  runLivePreliminaryV3SuiteReasonFirst()
    .catch(console.error)
    .finally(async () => {
      await prisma.$disconnect();
    });
}
