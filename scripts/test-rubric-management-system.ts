/**
 * Automated Verification Script for Lexify Rubric Management System
 * Tests all 15 verification criteria from Task 11:
 * 1. Create valid 5-criterion ARAC rubric (sum = 100%)
 * 2. Reject weights sum = 95%
 * 3. Reject weights sum = 105%
 * 4. Reject negative weight
 * 5. Create 3-criterion experimental rubric (flagged as experimental)
 * 6. Experimental rubric blocked from official assignment without research approval
 * 7. Grant research approval -> assignment permitted
 * 8. Duplicate existing rubric (DRAFT status, parentRubricId linked, version updated)
 * 9. Edit draft rubric -> saved, config hash updated
 * 10. Attempt to edit locked rubric -> rejected
 * 11. Assign approved rubrics to all 3 models in Iteration V2
 * 12. Pre-evaluation assignment validation passes and identifies comparison mode
 * 13. Scoring calculation: raw 64.00% -> Total 3.20/5 -> Rounded 3/5 -> Test 1 sum 45/75
 * 14. Custom rounding: 70.00% (3.50) -> 3 (down) vs 70.20% (3.51) -> 4 (up)
 * 15. Non-destructive regrading creates new linked record, preserves original, locks target rubric
 */

import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';
import {
  validateRubricWeights,
  percentageToCustomFivePoint,
  percentageToFivePoint,
} from '../src/utils/scoring';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runTests() {
  console.log('\n======================================================');
  console.log('🧪 RUNNING RUBRIC MANAGEMENT SYSTEM VERIFICATION');
  console.log('======================================================\n');

  const testSuffix = Date.now().toString().slice(-6);
  const createdRubricIds: string[] = [];
  const createdEvaluationIds: string[] = [];

  // Test 1: Valid 5-criterion ARAC rubric
  console.log('--- Test 1: Create 5-criterion rubric profile with valid weights (15, 15, 30, 30, 10) ---');
  const validRubric = await RubricService.createRubric({
    name: `Test Partnership Rubric ${testSuffix}`,
    description: 'Test rubric for verification plan',
    targetModel: 'MODEL_A',
    targetIteration: 'V2',
    status: 'DRAFT',
    category: 'TEST_FIXTURE',
    criteria: [
      { name: 'Form', description: 'ARAC form', weightPercent: 15 },
      { name: 'Answer', description: 'Threshold stance', weightPercent: 15 },
      { name: 'Rule', description: 'Statutory basis', weightPercent: 30 },
      { name: 'Application', description: 'Fact synthesis', weightPercent: 30 },
      { name: 'Conclusion', description: 'Final outcome', weightPercent: 10 },
    ],
  });
  createdRubricIds.push(validRubric.id);

  assert(Boolean(validRubric?.id), 'Rubric created successfully with ID');
  const sumWeights = validRubric.criteria.reduce((s, c) => s + c.weightPercent, 0);
  assert(Math.abs(sumWeights - 100) < 0.001, `Total weight equals exactly 100% (got ${sumWeights}%)`);
  assert(validRubric.isExperimental === false, 'Standard 5-criterion ARAC is not experimental');
  assert(validRubric.status === 'DRAFT', 'Initial status is DRAFT');

  // Test 2: Reject weights sum = 95%
  console.log('\n--- Test 2: Reject rubric where weights sum to 95% ---');
  let rejected95 = false;
  try {
    await RubricService.createRubric({
      name: `Invalid 95 Rubric ${testSuffix}`,
      description: 'Sum 95%',
      targetModel: 'ALL',
      targetIteration: 'V2',
      criteria: [
        { name: 'Form', description: 'Form', weightPercent: 15 },
        { name: 'Answer', description: 'Answer', weightPercent: 15 },
        { name: 'Rule', description: 'Rule', weightPercent: 30 },
        { name: 'Application', description: 'Application', weightPercent: 25 }, // 95% total
        { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 },
      ],
    });
  } catch (err: any) {
    rejected95 = true;
    assert(err.message.includes('100%'), `Rejected 95% total with message: "${err.message}"`);
  }
  assert(rejected95, 'Rubric with weights summing to 95% was properly rejected');

  // Test 3: Reject weights sum = 105%
  console.log('\n--- Test 3: Reject rubric where weights sum to 105% ---');
  let rejected105 = false;
  try {
    await RubricService.createRubric({
      name: `Invalid 105 Rubric ${testSuffix}`,
      description: 'Sum 105%',
      targetModel: 'ALL',
      targetIteration: 'V2',
      criteria: [
        { name: 'Form', description: 'Form', weightPercent: 20 },
        { name: 'Answer', description: 'Answer', weightPercent: 15 },
        { name: 'Rule', description: 'Rule', weightPercent: 30 },
        { name: 'Application', description: 'Application', weightPercent: 30 },
        { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 },
      ],
    });
  } catch (err: any) {
    rejected105 = true;
    assert(err.message.includes('100%'), `Rejected 105% total with message: "${err.message}"`);
  }
  assert(rejected105, 'Rubric with weights summing to 105% was properly rejected');

  // Test 4: Reject negative weight
  console.log('\n--- Test 4: Reject rubric with negative weight ---');
  let rejectedNegative = false;
  try {
    await RubricService.createRubric({
      name: `Invalid Negative Rubric ${testSuffix}`,
      description: 'Negative weight',
      targetModel: 'ALL',
      targetIteration: 'V2',
      criteria: [
        { name: 'Form', description: 'Form', weightPercent: -10 },
        { name: 'Answer', description: 'Answer', weightPercent: 20 },
        { name: 'Rule', description: 'Rule', weightPercent: 40 },
        { name: 'Application', description: 'Application', weightPercent: 40 },
        { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 },
      ],
    });
  } catch (err: any) {
    rejectedNegative = true;
    assert(err.message.includes('non-negative'), `Rejected negative weight with message: "${err.message}"`);
  }
  assert(rejectedNegative, 'Rubric with negative weight was properly rejected');

  // Test 5: 3-criterion experimental rubric
  console.log('\n--- Test 5: Create 3-criterion experimental rubric (sum 100%) ---');
  const expRubric = await RubricService.createRubric({
    name: `Experimental 3-Criterion Rubric ${testSuffix}`,
    description: '3-criterion experimental set',
    targetModel: 'MODEL_B',
    targetIteration: 'V2',
    status: 'DRAFT',
    category: 'TEST_FIXTURE',
    criteria: [
      { name: 'Legal Doctrine', description: 'Rules and definitions', weightPercent: 40 },
      { name: 'Fact Application', description: 'Synthesizing scenario', weightPercent: 40 },
      { name: 'Final Disposition', description: 'Conclusion', weightPercent: 20 },
    ],
  });
  createdRubricIds.push(expRubric.id);

  assert(Boolean(expRubric?.id), 'Experimental rubric created');
  assert(expRubric.criteria.length === 3, 'Rubric has exactly 3 criteria');
  assert(Boolean(expRubric.isExperimental), 'Rubric is automatically flagged as isExperimental: true');

  // Approve experimental rubric
  await RubricService.approveRubric(expRubric.id);

  // Test 6: Experimental rubric cannot be assigned without research approval
  console.log('\n--- Test 6: Verify experimental rubric assignment is blocked without research approval ---');
  let blockedAssignment = false;
  try {
    await RubricService.saveAssignment({
      iterationTag: 'V2',
      modelSlot: 'MODEL_B',
      rubricId: expRubric.id,
    });
  } catch (err: any) {
    blockedAssignment = true;
    assert(
      err.message.includes('Explicit research approval is required'),
      `Assignment blocked with expected message: "${err.message}"`
    );
  }
  assert(blockedAssignment, 'Experimental rubric assignment blocked without explicit research approval');

  // Test 7: Grant research approval -> assignment permitted
  console.log('\n--- Test 7: Grant research approval to experimental rubric and assign ---');
  await RubricService.setResearchApproval(expRubric.id, true);
  const assignedExp = await RubricService.saveAssignment({
    iterationTag: 'V2',
    modelSlot: 'MODEL_B',
    rubricId: expRubric.id,
  });
  assert(Boolean(assignedExp?.id), 'Experimental rubric successfully assigned after research approval');

  // Test 8: Duplicate rubric profile
  console.log('\n--- Test 8: Duplicate existing rubric profile ---');
  const duplicated = await RubricService.duplicateRubric(validRubric.id, {
    targetModel: 'MODEL_C',
    targetIteration: 'V2',
    version: 'v2.0-gemma-draft',
    changeJustification: 'Customized for Gemma 2 2B testing',
  });
  createdRubricIds.push(duplicated.id);
  assert(duplicated.status === 'DRAFT', 'Duplicated rubric has status DRAFT');
  assert(duplicated.parentRubricId === validRubric.id, 'parentRubricId links back to source rubric');
  assert(duplicated.targetModel === 'MODEL_C', 'Target model updated to MODEL_C');
  assert(duplicated.criteria.length === 5, 'All 5 criteria duplicated');

  // Test 9: Edit draft rubric -> updates config hash
  console.log('\n--- Test 9: Edit draft rubric and verify config hash updates ---');
  const initialHash = duplicated.configHash;
  const edited = await RubricService.updateRubric(duplicated.id, {
    name: `Gemma 2 Refined Rubric ${testSuffix}`,
    criteria: [
      { name: 'Form', description: 'Updated form description', weightPercent: 10 },
      { name: 'Answer', description: 'Updated answer', weightPercent: 20 },
      { name: 'Rule', description: 'Updated rule', weightPercent: 30 },
      { name: 'Application', description: 'Updated application', weightPercent: 30 },
      { name: 'Conclusion', description: 'Updated conclusion', weightPercent: 10 },
    ],
  });
  assert(Boolean(edited), 'Draft rubric updated successfully');
  assert(edited!.configHash !== initialHash, `Config hash changed from ${initialHash} to ${edited!.configHash}`);
  assert(edited!.criteria.find((c) => c.name === 'Answer')?.weightPercent === 20, 'Updated criterion weight is 20%');

  // Test 10: Attempt to edit locked rubric -> rejected
  console.log('\n--- Test 10: Attempt to edit a locked rubric ---');
  const lockedRubric = await RubricService.createRubric({
    name: `Locked Rubric ${testSuffix}`,
    description: 'To be locked',
    targetModel: 'MODEL_A',
    targetIteration: 'V2',
    category: 'TEST_FIXTURE',
    criteria: [
      { name: 'Form', description: 'Form', weightPercent: 15 },
      { name: 'Answer', description: 'Answer', weightPercent: 15 },
      { name: 'Rule', description: 'Rule', weightPercent: 30 },
      { name: 'Application', description: 'Application', weightPercent: 30 },
      { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 },
    ],
  });
  createdRubricIds.push(lockedRubric.id);
  await RubricService.approveRubric(lockedRubric.id);
  await RubricService.lockRubric(lockedRubric.id);

  let rejectEditLocked = false;
  try {
    await RubricService.updateRubric(lockedRubric.id, { name: 'Attempted Modify Locked' });
  } catch (err: any) {
    rejectEditLocked = true;
    assert(err.message.includes('locked'), `Edit locked rubric rejected with message: "${err.message}"`);
  }
  assert(rejectEditLocked, 'Editing a locked rubric was properly rejected');

  // Test 11 & 12: Assign approved rubrics and validate pre-inference status
  console.log('\n--- Test 11 & 12: Assign rubrics for V2 and validate pre-evaluation status ---');
  // Assign MODEL_A
  await RubricService.approveRubric(validRubric.id);
  await RubricService.saveAssignment({
    iterationTag: 'V2',
    modelSlot: 'MODEL_A',
    rubricId: validRubric.id,
  });

  // Assign MODEL_C
  await RubricService.approveRubric(edited!.id);
  await RubricService.saveAssignment({
    iterationTag: 'V2',
    modelSlot: 'MODEL_C',
    rubricId: edited!.id,
  });

  const validation = await RubricService.validateEvaluationAssignments('V2');
  assert(validation.isValid === true, 'All 3 models in V2 have valid approved assignments');
  assert(
    validation.comparisonMode === 'MODEL_SPECIFIC_RUBRIC_COMPARISON',
    `Identified comparison mode: ${validation.comparisonMode}`
  );
  assert(validation.warnings.length > 0, 'Generated fairness warning when differing rubrics are assigned');

  // Test 13: Scoring calculation (raw 64.00% -> Total 3.20 -> Rounded 3 -> 15-q sum 45)
  console.log('\n--- Test 13: Test scoring calculation formulas (Task 7) ---');
  const rawPct64 = 64.0;
  const convertedTotal64 = (rawPct64 / 100) * 5;
  const rounded64 = percentageToCustomFivePoint(rawPct64);
  const sum15Questions64 = rounded64 * 15;

  assert(convertedTotal64 === 3.2, `Converted Total = (64.00 / 100) * 5 = ${convertedTotal64}`);
  assert(rounded64 === 3, `Custom Rounded = ${rounded64} (decimal 0.20 <= 0.50 rounds down to 3)`);
  assert(sum15Questions64 === 45, `15-Question Test 1 Sum = 15 * 3 = ${sum15Questions64}/75`);

  // Test 14: Custom rounding thresholds
  console.log('\n--- Test 14: Custom rounding decimal threshold (<= 0.50 down, > 0.50 up) ---');
  // 70.00% -> Total = 3.50 -> Rounded = 3
  const raw70 = 70.0;
  const converted70 = (raw70 / 100) * 5;
  const rounded70 = percentageToCustomFivePoint(raw70);
  assert(converted70 === 3.5, `Converted 70.00% = ${converted70}`);
  assert(rounded70 === 3, `Decimal 0.50 rounds DOWN to ${rounded70}`);

  // 70.20% -> Total = 3.51 -> Rounded = 4
  const raw702 = 70.2;
  const converted702 = (raw702 / 100) * 5;
  const rounded702 = percentageToCustomFivePoint(raw702);
  assert(Math.abs(converted702 - 3.51) < 0.001, `Converted 70.20% = ${converted702.toFixed(2)}`);
  assert(rounded702 === 4, `Decimal 0.51 rounds UP to ${rounded702}`);

  // Test 15: Non-destructive regrading
  console.log('\n--- Test 15: Non-destructive regrading linked to original record ---');
  const question = await prisma.question.findFirst();
  const agentVer = await prisma.agentVersion.findFirst();

  // Create isolated demo session to avoid polluting historical calibration session
  const user = await prisma.user.findFirst();
  const testSession = await prisma.assessmentSession.create({
    data: {
      studentId: user!.id,
      status: 'SUBMITTED',
      questionsSnapshot: '[]',
      isDemo: true,
    },
  });

  const existingEval = await prisma.evaluation.create({
    data: {
      sessionId: testSession.id,
      studentId: testSession.studentId,
      questionId: question!.id,
      agentVersionId: agentVer!.id,
      rubricId: validRubric.id,
      rubricVersion: validRubric.version,
      comparisonMode: 'MODEL_SPECIFIC',
      modelSlot: 'MODEL_A',
      modelFamily: 'Llama',
      exactModelId: 'llama-3.2-3b-instruct',
      questionSnapshot: JSON.stringify({
        code: question!.code,
        title: question!.title,
        scenario: question!.scenario,
        modelAnswer: question!.modelAnswer,
        statutoryElements: JSON.parse(
          question!.statutoryElements && question!.statutoryElements !== '[]'
            ? question!.statutoryElements
            : '["Contribution to common fund", "Intention to divide profits"]'
        ),
        relevantProvisions: JSON.parse(
          question!.relevantProvisions && question!.relevantProvisions !== '[]'
            ? question!.relevantProvisions
            : '["Article 1767", "Article 1769"]'
        ),
        approvalStatus: 'APPROVED',
      }),
      modelConfigSnapshot: JSON.stringify({ modelSlot: 'MODEL_A', temperature: 0.2 }),
      rubricSnapshot: JSON.stringify(validRubric.criteria),
      studentAnswer:
        'Alyssa and Bam did not form a partnership under Article 1767 of the Civil Code because there was no intent to form a partnership or contribute to a common fund.',
      numericalScore: 68.0,
      maxScore: 100.0,
      scoringBasis: 'Initial demo evaluation basis',
      criterionScores: JSON.stringify([]),
      strengths: JSON.stringify([]),
      missingElements: JSON.stringify([]),
      areasForImprovement: JSON.stringify([]),
      confidenceScore: 0.85,
      reviewFlags: JSON.stringify([]),
      isDemo: true,
    },
    include: { rubric: true },
  });

  assert(Boolean(existingEval), 'Found or prepared evaluation record for regrading test');

  if (existingEval) {
    const originalScore = existingEval.numericalScore;
    const regradeResult = await RubricService.regradeSubmission({
      evaluationId: existingEval.id,
      targetRubricId: validRubric.id,
      notes: 'Verification test non-destructive regrade',
      isDemo: true,
    });
    createdEvaluationIds.push(regradeResult.regradedEvaluation.id);

    assert(Boolean(regradeResult.regradedEvaluation.id), 'Regraded evaluation created');
    assert(
      regradeResult.regradedEvaluation.id !== existingEval.id,
      'Regraded evaluation has a distinct unique ID'
    );
    assert(
      regradeResult.regradedEvaluation.regradedFromEvaluationId === existingEval.id,
      `Regraded record links to original ID: ${regradeResult.regradedEvaluation.regradedFromEvaluationId}`
    );

    // Verify original record is completely unchanged in DB
    const originalCheck = await prisma.evaluation.findUnique({
      where: { id: existingEval.id },
    });
    assert(originalCheck?.numericalScore === originalScore, 'Original evaluation numerical score unchanged');
    assert(originalCheck?.rubricId === existingEval.rubricId, 'Original evaluation rubricId unchanged');

    // Verify target rubric was locked now that it has been used in an evaluation
    const targetRubricCheck = await prisma.rubric.findUnique({
      where: { id: validRubric.id },
    });
    assert(targetRubricCheck?.isLocked === true, 'Target rubric automatically locked after being used in evaluation');
  }

  // Clean up all created test entities so no test fixtures persist
  console.log('\n--- Cleanup: Remove Temporary Test Records ---');
  for (const evalId of createdEvaluationIds) {
    await prisma.evaluation.deleteMany({ where: { id: evalId } });
  }
  await prisma.rubricAssignment.deleteMany({
    where: { rubricId: { in: createdRubricIds } },
  });
  for (const rId of createdRubricIds) {
    await prisma.rubricCriterion.deleteMany({ where: { rubricId: rId } });
    await prisma.rubric.deleteMany({ where: { id: rId } });
  }
  console.log('  ✓ Cleaned up temporary test rubrics, criteria, assignments, and test evaluation');

  console.log('\n======================================================');
  console.log('🎉 ALL 15 VERIFICATION CRITERIA PASSED SUCCESSFULLY!');
  console.log('======================================================\n');
}

runTests()
  .catch((e) => {
    console.error('Test execution failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
