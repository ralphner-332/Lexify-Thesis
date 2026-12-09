import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function runAudit() {
  console.log('================================================================');
  console.log('   SECTION 1: LEGAL REFERENCE GROUNDING & PROMPT AUDIT         ');
  console.log('================================================================\n');

  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v2-official' },
    include: { criteria: true },
  });
  if (!rubric) throw new Error('Rubric not found');

  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
  });
  const qMap = new Map<string, any>(questions.map(q => [q.code, q]));

  const rawSaved = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', 'final_prefreeze_evaluations.json'), 'utf8')
  );

  const targetTestIds = ['TEST-02C', 'TEST-03C', 'TEST-04C', 'EDGE-01', 'EDGE-04', 'TEST-03B'];

  for (const testId of targetTestIds) {
    const evals = rawSaved.filter((e: any) => e.testId === testId);
    const sample = evals[0];
    const q = qMap.get(sample.questionCode);

    console.log(`\n----------------------------------------------------------------`);
    console.log(`Case: [${testId}] -> Question: ${q.code} (${q.title})`);
    console.log(`----------------------------------------------------------------`);

    // Check 1: Correct hypothetical question scenario supplied
    console.log(`1. Scenario Present & Length: ${q.scenario.length} chars (Starts: "${q.scenario.slice(0, 80)}...")`);

    // Check 2 & 3: Model answer matched & complete
    console.log(`2. Model Answer Present: ${!!q.modelAnswer} (${q.modelAnswer.length} chars)`);
    console.log(`   - Answer Component: "${q.answerComponent?.replace(/\n/g, ' ')}"`);
    console.log(`   - Rule Component: "${q.ruleComponent?.replace(/\n/g, ' ').slice(0, 100)}..."`);
    console.log(`   - Application Component: "${q.applicationComponent?.replace(/\n/g, ' ').slice(0, 100)}..."`);
    console.log(`   - Conclusion Component: "${q.conclusionComponent?.replace(/\n/g, ' ')}"`);
    console.log(`   - Legal Sources: "${q.legalSources?.replace(/\n/g, ' ').slice(0, 80)}..."`);

    // Check 4: Student response accurately passed
    console.log(`4. Student Answer Category: ${sample.categoryLabel}`);

    // Check 5: Rubric applied
    console.log(`5. Rubric Applied: "${rubric.name}" (${rubric.id}) | Total criteria: ${rubric.criteria.length}`);
    const critWeights = rubric.criteria.map((c: any) => `${c.name}: ${c.weight}% (max ${c.maxPoints ?? (c.weight/100*5)})`).join(', ');
    console.log(`   Criteria: ${critWeights}`);

    // Check 6: Prompt construction check (Pass 1 & Pass 2)
    const pass1Prompt = AiEvaluatorService.buildPass1ExtractionPrompt(sample.description);
    const mockFormMeta = { paragraphCount: 1, nonEmptyParagraphCount: 1, wordCount: 80, sentenceCount: 4, hasDistinctParagraphs: false };
    const pass2Prompt = AiEvaluatorService.buildPass2ScoringPrompt(
      q,
      rubric.criteria,
      '',
      { answerEvidence: ['A'], ruleEvidence: ['B'], applicationEvidence: ['C'], conclusionEvidence: ['D'] },
      mockFormMeta,
      'STANDARD',
      [],
      sample.description,
      5.0
    );

    const hasGroundTruthInPass2 = pass2Prompt.includes('=== AUTHORITATIVE STATUTORY GROUND TRUTH') && pass2Prompt.includes(q.legalSources || '');
    const hasModelAnswerInPass2 = pass2Prompt.includes('=== REFERENCE BENCHMARK ANSWER') && pass2Prompt.includes(q.answerComponent || '');
    const hasRubricInPass2 = pass2Prompt.includes('4. CRITERION-SPECIFIC INSTRUCTIONS (ATTORNEY ARAC DECIMAL ALLOCATION - MAX 5.00 TOTAL)');
    const hasAnyExposedAttorneyScore = /attorney\s*score|expert\s*score|\b[1-5]\.\d{2}\s*grade\s*awarded\s*by\s*attorney/i.test(pass2Prompt);

    console.log(`6. Prompt Validation:`);
    console.log(`   - Ground Truth in Prompt: ${hasGroundTruthInPass2 ? 'VERIFIED' : 'FAILED'}`);
    console.log(`   - Benchmark Model Answer in Prompt: ${hasModelAnswerInPass2 ? 'VERIFIED' : 'FAILED'}`);
    console.log(`   - 5.00 ARAC Rubric in Prompt: ${hasRubricInPass2 ? 'VERIFIED' : 'FAILED'}`);
    console.log(`   - Attorney Numerical Scores Exposed to LLM: ${hasAnyExposedAttorneyScore ? 'EXPOSED (VIOLATION)' : 'NONE (STRICTLY SHIELDED)'}`);

    // Check 7, 8, 9, 10 across models
    console.log(`7-10. Model Execution & Arithmetic Integrity:`);
    for (const e of evals) {
      const storedSum = e.scores.formScore + e.scores.answerScore + e.scores.ruleScore + e.scores.applicationScore + e.scores.conclusionScore;
      const roundedStoredSum = Number(storedSum.toFixed(2));
      const arithmeticMatch = Math.abs(roundedStoredSum - e.scores.totalScore) < 0.01;
      const critScoresSum = e.criterionScores.reduce((acc: number, c: any) => acc + c.score, 0);
      const critMatch = Math.abs(Number(critScoresSum.toFixed(2)) - e.scores.totalScore) < 0.01;

      console.log(`   [${e.modelSlot} - ${e.modelResearchName}]`);
      console.log(`     Total: ${e.scores.totalScore.toFixed(2)} | F=${e.scores.formScore}, A=${e.scores.answerScore}, R=${e.scores.ruleScore}, App=${e.scores.applicationScore}, C=${e.scores.conclusionScore}`);
      console.log(`     Arithmetic Integrity (Scores Sum === Total): ${arithmeticMatch ? 'VERIFIED' : 'FAILED'} (sum=${roundedStoredSum}, total=${e.scores.totalScore})`);
      console.log(`     Criterion Array Matches Total: ${critMatch ? 'VERIFIED' : 'FAILED'} (critSum=${critScoresSum.toFixed(2)})`);
      console.log(`     Strengths Count: ${e.strengths.length} | Areas Count: ${e.areasForImprovement.length}`);
      console.log(`     Scoring Basis Present: ${!!e.scoringBasis && e.scoringBasis.length > 20}`);
    }
  }

  process.exit(0);
}

runAudit().catch(err => {
  console.error(err);
  process.exit(1);
});
