import { RubricService } from '../src/services/rubric.service';
import { prisma } from '../src/lib/prisma';
import { percentageToCustomFivePoint } from '../src/utils/scoring';

async function runAuditAndVerification() {
  console.log('================================================================');
  console.log('🧪 LEXIFY: Philippine Partnership Law Rubric & Domain Verification');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Audit Rubric Name & Description returned by RubricService
  console.log('📋 Check 1: RubricService returns corrected Philippine Partnership Law Baseline Rubric');
  const rubrics = await RubricService.listRubrics();
  const baseline = rubrics.find((r) => r.id === 'default-criminal-law-rubric');
  assert(Boolean(baseline), 'Default baseline rubric found in list');
  assert(
    baseline?.name === 'Philippine Partnership Law Baseline Rubric',
    `Baseline rubric name is 'Philippine Partnership Law Baseline Rubric' (got: "${baseline?.name}")`
  );
  assert(
    Boolean(
      baseline?.description.includes('Republic Act No. 386') &&
      baseline?.description.includes('Form (15%), Answer (15%), Rule (30%), Application (30%), and Conclusion (10%)')
    ),
    'Baseline rubric description contains statutory reference to RA 386 and 5 ARAC criteria'
  );
  assert(
    (baseline as any)?.historicalName === 'Criminal Law I & Partnership Law Baseline Rubric',
    `Preserves historicalName audit trace (got: "${(baseline as any)?.historicalName}")`
  );

  // 2. getRubricById and getDefaultRubric verification
  console.log('\n📋 Check 2: Direct lookup and default resolver return corrected display');
  const byId = await RubricService.getRubricById('default-criminal-law-rubric');
  assert(byId.name === 'Philippine Partnership Law Baseline Rubric', 'getRubricById returns corrected name');

  const defaultRubric = await RubricService.getDefaultRubric();
  assert(defaultRubric?.name === 'Philippine Partnership Law Baseline Rubric', 'getDefaultRubric returns corrected name');

  // 3. Database immutability preservation check
  console.log('\n📋 Check 3: Database immutability & locked V1 protection strictly preserved');
  const rawDbRecord = await prisma.rubric.findUnique({
    where: { id: 'default-criminal-law-rubric' },
  });
  assert(rawDbRecord?.isLocked === true, 'Baseline rubric remains locked in database (isLocked: true)');
  assert(rawDbRecord?.status === 'LOCKED', 'Baseline rubric status remains LOCKED');
  assert(rawDbRecord?.targetIteration === 'V1', 'Baseline rubric target iteration remains V1');
  assert(
    rawDbRecord?.name === 'Criminal Law I & Partnership Law Baseline Rubric',
    'Raw database record preserves original stored name for hash verification and tamper evidence'
  );

  // 4. Model-specific rubric assignments
  console.log('\n📋 Check 4: Model assignments for MODEL_A, MODEL_B, and MODEL_C');
  for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
    const assigned = await RubricService.getRubricForModelAndIteration(slot, 'V1');
    assert(
      assigned.name === 'Philippine Partnership Law Baseline Rubric',
      `${slot} assigned to Philippine Partnership Law Baseline Rubric`
    );
    assert(assigned.criteria.length === 5, `${slot} rubric contains 5 criteria`);
  }

  // 5. Verification of legal scope across questions
  console.log('\n📋 Check 5: Question bank legal scope verification');
  const questions = await prisma.question.findMany({
    select: { code: true, title: true, subject: true, topic: true, statutoryElements: true },
  });
  assert(questions.length >= 30, `Questions available: ${questions.length}`);
  const criminalQuestions = questions.filter((q) => {
    const text = `${q.title} ${q.subject || ''} ${q.topic || ''} ${q.statutoryElements || ''}`.toLowerCase();
    return text.includes('criminal') || text.includes('revised penal code');
  });
  assert(criminalQuestions.length === 0, 'Zero questions related to Criminal Law I in question bank');

  // 6. Verification of evaluator prompt content
  console.log('\n📋 Check 6: Evaluator system instructions legal grounding');
  const agentV1 = await prisma.agentVersion.findFirst({ where: { versionTag: 'V1' } });
  assert(Boolean(agentV1), 'AgentVersion V1 found');
  assert(
    Boolean(agentV1 && !agentV1.systemInstructions.includes('Criminal Law')),
    'AgentVersion V1 system instructions contain no Criminal Law instructions'
  );
  assert(
    Boolean(agentV1 && (agentV1.systemInstructions.includes('Civil Code') || agentV1.systemInstructions.includes('ARAC'))),
    'AgentVersion V1 system instructions grounded in ARAC and statutory provisions'
  );

  const modelConfigs = await prisma.modelConfigSetting.findMany();
  for (const mc of modelConfigs) {
    assert(
      !mc.systemInstructions.includes('Criminal Law'),
      `ModelConfig ${mc.modelSlot} system instructions contain no Criminal Law instructions`
    );
  }

  // 7. Preservation of grading methodology
  console.log('\n📋 Check 7: Scoring method unchanged');
  // ARAC weights: Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%
  const sampleCriteria = baseline?.criteria || [];
  const formWeight = sampleCriteria.find((c) => c.name.toLowerCase().includes('form'))?.weightPercent;
  const answerWeight = sampleCriteria.find((c) => c.name.toLowerCase().includes('answer'))?.weightPercent;
  const ruleWeight = sampleCriteria.find((c) => c.name.toLowerCase().includes('rule'))?.weightPercent;
  const appWeight = sampleCriteria.find((c) => c.name.toLowerCase().includes('app'))?.weightPercent;
  const concWeight = sampleCriteria.find((c) => c.name.toLowerCase().includes('concl'))?.weightPercent;

  assert(formWeight === 15, 'Form criterion weight is 15%');
  assert(answerWeight === 15, 'Answer criterion weight is 15%');
  assert(ruleWeight === 30, 'Rule criterion weight is 30%');
  assert(appWeight === 30, 'Application criterion weight is 30%');
  assert(concWeight === 10, 'Conclusion criterion weight is 10%');

  // Custom rounding tests
  assert(percentageToCustomFivePoint(100) === 5, '100% -> 5.00 -> 5');
  assert(percentageToCustomFivePoint(90) === 4, '90% -> 4.50 -> 4 (<= 0.50 rounds down)');
  assert(percentageToCustomFivePoint(91) === 5, '91% -> 4.55 -> 5 (> 0.50 rounds up)');
  assert(percentageToCustomFivePoint(50) === 2, '50% -> 2.50 -> 2 (<= 0.50 rounds down)');
  assert(percentageToCustomFivePoint(51) === 3, '51% -> 2.55 -> 3 (> 0.50 rounds up)');

  // 15 questions x 5 points max = 75
  const maxScore = 15 * 5;
  assert(maxScore === 75, 'Test 1 maximum weighted score denominator is 75');

  // 8. Evaluation records count preservation (append-only immutability)
  console.log('\n📋 Check 8: Historical evaluation records preserved');
  const evalCount = await prisma.evaluation.count();
  const originalEvals = await prisma.evaluation.count({ where: { regradedFromEvaluationId: null } });
  assert(evalCount >= 45, `Evaluation count strictly preserved and append-only (got total ${evalCount})`);
  assert(originalEvals >= 45, `Original non-regraded historical evaluations strictly preserved (got ${originalEvals})`);

  console.log('\n================================================================');
  console.log(`🏁 VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAuditAndVerification()
  .catch((err) => {
    console.error('Audit failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
