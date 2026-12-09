import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('================================================================================');
  console.log('          AUDITING V3 EVALUATION RECORDS, PROVENANCE & FEEDBACK CITATIONS       ');
  console.log('================================================================================\n');

  // Load questions
  const dbQuestions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });
  const qMap = new Map(dbQuestions.map((q) => [q.id, q]));

  // Load 315 V3 evaluations
  const evals = await prisma.evaluation.findMany({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    orderBy: [{ studentId: 'asc' }, { questionId: 'asc' }, { modelSlot: 'asc' }],
  });

  console.log(`Loaded ${evals.length} official V3 evaluations.`);

  // 1. Check Question Snapshot & Question Mapping
  let snapshotMismatches = 0;
  for (const e of evals) {
    const expectedQ = qMap.get(e.questionId);
    if (!expectedQ) {
      console.error(`Unknown question ID in evaluation ${e.id}: ${e.questionId}`);
      snapshotMismatches++;
      continue;
    }

    try {
      const snap = JSON.parse(e.questionSnapshot);
      if (snap.id !== expectedQ.id || snap.code !== expectedQ.code || snap.title !== expectedQ.title) {
        console.error(`Snapshot mismatch in eval ${e.id}: snap.code=${snap.code} vs expected=${expectedQ.code}`);
        snapshotMismatches++;
      }
    } catch (err: any) {
      console.error(`Failed to parse questionSnapshot in eval ${e.id}:`, err.message);
      snapshotMismatches++;
    }
  }

  console.log(`Question Snapshot Verification: ${snapshotMismatches === 0 ? '100% PASSED (0 mismatches)' : `${snapshotMismatches} MISMATCHES`}`);

  // 2. Question-by-Question Statutory Citation Audit in Evaluations
  console.log('\n--- STATUTORY CITATIONS FOUND IN EVALUATION FEEDBACK BY QUESTION ---');

  for (const q of dbQuestions) {
    const qEvals = evals.filter((e) => e.questionId === q.id);
    console.log(`\n================================================================================`);
    console.log(`[${q.code} - Order ${q.orderIndex}] ${q.title}`);
    console.log(`Governing Law (from DB/PDF): ${q.relevantProvisions}`);

    // Aggregate text across all 21 evaluations (7 students x 3 models) for this question
    const modelCitations: Record<string, Set<string>> = {
      MODEL_A: new Set(),
      MODEL_B: new Set(),
      MODEL_C: new Set(),
    };

    const articleRegex = /article\s*([0-9]{4}(?:\([0-9a-z]+\))?)/gi;

    for (const e of qEvals) {
      const allText = [
        e.scoringBasis,
        e.criterionScores,
        e.strengths,
        e.missingElements,
        e.areasForImprovement,
      ].join(' ');

      let match;
      while ((match = articleRegex.exec(allText)) !== null) {
        modelCitations[e.modelSlot].add(`Article ${match[1]}`);
      }
    }

    for (const [slot, citations] of Object.entries(modelCitations)) {
      console.log(`  ${slot}: Citations = [${Array.from(citations).join(', ')}]`);
    }

    // Inspect specifically Q06, Q07, Q10, Q11, Q12
    if (['TEST1-Q06', 'TEST1-Q07', 'TEST1-Q10', 'TEST1-Q11', 'TEST1-Q12'].includes(q.code)) {
      console.log(`  Sample Feedback from Llama 3.2 (MODEL_A):`);
      const sampleA = qEvals.find((e) => e.modelSlot === 'MODEL_A');
      if (sampleA) {
        console.log(`    Basis: ${sampleA.scoringBasis}`);
        console.log(`    Strengths: ${sampleA.strengths}`);
        console.log(`    Missing:   ${sampleA.missingElements}`);
      }
      console.log(`  Sample Feedback from Phi-4-mini (MODEL_B):`);
      const sampleB = qEvals.find((e) => e.modelSlot === 'MODEL_B');
      if (sampleB) {
        console.log(`    Basis: ${sampleB.scoringBasis}`);
        console.log(`    Strengths: ${sampleB.strengths}`);
        console.log(`    Missing:   ${sampleB.missingElements}`);
      }
    }
  }

  await prisma.$disconnect();
}

main().catch(console.error);
