import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('=== AUDITING 105 OFFICIAL EXPERT EVALUATIONS ===');

  const expertEvals = await prisma.expertEvaluation.findMany({
    orderBy: [{ sessionId: 'asc' }, { questionId: 'asc' }],
  });

  console.log(`Total rows in ExpertEvaluation table: ${expertEvals.length}`);

  let sumNumericalScore = 0;
  let minScore = Infinity;
  let maxScore = -Infinity;
  let outOfBoundsCount = 0;

  let sumParsedCriterionScores = 0;

  for (const ev of expertEvals) {
    const score = ev.numericalScore;
    if (score < 0 || score > 5.0) {
      outOfBoundsCount++;
      console.error(`Out of bounds score: ID=${ev.id}, Score=${score}`);
    }
    if (score < minScore) minScore = score;
    if (score > maxScore) maxScore = score;
    sumNumericalScore += score;

    // Check criterionScores JSON
    try {
      const c = typeof ev.criterionScores === 'string' ? JSON.parse(ev.criterionScores) : ev.criterionScores;
      if (Array.isArray(c)) {
        const cSum = c.reduce((acc, curr) => acc + (Number(curr.score) || 0), 0);
        sumParsedCriterionScores += cSum;
      }
    } catch (e) {
      console.error(`Failed to parse criteria for ID=${ev.id}`);
    }
  }

  console.log(`\nNumerical Score Summary:`);
  console.log(`- Count: ${expertEvals.length}`);
  console.log(`- Min Score: ${minScore.toFixed(2)}`);
  console.log(`- Max Score: ${maxScore.toFixed(2)}`);
  console.log(`- Out of bounds (<0 or >5): ${outOfBoundsCount}`);
  console.log(`- Total Sum (ev.numericalScore): ${sumNumericalScore.toFixed(4)}`);
  console.log(`- Mean (sum / count): ${(sumNumericalScore / expertEvals.length).toFixed(4)}`);
  console.log(`- Sum of Criterion Scores: ${sumParsedCriterionScores.toFixed(4)}`);

  // Group by session
  const bySession: Record<string, { count: number; sum: number }> = {};
  for (const ev of expertEvals) {
    if (!bySession[ev.sessionId]) {
      bySession[ev.sessionId] = { count: 0, sum: 0 };
    }
    bySession[ev.sessionId].count++;
    bySession[ev.sessionId].sum += ev.numericalScore;
  }

  console.log(`\nSession Breakdown:`);
  for (const [sessId, data] of Object.entries(bySession)) {
    console.log(`  Session ${sessId}: count=${data.count}, sum=${data.sum.toFixed(2)}`);
  }

  // Check if any other table has expert data or if 684.22 matches anything
  // What could 684.22 be?
  // Let's test combinations:
  // Is 460.93 + something = 684.22? 684.22 - 460.93 = 223.29.
  // What if someone summed something else?
  console.log(`\nChecking what 684.22 could be:`);
  console.log(`Difference 684.22 - 460.93 = ${(684.22 - sumNumericalScore).toFixed(4)}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
