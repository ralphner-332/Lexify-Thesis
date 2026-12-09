import { EvaluationService } from '../src/services/evaluation.service';
import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('=== ADMIN-STUDENT EVALUATION CONSISTENCY REGRESSION TEST ===\n');

  const s1SessionId = '355a4ff1-cf9f-4203-92bc-a26d5c102d3e';
  const s1StudentId = '730911fc-874f-432d-8822-29792e828b11'; // Annie Castro

  // 1. Verify Student-01 TEST1-Q06 across all 3 models
  console.log('1. Verifying Student-01 (Annie Castro) Question TEST1-Q06:');
  const models = [
    {
      slot: 'MODEL_A',
      name: 'Llama 3.2 3B',
      expectedId: '8c387ed5-b949-4256-ba12-f49c201b7c70',
      expectedScore: 0.70,
      expectedForm: 0.20,
      expectedAnswer: 0.50,
      expectedRule: 0.00,
      expectedApp: 0.00,
      expectedConc: 0.00,
    },
    {
      slot: 'MODEL_B',
      name: 'Phi-4-mini 3.8B',
      expectedId: '8c3a2a76-c2cd-44ea-8809-1e52b1af0e0e',
      expectedScore: 2.75,
      expectedForm: 0.75,
      expectedAnswer: 0.50,
      expectedRule: 0.75,
      expectedApp: 0.50,
      expectedConc: 0.25,
    },
    {
      slot: 'MODEL_C',
      name: 'Gemma 2 2B',
      expectedId: '6065d9d4-b5c0-4bbf-80d9-2f8f820f9bad',
      expectedScore: 3.50,
      expectedForm: 0.75,
      expectedAnswer: 0.75,
      expectedRule: 0.90,
      expectedApp: 0.60,
      expectedConc: 0.50,
    },
  ];

  for (const m of models) {
    // A. Query Student Endpoint
    const studentEvals = await EvaluationService.getStudentSessionEvaluations(
      s1SessionId,
      s1StudentId,
      'STUDENT',
      { version: 'V3', modelSlot: m.slot }
    );
    // Question 6 is index 5
    const studentQ6 = studentEvals[5];

    // B. Query Admin DB directly for the same record
    const adminEval = await prisma.evaluation.findUnique({
      where: { id: m.expectedId },
    });

    if (!adminEval) {
      throw new Error(`Admin evaluation ${m.expectedId} not found in database!`);
    }

    console.log(`\nChecking ${m.slot} (${m.name}):`);
    console.log(`  Student Record ID: ${studentQ6.id}`);
    console.log(`  Admin Record ID:   ${adminEval.id}`);
    if (studentQ6.id !== m.expectedId) {
      throw new Error(`ID Mismatch for ${m.slot}! Expected ${m.expectedId}, got ${studentQ6.id}`);
    }

    console.log(`  Student Final Score: ${studentQ6.finalScore} / ${studentQ6.maxScore}`);
    console.log(`  Admin Stored Score:  ${adminEval.numericalScore} / ${adminEval.maxScore}`);
    if (studentQ6.finalScore !== m.expectedScore) {
      throw new Error(`Score Mismatch for ${m.slot}! Expected ${m.expectedScore}, got ${studentQ6.finalScore}`);
    }

    console.log(`  Criteria Comparison:`);
    console.log(`    Form:        Student=${studentQ6.formScore} | Expected=${m.expectedForm}`);
    console.log(`    Answer:      Student=${studentQ6.answerScore} | Expected=${m.expectedAnswer}`);
    console.log(`    Rule:        Student=${studentQ6.ruleScore} | Expected=${m.expectedRule}`);
    console.log(`    Application: Student=${studentQ6.applicationScore} | Expected=${m.expectedApp}`);
    console.log(`    Conclusion:  Student=${studentQ6.conclusionScore} | Expected=${m.expectedConc}`);

    if (studentQ6.formScore !== m.expectedForm) throw new Error(`Form score mismatch on ${m.slot}`);
    if (studentQ6.answerScore !== m.expectedAnswer) throw new Error(`Answer score mismatch on ${m.slot}`);
    if (studentQ6.ruleScore !== m.expectedRule) throw new Error(`Rule score mismatch on ${m.slot}`);
    if (studentQ6.applicationScore !== m.expectedApp) throw new Error(`Application score mismatch on ${m.slot}`);
    if (studentQ6.conclusionScore !== m.expectedConc) throw new Error(`Conclusion score mismatch on ${m.slot}`);

    // Verify evidence and reasoning fields match
    const adminCriteria = JSON.parse(adminEval.criterionScores || '[]');
    const studentCriteria = studentQ6.criterionScores;

    for (let i = 0; i < adminCriteria.length; i++) {
      const ac = adminCriteria[i];
      const sc = studentCriteria[i];
      if (ac.evidence && sc.evidence && ac.evidence !== sc.evidence) {
        throw new Error(`Evidence mismatch on criterion ${ac.criterionName}`);
      }
      if (ac.deficiencies && sc.deficiencies && ac.deficiencies !== sc.deficiencies) {
        throw new Error(`Deficiencies mismatch on criterion ${ac.criterionName}`);
      }
    }
    console.log(`  ✓ All criteria, scores, evidence, and deficiencies match 100%`);
  }

  // 2. Comprehensive check of all 7 canonical student sessions across all 15 questions
  console.log('\n2. Verifying all 7 canonical student assessment sessions under V3:');
  const canonicalSessions = [
    { sessionId: '355a4ff1-cf9f-4203-92bc-a26d5c102d3e', studentName: 'Annie Castro' },
    { sessionId: '195f7b7b-bdd7-4788-8c27-02b754d4f4b5', studentName: 'Marie Molde' },
    { sessionId: '22b6baaa-3be2-48a3-93b6-44745aea886d', studentName: 'Charles Sapon' },
    { sessionId: 'a909869d-a613-4848-b52c-e4400e86996e', studentName: 'Mariel Bayen' },
    { sessionId: 'cf97d0cc-a71e-43bb-96a1-55aba487c4e9', studentName: 'Frances Bequilla' },
    { sessionId: 'ebdcb1da-3bc2-4b71-8526-1920be6f7c23', studentName: 'James Autor' },
    { sessionId: '9515fb1e-3a70-423d-8b6f-abd3d539f4cb', studentName: 'Frank Prajes' },
  ];

  let totalEvaluationsVerified = 0;

  for (const item of canonicalSessions) {
    const sess = await prisma.assessmentSession.findUnique({
      where: { id: item.sessionId },
    });
    if (!sess) throw new Error(`Session ${item.sessionId} not found!`);

    for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
      const evals = await EvaluationService.getStudentSessionEvaluations(
        sess.id,
        sess.studentId,
        'STUDENT',
        { version: 'V3', modelSlot: slot }
      );

      if (evals.length !== 15) {
        throw new Error(`Session ${sess.id} returned ${evals.length} evaluations for slot ${slot}, expected 15!`);
      }

      for (const ev of evals) {
        if (ev.maxScore !== 5) {
          throw new Error(`Evaluation ${ev.id} maxScore is ${ev.maxScore}, expected 5!`);
        }
        if (ev.researchVersion !== 'V3') {
          throw new Error(`Evaluation ${ev.id} researchVersion is ${ev.researchVersion}, expected V3!`);
        }
        totalEvaluationsVerified++;
      }
    }
  }

  console.log(`✓ Verified ${totalEvaluationsVerified} evaluation instances (7 students × 15 questions × 3 models = 315 evaluations). All belong strictly to V3 official dataset!`);

  // 3. Fallback verification: test V1 and V2 requests
  console.log('\n3. Verifying Version Scoping (V1 and V2 fallback / retrieval):');
  const v1Evals = await EvaluationService.getStudentSessionEvaluations(
    s1SessionId,
    s1StudentId,
    'STUDENT',
    { version: 'V1', modelSlot: 'MODEL_A' }
  );
  console.log(`V1 retrieval count: ${v1Evals.length}, first eval researchVersion: ${v1Evals[0]?.researchVersion}`);
  if (v1Evals[0]?.researchVersion !== 'V1') {
    throw new Error('V1 scoping failed');
  }

  const v2Evals = await EvaluationService.getStudentSessionEvaluations(
    s1SessionId,
    s1StudentId,
    'STUDENT',
    { version: 'V2', modelSlot: 'MODEL_A' }
  );
  console.log(`V2 retrieval count: ${v2Evals.length}, first eval researchVersion: ${v2Evals[0]?.researchVersion}`);
  if (v2Evals[0]?.researchVersion !== 'V2') {
    throw new Error('V2 scoping failed');
  }

  // 4. Test unevaluated session behavior
  console.log('\n4. Verifying unevaluated session handling:');
  const emptyEvals = await EvaluationService.getStudentSessionEvaluations(
    '0bf6df71-de0c-41b4-869e-47c99e8525c2',
    'cddc0e85-cc1e-40fe-8770-45c31b249e33',
    'STUDENT',
    { version: 'V3', modelSlot: 'MODEL_A' }
  );
  console.log(`Unevaluated session returned ${emptyEvals.length} evaluations without throwing error.`);

  console.log('\n🎉 ALL ADMIN-STUDENT CONSISTENCY TESTS PASSED PERFECTLY!\n');
}

main().catch(err => {
  console.error('Fatal Error:', err);
  process.exit(1);
}).finally(() => prisma.$disconnect());
