import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { RubricService } from '../src/services/rubric.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { TEST1_VALIDATION_SAMPLES, ControlledSampleAnswer } from '../src/data/test1-validation-samples';

const prisma = new PrismaClient();

const CHECKPOINT_FILE = path.join(__dirname, 'v2-validation-checkpoint-round2.json');
const ROUND1_BASELINE_FILE = path.join(__dirname, '../exports/v2-validation-checkpoint-round1.json');
const EXPORT_DIR = path.join(__dirname, '../exports');
const EXPORT_CSV = path.join(EXPORT_DIR, 'v2-validation-lawyer-review.csv');
const EXPORT_JSON = path.join(EXPORT_DIR, 'v2-validation-lawyer-review.json');
const EXPORT_COMPARISON_JSON = path.join(EXPORT_DIR, 'v2-validation-comparison.json');

interface ModelEvalResult {
  modelSlot: string;
  modelName: string;
  rawPercentage: number;
  finalScore: number;
  roundedScore: number;
  formScore: number;
  answerScore: number;
  ruleScore: number;
  applicationScore: number;
  conclusionScore: number;
  strengths: string[];
  missingElements: string[];
  areasForImprovement: string[];
  scoringBasis: string;
  elapsedSeconds: number;
}

interface QuestionEvaluationRow {
  questionCode: string;
  questionTitle: string;
  category: 'CORRECT' | 'PARTIALLY_CORRECT' | 'INCORRECT';
  answerText: string;
  expectedRange: [number, number];
  groundTruthRetrieved: {
    modelAnswerLength: number;
    articles: string[];
    elementsCount: number;
    rubricCriteriaCount: number;
  };
  evaluations: {
    [modelSlot: string]: ModelEvalResult;
  };
  discrepancyDelta: number; // Max - Min percentage
  suspiciousFlags: string[];
  analysisNotes: string;
}

function ensureExportDir() {
  if (!fs.existsSync(EXPORT_DIR)) {
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
  }
}

function loadCheckpoint(): Record<string, QuestionEvaluationRow> {
  if (fs.existsSync(CHECKPOINT_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(CHECKPOINT_FILE, 'utf-8'));
      console.log(`Loaded checkpoint with ${Object.keys(data).length} completed samples.`);
      return data;
    } catch {
      console.warn('Could not parse checkpoint file, starting fresh.');
    }
  }
  return {};
}

