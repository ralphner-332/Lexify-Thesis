import * as fs from 'fs';
import * as path from 'path';

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', 'final_prefreeze_evaluations.json'), 'utf8'));

const gemma = data.filter((d: any) => d.modelSlot === 'MODEL_C');
console.log('Gemma 2 2B across all 11 test cases:');
for (const g of gemma) {
  console.log(`[${g.testId}] ${g.categoryLabel} -> Total: ${g.scores.totalScore} (F=${g.scores.formScore}, A=${g.scores.answerScore}, R=${g.scores.ruleScore}, App=${g.scores.applicationScore}, C=${g.scores.conclusionScore})`);
  console.log('   Scoring Basis:', g.scoringBasis);
  for (const c of g.criterionScores) {
    console.log(`     ${c.criterionName} (${c.score}/${c.maxPoints}): ${c.reasoning}`);
  }
}
