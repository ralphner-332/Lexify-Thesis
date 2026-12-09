import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';
import { EvaluationDTO } from '../src/dto/evaluation.dto';

const prisma = new PrismaClient();

async function main() {
  console.log('================================================================');
  console.log('LEXIFY FRONTEND FEEDBACK PRESENTATION REGRESSION VERIFICATION');
  console.log('================================================================\n');

  let testPassed = 0;
  let testFailed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`[PASS] ${msg}`);
      testPassed++;
    } else {
      console.error(`[FAIL] ${msg}`);
      testFailed++;
    }
  }

  // TEST 1: Student-01 TEST1-Q06 Case Study
  console.log('--- TEST 1: Student-01 TEST1-Q06 Case Study ---');
  const s1 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-01')!;
  const q6 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } }))!;
  const q6EvalsV3 = await prisma.evaluation.findMany({
    where: { sessionId: s1.sessionId, questionId: q6.id, researchVersion: 'V3' },
    orderBy: { modelSlot: 'asc' }
  });

  assert(q6EvalsV3.length === 3, 'Found exactly 3 V3 evaluations for Student-01 Q06');
  const [q6Llama, q6Phi, q6Gemma] = q6EvalsV3;
  assert(q6Llama?.numericalScore === 0.70, `V3 Llama score is 0.70 (got ${q6Llama?.numericalScore})`);
  assert(q6Phi?.numericalScore === 2.75, `V3 Phi score is 2.75 (got ${q6Phi?.numericalScore})`);
  assert(q6Gemma?.numericalScore === 3.50, `V3 Gemma score is 3.50 (got ${q6Gemma?.numericalScore})`);

  // Verify Admin DTO serialization for Q06
  const q6AdminDto = EvaluationDTO.toAdminDTO(q6Llama);
  assert(Array.isArray(q6AdminDto.criterionScores) && q6AdminDto.criterionScores.length === 5, 'Q06 Admin DTO has 5 criterion scores');
  assert(Boolean(q6AdminDto.criterionScores[0].reasoning), 'Q06 Form criterion has reasoning');
  assert(Boolean(q6AdminDto.criterionScores[0].evidence), 'Q06 Form criterion has evidence');
  assert(Boolean(q6AdminDto.criterionScores[0].deficiencies), 'Q06 Form criterion has deficiencies');
  assert(Array.isArray(q6AdminDto.reviewFlags) && q6AdminDto.reviewFlags.includes('LIVE_LOCAL_MODEL'), 'Q06 Admin DTO preserves reviewFlags');

  // Verify Student DTO sanitization for Q06
  const q6StudentDto = EvaluationDTO.toStudentDTO(q6Llama);
  assert(!q6StudentDto.scoringBasis.includes('Meta Llama'), 'Student DTO scoringBasis strips model identifier');
  assert(Array.isArray(q6StudentDto.criterionScores) && q6StudentDto.criterionScores.length === 5, 'Student DTO has 5 criteria');

  // TEST 2: Student-06 TEST1-Q02 and TEST1-Q03
  console.log('\n--- TEST 2: Student-06 TEST1-Q02 & TEST1-Q03 ---');
  const s6 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-06')!;
  const q2 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } }))!;
  const q3 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q03' } }))!;

  const q2EvalsV3 = await prisma.evaluation.findMany({
    where: { sessionId: s6.sessionId, questionId: q2.id, researchVersion: 'V3' },
    orderBy: { modelSlot: 'asc' }
  });
  assert(q2EvalsV3.length === 3, 'Found 3 V3 evaluations for Student-06 Q02');
  assert(q2EvalsV3[0]?.numericalScore === 3.50, `Student-06 Q02 Llama score is 3.50 (got ${q2EvalsV3[0]?.numericalScore})`);
  assert(q2EvalsV3[1]?.numericalScore === 1.00, `Student-06 Q02 Phi score is 1.00 (got ${q2EvalsV3[1]?.numericalScore})`);
  assert(q2EvalsV3[2]?.numericalScore === 2.60, `Student-06 Q02 Gemma score is 2.60 (got ${q2EvalsV3[2]?.numericalScore})`);

  const q3EvalsV3 = await prisma.evaluation.findMany({
    where: { sessionId: s6.sessionId, questionId: q3.id, researchVersion: 'V3' },
    orderBy: { modelSlot: 'asc' }
  });
  assert(q3EvalsV3.length === 3, 'Found 3 V3 evaluations for Student-06 Q03');
  assert(q3EvalsV3[0]?.numericalScore === 0.20, `Student-06 Q03 Llama score is 0.20 (got ${q3EvalsV3[0]?.numericalScore})`);

  // TEST 3: Historical V1 Fallback Handling
  console.log('\n--- TEST 3: Historical V1 Fallback Handling ---');
  const v1Sample = await prisma.evaluation.findFirst({
    where: { researchVersion: 'V1', datasetType: 'OFFICIAL_STUDENT_EVALUATION' }
  });
  assert(Boolean(v1Sample), 'Found official V1 sample');
  const v1AdminDto = EvaluationDTO.toAdminDTO(v1Sample);
  assert(v1AdminDto.researchVersion === 'V1', 'V1 Admin DTO researchVersion is V1');
  assert(v1AdminDto.numericalScore > 0, 'V1 Admin DTO numericalScore is present');
  assert(Array.isArray(v1AdminDto.criterionScores) && v1AdminDto.criterionScores.length === 5, 'V1 Admin DTO has 5 criteria');

  // TEST 4: Student Feedback Viewer Ternary Bug Elimination
  console.log('\n--- TEST 4: Student Feedback Viewer Independence ---');
  // Confirm that whenever both missingElements and areasForImprovement exist, both can be returned
  const evalWithBoth = await prisma.evaluation.findFirst({
    where: {
      researchVersion: 'V2',
      missingElements: { not: '[]' },
      areasForImprovement: { not: '[]' }
    }
  });
  if (evalWithBoth) {
    const studentFeedback = EvaluationDTO.toStudentDTO(evalWithBoth);
    assert(studentFeedback.missingElements.length > 0, `Sample has missingElements (${studentFeedback.missingElements.length})`);
    assert(studentFeedback.areasForImprovement.length > 0, `Sample has areasForImprovement (${studentFeedback.areasForImprovement.length})`);
    assert(studentFeedback.missingElements.length > 0 && studentFeedback.areasForImprovement.length > 0,
      'Both missingElements AND areasForImprovement are concurrently available in DTO for independent frontend rendering'
    );
  }

  // Summary
  console.log('\n================================================================');
  console.log(`REGRESSION RESULTS: ${testPassed} Passed, ${testFailed} Failed`);
  console.log('================================================================');

  if (testFailed > 0) {
    process.exit(1);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