function saveCheckpoint(data: Record<string, QuestionEvaluationRow>) {
  fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

async function main() {
  console.log('================================================================');
  console.log('LEXIFY: GROUND-TRUTH-FIRST EVALUATOR V2 VALIDATION SUITE');
  console.log('================================================================\n');

  ensureExportDir();
  const checkpoint = loadCheckpoint();

  // 1. Verify V1 Baseline preservation
  const v1 = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V1', isActive: true, isLocked: true },
  });
  if (!v1) {
    throw new Error('CRITICAL SAFETY CHECK FAILED: Locked active V1 version not found!');
  }
  const evalCount = await prisma.evaluation.count({
    where: { isDemo: false },
  });
  console.log(`✓ Safety Check: Official V1 is ACTIVE and LOCKED (${v1.id})`);
  console.log(`✓ Safety Check: Existing research evaluations count = ${evalCount} (Untouched)\n`);

  // 2. Load Active Rubric & Models
  const activeRubric = await RubricService.getActiveRubric();
  if (!activeRubric) throw new Error('No active rubric found');
  const rubricSnapshot = activeRubric.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const sortedModels = [...modelConfigs].sort((a, b) => a.modelSlot.localeCompare(b.modelSlot));
  console.log(`Configured models for evaluation (${sortedModels.length}):`);
  for (const m of sortedModels) {
    console.log(` - [${m.modelSlot}] ${m.researchName} (${m.exactModelId})`);
  }

  // 3. Load all 15 Test 1 Questions
  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1', isArchived: false },
    orderBy: { orderIndex: 'asc' },
  });

  if (questions.length !== 15) {
    throw new Error(`Expected 15 Test 1 questions, found ${questions.length}`);
  }

  const questionMap = new Map<string, any>();
  for (const q of questions) {
    const legalSources = JSON.parse(q.legalSources || '[]');
    const statutoryElements = JSON.parse(q.statutoryElements || '[]');
    const caseCitations = JSON.parse(q.caseCitations || '[]');
    const conceptVariations = JSON.parse(q.conceptVariations || '[]');
    const relevantProvisions = JSON.parse(q.relevantProvisions || '[]');

    questionMap.set(q.code, {
      ...q,
      legalSources,
      statutoryElements,
      caseCitations,
      conceptVariations,
      relevantProvisions,
    });
  }

  console.log(`\nLoaded ${TEST1_VALIDATION_SAMPLES.length} controlled sample answers across 15 questions.`);
  console.log('Beginning comprehensive grading execution...\n');

  let processedCount = 0;
  const totalCount = TEST1_VALIDATION_SAMPLES.length;

  for (let idx = 0; idx < TEST1_VALIDATION_SAMPLES.length; idx++) {
    const sample = TEST1_VALIDATION_SAMPLES[idx];
    const sampleKey = `${sample.questionCode}_${sample.category}`;
    processedCount++;

    const q = questionMap.get(sample.questionCode);
    if (!q) {
      console.error(`Question ${sample.questionCode} not found in database!`);
      continue;
    }

    // Check if already completed in checkpoint
    if (checkpoint[sampleKey] && Object.keys(checkpoint[sampleKey].evaluations).length === sortedModels.length) {
      console.log(`[${processedCount}/${totalCount}] Skipping ${sampleKey} (Already completed in checkpoint)`);
      continue;
    }

    console.log(`----------------------------------------------------------------`);
    console.log(`[${processedCount}/${totalCount}] EVALUATING: ${sample.questionCode} (${sample.category})`);
    console.log(`Title: ${q.title}`);
    console.log(`Articles: ${q.legalSources.map((s: any) => s.articleNumber).join(', ')}`);
    console.log(`Expected Score Range: ${sample.expectedScoreRange[0]}% - ${sample.expectedScoreRange[1]}%`);
    console.log(`----------------------------------------------------------------`);

    // Verify Ground Truth Retrieval
    const validationCheck = AiEvaluatorService.validateApprovedGroundTruth(q, rubricSnapshot);
    if (!validationCheck.isValid) {
      throw new Error(`Ground truth validation failed for ${q.code}: ${validationCheck.errors.join('; ')}`);
    }

    const row: QuestionEvaluationRow = checkpoint[sampleKey] || {
      questionCode: sample.questionCode,
      questionTitle: q.title,
      category: sample.category,
      answerText: sample.answerText,
      expectedRange: sample.expectedScoreRange,
      groundTruthRetrieved: {
        modelAnswerLength: q.modelAnswer.length,
        articles: q.legalSources.map((s: any) => s.articleNumber),
        elementsCount: q.statutoryElements.length,
        rubricCriteriaCount: rubricSnapshot.length,
      },
      evaluations: {},
      discrepancyDelta: 0,
      suspiciousFlags: [],
      analysisNotes: '',
    };

    for (const model of sortedModels) {
      if (row.evaluations[model.modelSlot]) {
        console.log(`  - [${model.modelSlot}] ${model.researchName}: Already evaluated (${row.evaluations[model.modelSlot].rawPercentage}%)`);
        continue;
      }

      console.log(`  > Running [${model.modelSlot}] ${model.researchName}...`);
      const startTime = Date.now();

      try {
        const result = await AiEvaluatorService.evaluateAnswer({
          questionSnapshot: q,
          modelConfigSnapshot: model as any,
          rubricSnapshot,
          systemInstructions: model.systemInstructions,
          studentAnswer: sample.answerText,
          isDemo: true, // STRICTLY DEMO
          accuracyLevel: 'STANDARD',
        });

        const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(1));
        const rawPct = result.weightedPercentage ?? result.numericalScore;
        const finalScore = result.finalScore ?? Number((rawPct * 0.05).toFixed(2));
        const roundedScore = result.finalRoundedGrade ?? Math.round(finalScore);

        row.evaluations[model.modelSlot] = {
          modelSlot: model.modelSlot,
          modelName: model.researchName,
          rawPercentage: rawPct,
          finalScore: finalScore,
          roundedScore: roundedScore,
          formScore: result.formScore ?? 0,
          answerScore: result.answerScore ?? 0,
          ruleScore: result.ruleScore ?? 0,
          applicationScore: result.applicationScore ?? 0,
          conclusionScore: result.conclusionScore ?? 0,
          strengths: result.strengths || [],
          missingElements: result.missingElements || [],
          areasForImprovement: result.areasForImprovement || [],
          scoringBasis: result.scoringBasis,
          elapsedSeconds: elapsed,
        };

        console.log(`    Result: ${rawPct}% (${finalScore.toFixed(2)}/5) [Form: ${result.formScore}, Ans: ${result.answerScore}, Rule: ${result.ruleScore}, App: ${result.applicationScore}, Concl: ${result.conclusionScore}] in ${elapsed}s`);
      } catch (err: any) {
        console.error(`    ❌ Evaluation error on ${model.modelSlot}:`, err.message);
        throw err;
      }
    }

    // Post-Evaluation Analysis & Suspicious Grading Checks
    const evals = Object.values(row.evaluations);
    const pcts = evals.map((e) => e.rawPercentage);
    const maxPct = Math.max(...pcts);
    const minPct = Math.min(...pcts);
    row.discrepancyDelta = maxPct - minPct;

    const flags: string[] = [];

    // Check 1: Incorrect answer receiving high legal correctness score
    if (sample.category === 'INCORRECT') {
      for (const e of evals) {
        if (e.rawPercentage > 45) {
          flags.push(`HIGH_SCORE_ON_INCORRECT (${e.modelSlot}: ${e.rawPercentage}%)`);
        }
        if (e.ruleScore > 15 || e.applicationScore > 15) {
          flags.push(`LEGAL_CREDIT_ON_INCORRECT (${e.modelSlot} Rule=${e.ruleScore}, App=${e.applicationScore})`);
        }
      }
    }

    // Check 2: Correct answer receiving zero for relevant criterion
    if (sample.category === 'CORRECT') {
      for (const e of evals) {
        if (e.ruleScore === 0) flags.push(`CORRECT_ZERO_RULE (${e.modelSlot})`);
        if (e.applicationScore === 0) flags.push(`CORRECT_ZERO_APPLICATION (${e.modelSlot})`);
        if (e.answerScore === 0) flags.push(`CORRECT_ZERO_ANSWER (${e.modelSlot})`);
        if (e.conclusionScore === 0) flags.push(`CORRECT_ZERO_CONCLUSION (${e.modelSlot})`);
        if (e.rawPercentage < 70) flags.push(`CORRECT_BELOW_EXPECTED (${e.modelSlot}: ${e.rawPercentage}%)`);
      }
    }

    // Check 3: Major scoring difference between models (> 25 percentage points)
    if (row.discrepancyDelta > 25) {
      flags.push(`LARGE_MODEL_DISCREPANCY (Delta: ${row.discrepancyDelta}% between ${minPct}% and ${maxPct}%)`);
    }

    // Check 4: Arithmetic validation (Sum of criteria != percentage)
    for (const e of evals) {
      const sum = e.formScore + e.answerScore + e.ruleScore + e.applicationScore + e.conclusionScore;
      if (Math.abs(sum - e.rawPercentage) > 0.01) {
        flags.push(`ARITHMETIC_ERROR (${e.modelSlot}: sum=${sum} != rawPct=${e.rawPercentage})`);
      }
      const expectedFinal = Number((e.rawPercentage * 0.05).toFixed(2));
      if (Math.abs(e.finalScore - expectedFinal) > 0.05) {
        flags.push(`FINAL_SCORE_FORMULA_ERROR (${e.modelSlot}: final=${e.finalScore} != ${expectedFinal})`);
      }
    }

    row.suspiciousFlags = flags;
    if (flags.length > 0) {
      console.log(`  ⚠ SUSPICIOUS BEHAVIOR DETECTED:`, flags.join(' | '));
    } else {
      console.log(`  ✓ All grading sanity checks passed.`);
    }

    checkpoint[sampleKey] = row;
    saveCheckpoint(checkpoint);
    console.log(`Saved checkpoint for ${sampleKey}.\n`);
  }

  // -------------------------------------------------------------------------
  // GENERATE EXPORTS FOR LAWYER REVIEW
  // -------------------------------------------------------------------------
  console.log('================================================================');
  console.log('GENERATING LAWYER REVIEW EXPORTS...');
  console.log('================================================================\n');

  const rows = Object.values(checkpoint);

  // Write JSON Export
  fs.writeFileSync(EXPORT_JSON, JSON.stringify(rows, null, 2), 'utf-8');
  console.log(`✓ JSON export generated: ${EXPORT_JSON}`);

  // Write CSV Export
  const csvHeaders = [
    'Question Code',
    'Question Title',
    'Category',
    'Governing RA 386 Articles',
    'Statutory Elements Count',
    'Llama 3.2 3B Score (%)',
    'Llama Form',
    'Llama Answer',
    'Llama Rule',
    'Llama Application',
    'Llama Conclusion',
    'Phi-4-mini Score (%)',
    'Phi Form',
    'Phi Answer',
    'Phi Rule',
    'Phi Application',
    'Phi Conclusion',
    'Gemma 2 2B Score (%)',
    'Gemma Form',
    'Gemma Answer',
    'Gemma Rule',
    'Gemma Application',
    'Gemma Conclusion',
    'Average Score (%)',
    'Discrepancy Delta (%)',
    'Suspicious Flags',
    'Student Answer Text',
    'Expected Score Range',
  ];

  const csvLines: string[] = [csvHeaders.map(escapeCsv).join(',')];

  for (const r of rows) {
    const l = r.evaluations['MODEL_A'] || ({} as any);
    const p = r.evaluations['MODEL_B'] || ({} as any);
    const g = r.evaluations['MODEL_C'] || ({} as any);

    const scores = [l.rawPercentage, p.rawPercentage, g.rawPercentage].filter((s) => typeof s === 'number');
    const avgScore = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : 'N/A';

    const line = [
      escapeCsv(r.questionCode),
      escapeCsv(r.questionTitle),
      escapeCsv(r.category),
      escapeCsv(r.groundTruthRetrieved.articles.join('; ')),
      escapeCsv(r.groundTruthRetrieved.elementsCount),
      escapeCsv(l.rawPercentage ?? 'N/A'),
      escapeCsv(l.formScore ?? 'N/A'),
      escapeCsv(l.answerScore ?? 'N/A'),
      escapeCsv(l.ruleScore ?? 'N/A'),
      escapeCsv(l.applicationScore ?? 'N/A'),
      escapeCsv(l.conclusionScore ?? 'N/A'),
      escapeCsv(p.rawPercentage ?? 'N/A'),
      escapeCsv(p.formScore ?? 'N/A'),
      escapeCsv(p.answerScore ?? 'N/A'),
      escapeCsv(p.ruleScore ?? 'N/A'),
      escapeCsv(p.applicationScore ?? 'N/A'),
      escapeCsv(p.conclusionScore ?? 'N/A'),
      escapeCsv(g.rawPercentage ?? 'N/A'),
      escapeCsv(g.formScore ?? 'N/A'),
      escapeCsv(g.answerScore ?? 'N/A'),
      escapeCsv(g.ruleScore ?? 'N/A'),
      escapeCsv(g.applicationScore ?? 'N/A'),
      escapeCsv(g.conclusionScore ?? 'N/A'),
      escapeCsv(avgScore),
      escapeCsv(r.discrepancyDelta),
      escapeCsv(r.suspiciousFlags.join('; ') || 'None'),
      escapeCsv(r.answerText),
      escapeCsv(`${r.expectedRange[0]}% - ${r.expectedRange[1]}%`),
    ];
    csvLines.push(line.join(','));
  }

  fs.writeFileSync(EXPORT_CSV, csvLines.join('\n'), 'utf-8');
  console.log(`✓ CSV export generated: ${EXPORT_CSV}`);

  // Summary Metrics
  console.log('\n================================================================');
  console.log('V2 VALIDATION SUMMARY METRICS (ROUND 2)');
  console.log('================================================================');
  console.log(`Total Samples Evaluated: ${rows.length} / 45`);
  const correctRows = rows.filter((r) => r.category === 'CORRECT');
  const partialRows = rows.filter((r) => r.category === 'PARTIALLY_CORRECT');
  const incorrectRows = rows.filter((r) => r.category === 'INCORRECT');

  const calcAvg = (set: QuestionEvaluationRow[], slot: string) => {
    const vals = set.map((r) => r.evaluations[slot]?.rawPercentage).filter((v) => typeof v === 'number');
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : 'N/A';
  };

  const calcCritAvg = (set: QuestionEvaluationRow[], critKey: keyof ModelEvalResult) => {
    const vals: number[] = [];
    for (const r of set) {
      for (const e of Object.values(r.evaluations)) {
        const val = e[critKey];
        if (typeof val === 'number') vals.push(val);
      }
    }
    return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
  };

  console.log('\nMean Scores by Category and Model (Round 2):');
  console.log('Category           | Llama 3.2 3B | Phi-4-mini | Gemma 2 2B | Combined Mean');
  console.log('-------------------|--------------|------------|------------|--------------');
  for (const [name, set] of [
    ['CORRECT (15)', correctRows],
    ['PARTIALLY_CORRECT (15)', partialRows],
    ['INCORRECT (15)', incorrectRows],
  ] as const) {
    const lAvg = calcAvg(set, 'MODEL_A');
    const pAvg = calcAvg(set, 'MODEL_B');
    const gAvg = calcAvg(set, 'MODEL_C');
    const combAvg = ((Number(lAvg) + Number(pAvg) + Number(gAvg)) / 3).toFixed(1);
    console.log(`${name.padEnd(19)}| ${lAvg.padStart(12)} | ${pAvg.padStart(10)} | ${gAvg.padStart(10)} | ${combAvg.padStart(13)}%`);
  }

  const flaggedRows = rows.filter((r) => r.suspiciousFlags.length > 0);
  console.log(`\nSamples with Suspicious Flags: ${flaggedRows.length} / ${rows.length}`);
  for (const fr of flaggedRows) {
    console.log(` - ${fr.questionCode} [${fr.category}]: ${fr.suspiciousFlags.join('; ')}`);
  }

  // -------------------------------------------------------------------------
  // BEFORE (ROUND 1) VS. AFTER (ROUND 2) COMPARISON
  // -------------------------------------------------------------------------
  if (fs.existsSync(ROUND1_BASELINE_FILE)) {
    try {
      const round1Raw = JSON.parse(fs.readFileSync(ROUND1_BASELINE_FILE, 'utf-8'));
      const round1Rows: QuestionEvaluationRow[] = Object.values(round1Raw);

      console.log('\n================================================================');
      console.log('BEFORE (ROUND 1) VS. AFTER (ROUND 2) COMPARISON REPORT');
      console.log('================================================================');

      const r1Correct = round1Rows.filter((r) => r.category === 'CORRECT');
      const r1Partial = round1Rows.filter((r) => r.category === 'PARTIALLY_CORRECT');
      const r1Incorrect = round1Rows.filter((r) => r.category === 'INCORRECT');

      const r1FlagCount = (predicate: (flag: string) => boolean, set: QuestionEvaluationRow[] = round1Rows) =>
        set.reduce((count, r) => count + r.suspiciousFlags.filter(predicate).length, 0);

      const r2FlagCount = (predicate: (flag: string) => boolean, set: QuestionEvaluationRow[] = rows) =>
        set.reduce((count, r) => count + r.suspiciousFlags.filter(predicate).length, 0);

      const comparisonMetrics = {
        meanComparison: {
          correct: {
            round1: {
              llama: calcAvg(r1Correct, 'MODEL_A'),
              phi: calcAvg(r1Correct, 'MODEL_B'),
              gemma: calcAvg(r1Correct, 'MODEL_C'),
              combined: ((Number(calcAvg(r1Correct, 'MODEL_A')) + Number(calcAvg(r1Correct, 'MODEL_B')) + Number(calcAvg(r1Correct, 'MODEL_C'))) / 3).toFixed(1),
            },
            round2: {
              llama: calcAvg(correctRows, 'MODEL_A'),
              phi: calcAvg(correctRows, 'MODEL_B'),
              gemma: calcAvg(correctRows, 'MODEL_C'),
              combined: ((Number(calcAvg(correctRows, 'MODEL_A')) + Number(calcAvg(correctRows, 'MODEL_B')) + Number(calcAvg(correctRows, 'MODEL_C'))) / 3).toFixed(1),
            },
          },
          partiallyCorrect: {
            round1: {
              llama: calcAvg(r1Partial, 'MODEL_A'),
              phi: calcAvg(r1Partial, 'MODEL_B'),
              gemma: calcAvg(r1Partial, 'MODEL_C'),
              combined: ((Number(calcAvg(r1Partial, 'MODEL_A')) + Number(calcAvg(r1Partial, 'MODEL_B')) + Number(calcAvg(r1Partial, 'MODEL_C'))) / 3).toFixed(1),
            },
            round2: {
              llama: calcAvg(partialRows, 'MODEL_A'),
              phi: calcAvg(partialRows, 'MODEL_B'),
              gemma: calcAvg(partialRows, 'MODEL_C'),
              combined: ((Number(calcAvg(partialRows, 'MODEL_A')) + Number(calcAvg(partialRows, 'MODEL_B')) + Number(calcAvg(partialRows, 'MODEL_C'))) / 3).toFixed(1),
            },
          },
          incorrect: {
            round1: {
              llama: calcAvg(r1Incorrect, 'MODEL_A'),
              phi: calcAvg(r1Incorrect, 'MODEL_B'),
              gemma: calcAvg(r1Incorrect, 'MODEL_C'),
              combined: ((Number(calcAvg(r1Incorrect, 'MODEL_A')) + Number(calcAvg(r1Incorrect, 'MODEL_B')) + Number(calcAvg(r1Incorrect, 'MODEL_C'))) / 3).toFixed(1),
            },
            round2: {
              llama: calcAvg(incorrectRows, 'MODEL_A'),
              phi: calcAvg(incorrectRows, 'MODEL_B'),
              gemma: calcAvg(incorrectRows, 'MODEL_C'),
              combined: ((Number(calcAvg(incorrectRows, 'MODEL_A')) + Number(calcAvg(incorrectRows, 'MODEL_B')) + Number(calcAvg(incorrectRows, 'MODEL_C'))) / 3).toFixed(1),
            },
          },
        },
        problemAudits: {
          problem1_incorrectRulesInflation: {
            highScoreOnIncorrectFlags: {
              round1: r1FlagCount((f) => f.includes('HIGH_SCORE_ON_INCORRECT')),
              round2: r2FlagCount((f) => f.includes('HIGH_SCORE_ON_INCORRECT')),
            },
            legalCreditOnIncorrectFlags: {
              round1: r1FlagCount((f) => f.includes('LEGAL_CREDIT_ON_INCORRECT')),
              round2: r2FlagCount((f) => f.includes('LEGAL_CREDIT_ON_INCORRECT')),
            },
            avgRuleScoreOnIncorrect: {
              round1: calcCritAvg(r1Incorrect, 'ruleScore'),
              round2: calcCritAvg(incorrectRows, 'ruleScore'),
            },
            avgAppScoreOnIncorrect: {
              round1: calcCritAvg(r1Incorrect, 'applicationScore'),
              round2: calcCritAvg(incorrectRows, 'applicationScore'),
            },
          },
          problem2_correctConclusionsZeroed: {
            correctZeroConclusionFlags: {
              round1: r1FlagCount((f) => f.includes('CORRECT_ZERO_CONCLUSION')),
              round2: r2FlagCount((f) => f.includes('CORRECT_ZERO_CONCLUSION')),
            },
            avgConclusionScoreOnCorrect: {
              round1: calcCritAvg(r1Correct, 'conclusionScore'),
              round2: calcCritAvg(correctRows, 'conclusionScore'),
            },
          },
          problem3_partiallyCorrectDiscrepancy: {
            largeModelDiscrepancyFlags: {
              round1: r1FlagCount((f) => f.includes('LARGE_MODEL_DISCREPANCY'), r1Partial),
              round2: r2FlagCount((f) => f.includes('LARGE_MODEL_DISCREPANCY'), partialRows),
            },
            avgDiscrepancyDeltaPartial: {
              round1: Number((r1Partial.reduce((sum, r) => sum + r.discrepancyDelta, 0) / Math.max(1, r1Partial.length)).toFixed(1)),
              round2: Number((partialRows.reduce((sum, r) => sum + r.discrepancyDelta, 0) / Math.max(1, partialRows.length)).toFixed(1)),
            },
          },
        },
      };

      fs.writeFileSync(EXPORT_COMPARISON_JSON, JSON.stringify(comparisonMetrics, null, 2), 'utf-8');
      console.log(`✓ Comparison export generated: ${EXPORT_COMPARISON_JSON}`);

      console.log('\n--- 1. MEAN SCORES: ROUND 1 (BEFORE) vs. ROUND 2 (AFTER) ---');
      console.log('Category              | Round 1 (Before) | Round 2 (After) | Change');
      console.log('----------------------|------------------|-----------------|-------');
      const diffStr = (r1: string, r2: string) => {
        const d = (Number(r2) - Number(r1)).toFixed(1);
        return Number(d) > 0 ? `+${d}%` : `${d}%`;
      };
      console.log(`CORRECT (15)          | ${comparisonMetrics.meanComparison.correct.round1.combined.padStart(14)}% | ${comparisonMetrics.meanComparison.correct.round2.combined.padStart(13)}% | ${diffStr(comparisonMetrics.meanComparison.correct.round1.combined, comparisonMetrics.meanComparison.correct.round2.combined).padStart(6)}`);
      console.log(`PARTIALLY_CORRECT (15)| ${comparisonMetrics.meanComparison.partiallyCorrect.round1.combined.padStart(14)}% | ${comparisonMetrics.meanComparison.partiallyCorrect.round2.combined.padStart(13)}% | ${diffStr(comparisonMetrics.meanComparison.partiallyCorrect.round1.combined, comparisonMetrics.meanComparison.partiallyCorrect.round2.combined).padStart(6)}`);
      console.log(`INCORRECT (15)        | ${comparisonMetrics.meanComparison.incorrect.round1.combined.padStart(14)}% | ${comparisonMetrics.meanComparison.incorrect.round2.combined.padStart(13)}% | ${diffStr(comparisonMetrics.meanComparison.incorrect.round1.combined, comparisonMetrics.meanComparison.incorrect.round2.combined).padStart(6)}`);

      console.log('\n--- 2. PROBLEM-SPECIFIC AUDIT COMPARISON ---');
      console.log(`Problem 1: Incorrect Rules Inflation`);
      console.log(` - HIGH_SCORE_ON_INCORRECT Flags (>45%): Round 1 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.highScoreOnIncorrectFlags.round1} -> Round 2 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.highScoreOnIncorrectFlags.round2}`);
      console.log(` - LEGAL_CREDIT_ON_INCORRECT Flags (Rule/App >15): Round 1 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.legalCreditOnIncorrectFlags.round1} -> Round 2 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.legalCreditOnIncorrectFlags.round2}`);
      console.log(` - Avg Rule Score on Incorrect: Round 1 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.avgRuleScoreOnIncorrect.round1}/30 -> Round 2 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.avgRuleScoreOnIncorrect.round2}/30`);
      console.log(` - Avg App Score on Incorrect:  Round 1 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.avgAppScoreOnIncorrect.round1}/30 -> Round 2 = ${comparisonMetrics.problemAudits.problem1_incorrectRulesInflation.avgAppScoreOnIncorrect.round2}/30`);

      console.log(`\nProblem 2: Correct Conclusions Receiving Zero`);
      console.log(` - CORRECT_ZERO_CONCLUSION Flags: Round 1 = ${comparisonMetrics.problemAudits.problem2_correctConclusionsZeroed.correctZeroConclusionFlags.round1} -> Round 2 = ${comparisonMetrics.problemAudits.problem2_correctConclusionsZeroed.correctZeroConclusionFlags.round2}`);
      console.log(` - Avg Conclusion Score on Correct: Round 1 = ${comparisonMetrics.problemAudits.problem2_correctConclusionsZeroed.avgConclusionScoreOnCorrect.round1}/10 -> Round 2 = ${comparisonMetrics.problemAudits.problem2_correctConclusionsZeroed.avgConclusionScoreOnCorrect.round2}/10`);

      console.log(`\nProblem 3: Partially Correct Model Discrepancy`);
      console.log(` - LARGE_MODEL_DISCREPANCY Flags (>25% Delta): Round 1 = ${comparisonMetrics.problemAudits.problem3_partiallyCorrectDiscrepancy.largeModelDiscrepancyFlags.round1} -> Round 2 = ${comparisonMetrics.problemAudits.problem3_partiallyCorrectDiscrepancy.largeModelDiscrepancyFlags.round2}`);
      console.log(` - Avg Discrepancy Delta on Partial: Round 1 = ${comparisonMetrics.problemAudits.problem3_partiallyCorrectDiscrepancy.avgDiscrepancyDeltaPartial.round1}% -> Round 2 = ${comparisonMetrics.problemAudits.problem3_partiallyCorrectDiscrepancy.avgDiscrepancyDeltaPartial.round2}%`);
    } catch (e: any) {
      console.warn('Failed to generate baseline comparison:', e.message);
    }
  }
}

main()
  .catch((err) => {
    console.error('Validation harness failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
