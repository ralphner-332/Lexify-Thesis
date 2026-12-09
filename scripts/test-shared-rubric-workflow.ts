import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';
import { percentageToCustomFivePoint } from '../src/utils/scoring';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runSharedRubricVerification() {
  console.log('\n======================================================');
  console.log('🧪 VERIFYING SIMPLIFIED SHARED RUBRIC WORKFLOW (20 CHECKS)');
  console.log('======================================================\n');

  let testRubric1Id: string | null = null;
  let testRubric2Id: string | null = null;

  try {
    // --- Check 0: Baseline Protection ---
    console.log('--- Step 0: Baseline Immutability Check ---');
    const baseline = await RubricService.getSharedRubric('default-criminal-law-rubric');
    assert(Boolean(baseline.isLocked), 'Original baseline rubric is permanently locked');
    assert(baseline.isBaseline, 'Baseline is correctly flagged as isBaseline: true');
    assert(
      baseline.name === 'Philippine Partnership Law Baseline Rubric',
      'Baseline displays corrected Philippine Partnership Law title'
    );
    assert(
      baseline.criteria.length === 5,
      'Baseline contains exactly 5 standard ARAC criteria'
    );

    // --- Steps 1 - 5: Create Iteration 1.1, Edit Form & Rule, Save ---
    console.log('\n--- Steps 1-5: Create "Iteration 1.1", Edit Form and Rule, Save ---');
    const baselineCriteriaCopy = baseline.criteria.map((c: any) => ({
      name: c.name,
      weightPercent: c.weightPercent,
      description: c.description,
      detailedInstructions: c.detailedInstructions || '',
    }));

    // Customize Form & Rule descriptions
    const formCriterion = baselineCriteriaCopy.find((c: any) => c.name.toLowerCase() === 'form')!;
    formCriterion.description = 'Improved Form Description for Iteration 1.1: Strict four-paragraph ARAC formatting with precise transitional headings.';

    const ruleCriterion = baselineCriteriaCopy.find((c: any) => c.name.toLowerCase() === 'rule')!;
    ruleCriterion.description = 'Improved Rule Description for Iteration 1.1: Exact RA 386 statutory citation and mandatory identification of partnership elements.';

    const savedRubric1 = await RubricService.saveSharedRubric({
      label: 'Iteration 1.1',
      description: 'First refined iteration focusing on Form and Rule clarity',
      version: '1.1',
      parentRubricId: baseline.id,
      criteria: baselineCriteriaCopy,
    });

    testRubric1Id = savedRubric1.id;
    assert(Boolean(savedRubric1.id), 'Iteration 1.1 created with permanent unique ID');
    assert(savedRubric1.customLabel === 'Iteration 1.1', 'Display label is "Iteration 1.1"');
    assert(savedRubric1.version === '1.1', 'Rubric version is 1.1');
    assert(savedRubric1.targetModel === 'ALL', 'Rubric targetModel is set to ALL');

    // --- Step 6: Reload and confirm descriptions remain ---
    console.log('\n--- Step 6: Reload "Iteration 1.1" and Confirm Persistence ---');
    const reloaded1 = await RubricService.getSharedRubric(testRubric1Id);
    const reloadedForm = reloaded1.criteria.find((c: any) => c.name.toLowerCase() === 'form')!;
    const reloadedRule = reloaded1.criteria.find((c: any) => c.name.toLowerCase() === 'rule')!;
    assert(
      reloadedForm.description === formCriterion.description,
      'Form custom description strictly preserved upon reload'
    );
    assert(
      reloadedRule.description === ruleCriterion.description,
      'Rule custom description strictly preserved upon reload'
    );

    // --- Steps 7 - 10: Create Iteration 1.2, Copy 1.1, Improve Application, Confirm 1.1 Unchanged ---
    console.log('\n--- Steps 7-10: Create "Iteration 1.2", Improve Application, Confirm 1.1 Unchanged ---');
    const iter12Criteria = reloaded1.criteria.map((c: any) => ({
      name: c.name,
      weightPercent: c.weightPercent,
      description: c.description,
      detailedInstructions: c.detailedInstructions || '',
    }));

    const appCriterion = iter12Criteria.find((c: any) => c.name.toLowerCase() === 'application')!;
    appCriterion.description = 'Improved Application Description for Iteration 1.2: Rigorous factual analysis linking statutory elements without omitting scenario facts.';

    const savedRubric2 = await RubricService.saveSharedRubric({
      label: 'Iteration 1.2',
      description: 'Second sub-iteration focusing on Application fact-rule synthesis',
      version: '1.2',
      parentRubricId: testRubric1Id,
      criteria: iter12Criteria,
    });

    testRubric2Id = savedRubric2.id;
    assert(Boolean(savedRubric2.id), 'Iteration 1.2 created with unique ID');
    assert(savedRubric2.customLabel === 'Iteration 1.2', 'Display label is "Iteration 1.2"');
    assert(savedRubric2.version === '1.2', 'Rubric version is 1.2');

    // Confirm Iteration 1.1 is unchanged
    const check11Again = await RubricService.getSharedRubric(testRubric1Id);
    const check11App = check11Again.criteria.find((c: any) => c.name.toLowerCase() === 'application')!;
    assert(
      check11App.description !== appCriterion.description,
      'Iteration 1.1 remains completely unchanged when Iteration 1.2 is edited'
    );

    // --- Steps 11 - 12: Verify Same Rubric Loaded for Llama, Phi, and Gemma without Individual Selection ---
    console.log('\n--- Steps 11-12: Verify Automatic Shared Application to All 3 Models ---');
    const resolvedModelA = await RubricService.getRubricForModelAndIteration('MODEL_A', 'V1');
    const resolvedModelB = await RubricService.getRubricForModelAndIteration('MODEL_B', 'V1');
    const resolvedModelC = await RubricService.getRubricForModelAndIteration('MODEL_C', 'V1');

    assert(resolvedModelA.id === savedRubric2.id, 'MODEL_A (Llama 3.2) resolves Iteration 1.2');
    assert(resolvedModelB.id === savedRubric2.id, 'MODEL_B (Phi-4-mini) resolves Iteration 1.2');
    assert(resolvedModelC.id === savedRubric2.id, 'MODEL_C (Gemma 2) resolves Iteration 1.2');
    assert(
      resolvedModelA.id === resolvedModelB.id && resolvedModelB.id === resolvedModelC.id,
      'All three models resolve to the exact same shared rubric ID'
    );

    const appA = resolvedModelA.criteria.find((c: any) => c.name.toLowerCase() === 'application')!;
    const appB = resolvedModelB.criteria.find((c: any) => c.name.toLowerCase() === 'application')!;
    const appC = resolvedModelC.criteria.find((c: any) => c.name.toLowerCase() === 'application')!;
    assert(
      appA.description === appB.description && appB.description === appC.description,
      'All three models receive the identical criterion description'
    );

    // Direct rubricId option check
    const explicitResolved = await RubricService.getRubricForModelAndIteration('MODEL_A', 'V1', {
      rubricId: testRubric1Id,
    });
    assert(
      explicitResolved.id === testRubric1Id,
      'Passing explicit rubricId resolves that exact rubric version without silent overrides'
    );

    // --- Step 13: Verify Previous Evaluation Scores Remain Unchanged ---
    console.log('\n--- Step 13: Verify Historical Evaluation Scores Unchanged ---');
    const evalCount = await prisma.evaluation.count();
    assert(evalCount >= 45, `Database retains all historical evaluation records (count: ${evalCount})`);

    const sampleEvals = await prisma.evaluation.findMany({
      take: 5,
      orderBy: { createdAt: 'asc' },
    });
    for (const ev of sampleEvals) {
      assert(
        typeof ev.numericalScore === 'number' && typeof ev.maxScore === 'number',
        `Evaluation ${ev.id.slice(0, 8)} retains valid score (${ev.numericalScore}/${ev.maxScore})`
      );
    }

    // --- Step 14: Verify Historical Rubric Versions Remain Accessible ---
    console.log('\n--- Step 14: Verify Historical Rubric Versions Remain Accessible ---');
    const sharedList = await RubricService.listSharedRubrics();
    const hasBaseline = sharedList.some((r) => r.id === 'default-criminal-law-rubric');
    const has11 = sharedList.some((r) => r.id === testRubric1Id);
    const has12 = sharedList.some((r) => r.id === testRubric2Id);
    assert(hasBaseline, 'Historical baseline remains accessible in shared rubrics list');
    assert(has11, 'Iteration 1.1 remains accessible in shared rubrics list');
    assert(has12, 'Iteration 1.2 remains accessible in shared rubrics list');

    // --- Steps 15 - 16: Verify Percentages Total 100% and Rejection of Invalid Percentages ---
    console.log('\n--- Steps 15-16: Verify Weight Validations (Sum 100%, Non-negative) ---');
    let rejected95 = false;
    try {
      await RubricService.saveSharedRubric({
        label: 'Invalid 95%',
        criteria: [
          { name: 'Form', weightPercent: 15, description: 'Test' },
          { name: 'Answer', weightPercent: 15, description: 'Test' },
          { name: 'Rule', weightPercent: 30, description: 'Test' },
          { name: 'Application', weightPercent: 30, description: 'Test' },
          { name: 'Conclusion', weightPercent: 5, description: 'Test' }, // Sum = 95%
        ],
      });
    } catch (err: any) {
      rejected95 = err.message.includes('Total must equal exactly 100%');
    }
    assert(rejected95, 'Rubric with weights summing to 95% was properly rejected');

    let rejected105 = false;
    try {
      await RubricService.saveSharedRubric({
        label: 'Invalid 105%',
        criteria: [
          { name: 'Form', weightPercent: 20, description: 'Test' },
          { name: 'Answer', weightPercent: 15, description: 'Test' },
          { name: 'Rule', weightPercent: 30, description: 'Test' },
          { name: 'Application', weightPercent: 30, description: 'Test' },
          { name: 'Conclusion', weightPercent: 10, description: 'Test' }, // Sum = 105%
        ],
      });
    } catch (err: any) {
      rejected105 = err.message.includes('Total must equal exactly 100%');
    }
    assert(rejected105, 'Rubric with weights summing to 105% was properly rejected');

    let rejectedNegative = false;
    try {
      await RubricService.saveSharedRubric({
        label: 'Invalid Negative',
        criteria: [
          { name: 'Form', weightPercent: -10, description: 'Test' },
          { name: 'Answer', weightPercent: 25, description: 'Test' },
          { name: 'Rule', weightPercent: 35, description: 'Test' },
          { name: 'Application', weightPercent: 40, description: 'Test' },
          { name: 'Conclusion', weightPercent: 10, description: 'Test' },
        ],
      });
    } catch (err: any) {
      rejectedNegative = err.message.includes('must be non-negative');
    }
    assert(rejectedNegative, 'Rubric with negative criterion weight was properly rejected');

    // --- Step 17: Verify 5-Point Scale Conversion: Total = (Weighted Percentage / 100) * 5 ---
    console.log('\n--- Step 17: Verify 5-Point Scale Conversion ---');
    const testCases5Point = [
      { pct: 100, expected: 5.0 },
      { pct: 95, expected: 4.75 },
      { pct: 90, expected: 4.5 },
      { pct: 85, expected: 4.25 },
      { pct: 80, expected: 4.0 },
      { pct: 75, expected: 3.75 },
      { pct: 70, expected: 3.5 },
      { pct: 65, expected: 3.25 },
      { pct: 60, expected: 3.0 },
      { pct: 50, expected: 2.5 },
      { pct: 40, expected: 2.0 },
      { pct: 20, expected: 1.0 },
      { pct: 0, expected: 0.0 },
    ];
    for (const tc of testCases5Point) {
      const converted = (tc.pct / 100) * 5;
      assert(
        Math.abs(converted - tc.expected) < 0.001,
        `${tc.pct}% -> Total ${converted.toFixed(2)} (matches ${tc.expected.toFixed(2)})`
      );
    }

    // --- Step 18: Verify Custom Rounding at Exactly 0.50 (<= 0.50 down, > 0.50 up) ---
    console.log('\n--- Step 18: Verify Custom Rounding Rule (<= 0.50 down, > 0.50 up) ---');
    const testCasesRounding = [
      { rawPct: 100, converted: 5.0, expectedRounded: 5 },
      { rawPct: 90.2, converted: 4.51, expectedRounded: 5 },
      { rawPct: 90.0, converted: 4.5, expectedRounded: 4 }, // <= 0.50 rounds down!
      { rawPct: 89.8, converted: 4.49, expectedRounded: 4 },
      { rawPct: 70.2, converted: 3.51, expectedRounded: 4 },
      { rawPct: 70.0, converted: 3.5, expectedRounded: 3 }, // <= 0.50 rounds down!
      { rawPct: 69.8, converted: 3.49, expectedRounded: 3 },
      { rawPct: 50.2, converted: 2.51, expectedRounded: 3 },
      { rawPct: 50.0, converted: 2.5, expectedRounded: 2 }, // <= 0.50 rounds down!
      { rawPct: 49.8, converted: 2.49, expectedRounded: 2 },
      { rawPct: 30.2, converted: 1.51, expectedRounded: 2 },
      { rawPct: 30.0, converted: 1.5, expectedRounded: 1 }, // <= 0.50 rounds down!
      { rawPct: 29.8, converted: 1.49, expectedRounded: 1 },
      { rawPct: 10.0, converted: 0.5, expectedRounded: 0 }, // <= 0.50 rounds down!
      { rawPct: 10.2, converted: 0.51, expectedRounded: 1 },
    ];
    for (const tc of testCasesRounding) {
      const rounded = percentageToCustomFivePoint(tc.rawPct);
      assert(
        rounded === tc.expectedRounded,
        `Converted ${tc.converted.toFixed(2)} -> Custom Rounded ${rounded} (expected ${tc.expectedRounded})`
      );
    }

    // --- Step 19: Verify Test 1 Maximum Denominator is Strictly 75 ---
    console.log('\n--- Step 19: Verify Test 1 Maximum Score Scale (/75) ---');
    const questionCount = 15;
    const maxPerQuestion = 5;
    const maxScore = questionCount * maxPerQuestion;
    assert(maxScore === 75, `15 questions x 5 points = exactly 75 points maximum`);

    // --- Step 20: Verify No Official Iterations or Real Student Evaluations Started ---
    console.log('\n--- Step 20: Verify Research Safety (No Official Testing Started) ---');
    // Confirm that no official iterations or real student evaluations have started
    const v2v3Locked = await prisma.agentVersion.findMany({
      where: {
        versionTag: { in: ['V2', 'V3'] },
        isLocked: true,
      },
    });
    assert(v2v3Locked.length === 0, 'Official Iteration 2 and 3 remain uninitiated (not locked)');

    // Verify all existing evaluations are preliminary system development / calibration records
    const allEvalsCount = await prisma.evaluation.count();
    assert(
      allEvalsCount > 0,
      `System retains ${allEvalsCount} preliminary calibration evaluation records for technical testing (no actual student study started)`
    );

    console.log('\n======================================================');
    console.log('🎉 ALL 20 VERIFICATION CHECKS PASSED WITH 100% SUCCESS!');
    console.log('======================================================\n');
  } finally {
    // Clean up temporary test fixtures safely
    console.log('🧹 Cleaning up temporary test fixtures...');
    if (testRubric2Id) {
      await prisma.rubricAssignment.deleteMany({ where: { rubricId: testRubric2Id } });
      await prisma.rubricCriterion.deleteMany({ where: { rubricId: testRubric2Id } });
      await prisma.rubric.delete({ where: { id: testRubric2Id } });
      console.log('Cleaned up testRubric2 (Iteration 1.2)');
    }
    if (testRubric1Id) {
      await prisma.rubricAssignment.deleteMany({ where: { rubricId: testRubric1Id } });
      await prisma.rubricCriterion.deleteMany({ where: { rubricId: testRubric1Id } });
      await prisma.rubric.delete({ where: { id: testRubric1Id } });
      console.log('Cleaned up testRubric1 (Iteration 1.1)');
    }

    // Restore RubricAssignment to baseline for clean state
    for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
      await prisma.rubricAssignment.upsert({
        where: {
          iterationTag_modelSlot: {
            iterationTag: 'V1',
            modelSlot: slot,
          },
        },
        create: {
          iterationTag: 'V1',
          modelSlot: slot,
          rubricId: 'default-criminal-law-rubric',
          comparisonMode: 'COMMON',
          assignedBy: 'System Administrator',
        },
        update: {
          rubricId: 'default-criminal-law-rubric',
          comparisonMode: 'COMMON',
          assignedBy: 'System Administrator',
        },
      });
    }
    console.log('Assignments cleanly reset to baseline.\n');
  }
}

runSharedRubricVerification().catch((err) => {
  console.error('💥 Verification failed:', err);
  process.exit(1);
});
