import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function sha256(text: string): string {
  return crypto.createHash('sha256').update((text || '').trim()).digest('hex');
}

async function compare() {
  const dbEvals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    orderBy: { createdAt: 'asc' },
  });
  console.log(`DB Evals count for dashboard session: ${dbEvals.length}`);

  const iter1Path = path.join(process.cwd(), 'exports/ground-truth-iteration-1.json');
  const iter1Data = JSON.parse(fs.readFileSync(iter1Path, 'utf-8'));
  console.log(`Iter 1 File questions count: ${iter1Data.length}`);

  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  console.log('\n================================================================================');
  console.log('1. VERIFY THAT EXACT ATTORNEY-APPROVED ANSWERS WERE EVALUATED');
  console.log('================================================================================');

  let dbEvaluatedExactLawyer = true;
  let iter1EvaluatedExactLawyer = true;

  for (const q of questions) {
    const qDbEval = dbEvals.find((e) => {
      const snap = typeof e.questionSnapshot === 'string' ? JSON.parse(e.questionSnapshot) : e.questionSnapshot;
      return snap.code === q.code || e.questionId === q.id;
    });

    const qIter = iter1Data.find((r: any) => r.questionCode === q.code);

    const qHash = sha256(q.modelAnswer);
    const dbAnsHash = sha256(qDbEval?.studentAnswer || '');
    const iterAnsHash = sha256(qIter?.modelAnswerText || '');

    const matchDb = qHash === dbAnsHash;
    const matchIter = qHash === iterAnsHash;

    if (!matchDb) dbEvaluatedExactLawyer = false;
    if (!matchIter) iter1EvaluatedExactLawyer = false;

    console.log(`[${q.code}] Original Lawyer Ans (${q.modelAnswer.length} chars)`);
    console.log(`   DB eval studentAnswer match: ${matchDb ? 'YES' : 'NO'} (${qDbEval?.studentAnswer?.length} chars)`);
    console.log(`   Iter1 file input text match: ${matchIter ? 'YES' : 'NO'} (${qIter?.modelAnswerText?.length} chars)`);
  }

  console.log(`\nResult: Both runs evaluated the exact attorney-approved answers: DB=${dbEvaluatedExactLawyer}, Iter1=${iter1EvaluatedExactLawyer}`);

  console.log('\n================================================================================');
  console.log('2. COMPARISON: DASHBOARD PRELIMINARY RUN VS 45-RUN CALIBRATION RUN');
  console.log('================================================================================');

  console.log('Question-by-Question Comparison across both runs:');
  console.log('Format: Question | Model | Dashboard Raw (Criteria) -> Rounded/5 | Calibration Raw (Criteria) -> Rounded/5 | Diff');

  for (const q of questions) {
    const qIter = iter1Data.find((r: any) => r.questionCode === q.code);

    ['MODEL_A', 'MODEL_B', 'MODEL_C'].forEach((slot) => {
      const dbEv = dbEvals.find((e) => {
        const snap = typeof e.questionSnapshot === 'string' ? JSON.parse(e.questionSnapshot) : e.questionSnapshot;
        return (snap.code === q.code || e.questionId === q.id) && e.modelSlot === slot;
      });

      const itEv = qIter?.evaluations?.[slot];

      const dbCrit = typeof dbEv?.criterionScores === 'string' ? JSON.parse(dbEv.criterionScores) : dbEv?.criterionScores || [];
      const form = dbCrit.find((c: any) => c.criterionName?.toLowerCase().includes('form'))?.score ?? 0;
      const ans = dbCrit.find((c: any) => c.criterionName?.toLowerCase().includes('answer'))?.score ?? 0;
      const rule = dbCrit.find((c: any) => c.criterionName?.toLowerCase().includes('rule'))?.score ?? 0;
      const app = dbCrit.find((c: any) => c.criterionName?.toLowerCase().includes('app'))?.score ?? 0;
      const concl = dbCrit.find((c: any) => c.criterionName?.toLowerCase().includes('conc'))?.score ?? 0;
      const dbTotal = dbEv?.numericalScore ?? 0;

      const itTotal = itEv?.rawPercentage ?? 0;
      const itForm = itEv?.formScore ?? 0;
      const itAns = itEv?.answerScore ?? 0;
      const itRule = itEv?.ruleScore ?? 0;
      const itApp = itEv?.applicationScore ?? 0;
      const itConcl = itEv?.conclusionScore ?? 0;

      console.log(
        `${q.code.padEnd(10)} | ${slot} | DB: ${String(dbTotal).padStart(3)}% [F:${form} A:${ans} R:${rule} Ap:${app} C:${concl}] | Calib: ${String(itTotal).padStart(3)}% [F:${itForm} A:${itAns} R:${itRule} Ap:${itApp} C:${itConcl}] | Diff: ${dbTotal - itTotal}%`
      );
    });
  }

  console.log('\n================================================================================');
  console.log('3. SUMMARY TOTALS & AGGREGATIONS');
  console.log('================================================================================');

  let dbLlamaSum = 0, dbPhiSum = 0, dbGemmaSum = 0;
  let itLlamaSum = 0, itPhiSum = 0, itGemmaSum = 0;

  for (const q of questions) {
    const qIter = iter1Data.find((r: any) => r.questionCode === q.code);

    const getDbScore = (slot: string) => {
      const e = dbEvals.find((ev) => {
        const snap = typeof ev.questionSnapshot === 'string' ? JSON.parse(ev.questionSnapshot) : ev.questionSnapshot;
        return (snap.code === q.code || ev.questionId === q.id) && ev.modelSlot === slot;
      });
      const crit = typeof e?.criterionScores === 'string' ? JSON.parse(e.criterionScores) : e?.criterionScores || [];
      const sum = crit.reduce((a: number, c: any) => a + (c.score || 0), 0);
      const raw5 = sum / 20;
      const intP = Math.floor(raw5);
      const decP = raw5 - intP;
      return decP > 0.5 ? Math.min(5, intP + 1) : intP;
    };

    const itA = qIter?.evaluations?.MODEL_A?.finalScore ?? 0;
    const itB = qIter?.evaluations?.MODEL_B?.finalScore ?? 0;
    const itC = qIter?.evaluations?.MODEL_C?.finalScore ?? 0;

    const dbA = getDbScore('MODEL_A');
    const dbB = getDbScore('MODEL_B');
    const dbC = getDbScore('MODEL_C');

    dbLlamaSum += dbA;
    dbPhiSum += dbB;
    dbGemmaSum += dbC;

    itLlamaSum += itA;
    itPhiSum += itB;
    itGemmaSum += itC;
  }

  console.log(`PRELIMINARY DASHBOARD SCORES (Sum of Rounded /5):`);
  console.log(`  Llama:      ${dbLlamaSum}/75`);
  console.log(`  Phi-4-mini: ${dbPhiSum}/75`);
  console.log(`  Gemma:      ${dbGemmaSum}/75`);

  console.log(`\nPRELIMINARY 45-RUN CALIBRATION REPORT SCORES:`);
  console.log(`  Llama:      Mean Raw = 76.93% | Sum of unrounded /5 = ${itLlamaSum.toFixed(2)}/75`);
  console.log(`  Phi-4-mini: Mean Raw = 85.47% | Sum of unrounded /5 = ${itPhiSum.toFixed(2)}/75`);
  console.log(`  Gemma:      Mean Raw = 72.47% | Sum of unrounded /5 = ${itGemmaSum.toFixed(2)}/75`);

  console.log('\n================================================================================');
  console.log('4. DETAILED ARAC EXTRACTION AND METADATA ANALYSIS');
  console.log('================================================================================');
  // Inspect scoring basis / review flags / pass1 / pass2 metadata in db vs calib
  const q1DbC = dbEvals.find(e => e.questionSnapshot.includes('TEST1-Q01') && e.modelSlot === 'MODEL_C');
  console.log('DB Gemma Q01 Scoring Basis:');
  console.log(q1DbC?.scoringBasis);
  console.log('\nDB Gemma Q01 Criterion Scores:');
  console.log(q1DbC?.criterionScores);

  const q1CalibC = iter1Data.find((r: any) => r.questionCode === 'TEST1-Q01')?.evaluations?.MODEL_C;
  console.log('\nCalibration Gemma Q01 Scoring Basis:');
  console.log(q1CalibC?.scoringBasis);
}

compare()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
