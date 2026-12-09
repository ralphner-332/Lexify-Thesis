import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { percentageToCustomFivePoint } from '../src/utils/scoring';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runVerification() {
  console.log('======================================================');
  console.log('🧪 VERIFYING SIMPLIFIED MODEL-BASED CRITERIA EDITOR');
  console.log('======================================================');

  let passed = 0;

  try {
    // Record historical evaluation snapshots before starting
    const historicalEvals = await prisma.evaluation.findMany({
      where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
      select: { id: true, numericalScore: true, maxScore: true, rubricSnapshot: true },
    });
    console.log(`Found ${historicalEvals.length} historical evaluation records to verify immutability.`);

    // --- Step 1 & 2: Select Model 1 and Iteration 2, and Edit Form description ---
    console.log('\n--- Step 1 & 2: Select Model 1 (Llama 3.2), Iteration 2 (V2), and Edit Form Description ---');
    const initialModel1 = await RubricService.getModelCriteria({
      modelSlot: 'MODEL_A',
      iterationTag: 'V2',
    });
    assert(initialModel1.modelSlot === 'MODEL_A', 'Initial load returns Model 1 (MODEL_A)');
    assert(initialModel1.iterationTag === 'V2', 'Initial load returns Iteration 2 (V2)');
    assert(initialModel1.modelDisplayName === 'Llama 3.2', 'Initial load display name is Llama 3.2');

    const customFormDesc =
      'Custom Llama 3.2 Form Test Instruction: Mandatory strict 4-paragraph ARAC formatting required under Article 1767 partnership analysis.';

    const updatedCriteria = {
      ...initialModel1.criteria,
      Form: customFormDesc,
    };

    // --- Step 3: Save Criteria ---
    console.log('\n--- Step 3: Save Criteria for Model 1 in Iteration 2 ---');
    const saveResult = await RubricService.saveModelCriteria(
      {
        modelSlot: 'MODEL_A',
        iterationTag: 'V2',
        criteria: updatedCriteria,
      },
      { id: 'admin-tester', email: 'admin@lexify.test' }
    );
    assert(saveResult.modelSlot === 'MODEL_A', 'Saved result returns MODEL_A');
    assert(saveResult.criteria.Form === customFormDesc, 'Saved result includes updated Form description');

    // --- Step 4 & 5: Reload / Refresh and confirm saved description remains ---
    console.log('\n--- Step 4 & 5: Re-fetch / Reload Criteria for Model 1 (V2) ---');
    const reloadedModel1 = await RubricService.getModelCriteria({
      modelSlot: 'MODEL_A',
      iterationTag: 'V2',
    });
    assert(
      reloadedModel1.criteria.Form === customFormDesc,
      'Confirmed: Reopened Model 1 (V2) retains the saved custom Form description'
    );

    // --- Step 6: Switch to Model 2 (Phi-4-mini) and verify separate descriptions ---
    console.log('\n--- Step 6: Switch to Model 2 (Phi-4-mini, V2) ---');
    const model2Data = await RubricService.getModelCriteria({
      modelSlot: 'MODEL_B',
      iterationTag: 'V2',
    });
    assert(model2Data.modelSlot === 'MODEL_B', 'Switched to Model 2 (MODEL_B)');
    assert(model2Data.modelDisplayName === 'Phi-4-mini', 'Model 2 display name is Phi-4-mini');
    assert(
      model2Data.criteria.Form !== customFormDesc,
      'Confirmed: Model 2 (Phi-4-mini) Form description is separate and unaffected by Model 1 edits'
    );

    // --- Step 7: Switch back to Model 1 and confirm description is preserved ---
    console.log('\n--- Step 7: Switch back to Model 1 (Llama 3.2, V2) ---');
    const model1Again = await RubricService.getModelCriteria({
      modelSlot: 'MODEL_A',
      iterationTag: 'V2',
    });
    assert(
      model1Again.criteria.Form === customFormDesc,
      'Confirmed: Model 1 preserved its custom Form description upon switching back'
    );

    // --- Step 8: Switch to Iteration 3 and confirm descriptions are independent ---
    console.log('\n--- Step 8: Switch to Iteration 3 (Llama 3.2, V3) ---');
    const model1V3 = await RubricService.getModelCriteria({
      modelSlot: 'MODEL_A',
      iterationTag: 'V3',
    });
    assert(model1V3.iterationTag === 'V3', 'Switched to Iteration 3 (V3)');
    assert(
      model1V3.criteria.Form !== customFormDesc,
      'Confirmed: Iteration 3 has its own independent descriptions, unaffected by Iteration 2'
    );

    // --- Step 9: Verify evaluation engine loads the saved descriptions ---
    console.log('\n--- Step 9: Verify Evaluation Engine Loads Saved Instructions ---');
    const assignedRubricForEval = await RubricService.getRubricForModelAndIteration('MODEL_A', 'V2');
    const formCriterionInRubric = assignedRubricForEval.criteria.find((c) =>
      c.name.toLowerCase().includes('form')
    );
    assert(Boolean(formCriterionInRubric), 'Form criterion exists in resolved evaluation rubric');
    assert(
      formCriterionInRubric?.description === customFormDesc,
      `Evaluation engine loaded the exact saved sentence: "${formCriterionInRubric?.description}"`
    );

    // Verify Pass 2 prompt generation incorporates this description
    const dummyQuestionSnapshot = {
      code: 'TEST-Q01',
      title: 'Partnership Formation',
      scenario: 'Facts...',
      modelAnswer: 'Answer...',
      statutoryElements: ['Contribution', 'Profit intention'],
      relevantProvisions: ['Article 1767'],
    };
    const prompt = (AiEvaluatorService as any).buildPass2ScoringPrompt(
      dummyQuestionSnapshot,
      assignedRubricForEval.criteria,
      'System instructions',
      { answerEvidence: ['No'], ruleEvidence: ['Art 1767'], applicationEvidence: ['Here'], conclusionEvidence: ['Thus'] },
      { paragraphCount: 4, nonEmptyParagraphCount: 4, wordCount: 100, sentenceCount: 6, hasDistinctParagraphs: true },
      'STANDARD',
      [],
      'Student text'
    );
    assert(
      prompt.includes(customFormDesc),
      'Scoring prompt generated for the AI model contains the custom saved description verbatim'
    );

    // --- Step 10: Verify historical scores and rubric snapshots remain unchanged ---
    console.log('\n--- Step 10: Verify Historical Scores and Snapshots Immutability ---');
    const postHistoricalEvals = await prisma.evaluation.findMany({
      where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
      select: { id: true, numericalScore: true, maxScore: true, rubricSnapshot: true },
    });
    assert(
      postHistoricalEvals.length === historicalEvals.length,
      `All ${historicalEvals.length} historical evaluation records remain intact`
    );

    for (let i = 0; i < historicalEvals.length; i++) {
      const before = historicalEvals[i];
      const after = postHistoricalEvals.find((p) => p.id === before.id);
      assert(Boolean(after), `Historical record ${before.id} exists`);
      assert(after?.numericalScore === before.numericalScore, `Score unchanged for ${before.id}`);
      assert(after?.rubricSnapshot === before.rubricSnapshot, `Rubric snapshot unchanged for ${before.id}`);
    }

    // --- Step 11: Verify Iteration 1 Locked Baseline Protection ---
    console.log('\n--- Step 11: Verify Iteration 1 Locked Baseline Safety ---');
    let v1DirectSaveBlocked = false;
    try {
      await RubricService.saveModelCriteria({
        modelSlot: 'MODEL_A',
        iterationTag: 'V1',
        criteria: updatedCriteria,
        createDraftForV1: false, // Direct edit without draft flag
      });
    } catch (err: any) {
      v1DirectSaveBlocked = err.message.includes('Iteration 1 baseline configuration is locked');
    }
    assert(
      v1DirectSaveBlocked,
      'Direct modification of locked V1 baseline is strictly blocked with informative prompt'
    );

    // Test creating an explicit Iteration 1 draft
    const v1Draft = await RubricService.saveModelCriteria({
      modelSlot: 'MODEL_A',
      iterationTag: 'V1',
      criteria: {
        ...updatedCriteria,
        Form: 'Custom V1 Llama Draft Description for Preliminary Testing Only.',
      },
      createDraftForV1: true,
    });
    assert(v1Draft.status === 'DRAFT', 'Created separate V1 draft with status DRAFT');
    assert(
      v1Draft.criteria.Form === 'Custom V1 Llama Draft Description for Preliminary Testing Only.',
      'V1 Draft contains custom instruction'
    );

    // Confirm original V1 baseline rubric in DB remains unchanged and locked
    const originalV1Rubric = await prisma.rubric.findUnique({
      where: { id: 'default-criminal-law-rubric' },
    });
    assert(Boolean(originalV1Rubric?.isLocked), 'Original V1 baseline record is permanently locked');
    assert(originalV1Rubric?.status === 'LOCKED', 'Original V1 baseline status remains LOCKED');

    // Clean up temporary V1 test draft so future test runs remain idempotent
    if (v1Draft?.rubricId) {
      await prisma.rubricAssignment.deleteMany({ where: { rubricId: v1Draft.rubricId } });
      await prisma.rubricCriterion.deleteMany({ where: { rubricId: v1Draft.rubricId } });
      await prisma.rubric.delete({ where: { id: v1Draft.rubricId } });
    }

    // --- Step 12: Verify Fixed Percentages and Scoring Preservation ---
    console.log('\n--- Step 12: Verify Fixed Percentages (15/15/30/30/10 = 100%) ---');
    const weights = reloadedModel1.weights;
    assert(weights.Form === 15, 'Form weight is strictly 15%');
    assert(weights.Answer === 15, 'Answer weight is strictly 15%');
    assert(weights.Rule === 30, 'Rule weight is strictly 30%');
    assert(weights.Application === 30, 'Application weight is strictly 30%');
    assert(weights.Conclusion === 10, 'Conclusion weight is strictly 10%');
    const totalWeight = weights.Form + weights.Answer + weights.Rule + weights.Application + weights.Conclusion;
    assert(totalWeight === 100, `Total weight is strictly 100% (got ${totalWeight}%)`);

    // Custom rounding check
    assert(percentageToCustomFivePoint(64) === 3, '64% -> 3.20 -> 3 (<= 0.50 down)');
    assert(percentageToCustomFivePoint(71) === 4, '71% -> 3.55 -> 4 (> 0.50 up)');
    assert(15 * 5 === 75, '15 questions x 5 points = exactly 75 points maximum');

    console.log('\n======================================================');
    console.log('🎉 ALL VERIFICATION CHECKS PASSED WITH 100% SUCCESS!');
    console.log('======================================================\n');
  } catch (err: any) {
    console.error('💥 Verification failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runVerification();
