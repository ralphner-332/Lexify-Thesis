import * as fs from 'fs';
import * as path from 'path';

const data = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), '.planning/v3-preliminary-live/04_corrected_live_evaluation_results.json'),
    'utf8'
  )
);

console.log('Total Results:', data.results.length);

const byModelAndCat: Record<string, Record<string, any[]>> = {};

for (const r of data.results) {
  if (!byModelAndCat[r.modelResearchName]) byModelAndCat[r.modelResearchName] = {};
  if (!byModelAndCat[r.modelResearchName][r.category]) byModelAndCat[r.modelResearchName][r.category] = [];
  byModelAndCat[r.modelResearchName][r.category].push(r);
}

for (const [model, cats] of Object.entries(byModelAndCat)) {
  console.log(`\n=================== MODEL: ${model} ===================`);
  for (const [cat, list] of Object.entries(cats)) {
    console.log(`\n--- Category: ${cat} (N=${list.length}) ---`);
    for (const r of list) {
      console.log(
        `  ${r.testId} [${r.questionCode}]: Total=${r.scores.totalScore.toFixed(2)} | F=${r.scores.formScore.toFixed(2)}, A=${r.scores.answerScore.toFixed(2)}, R=${r.scores.ruleScore.toFixed(2)}, App=${r.scores.applicationScore.toFixed(2)}, C=${r.scores.conclusionScore.toFixed(2)} | Exp: [${r.expectedScoreRange[0]}-${r.expectedScoreRange[1]}] (${r.withinExpectedRange ? 'PASS' : 'FAIL'})`
      );
    }
  }
}
