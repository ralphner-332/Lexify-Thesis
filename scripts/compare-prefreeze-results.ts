import * as fs from 'fs';
import * as path from 'path';

const beforeData = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', '02_live_evaluation_results.json'), 'utf8'));
const before = beforeData.results || beforeData;
const after = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', 'retest_targeted_results.json'), 'utf8'));

const targetIds = ['TEST-02C', 'TEST-03C', 'TEST-04C', 'TEST-03B', 'TEST-04B'];

console.log('| Test ID | Category | Model | Before Score | After Score | Diff | Before Breakdown (F/A/R/App/C) | After Breakdown (F/A/R/App/C) |');
console.log('|---|---|---|---|---|---|---|---|');

for (const id of targetIds) {
  for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
    const b = before.find((x: any) => x.testId === id && x.modelSlot === slot);
    const a = after.find((x: any) => x.testId === id && x.modelSlot === slot);
    if (!b || !a) continue;
    const bTotal = Number(b.scores.totalScore).toFixed(2);
    const aTotal = Number(a.scores.totalScore).toFixed(2);
    const diffVal = Number(a.scores.totalScore) - Number(b.scores.totalScore);
    const diffStr = (diffVal >= 0 ? '+' : '') + diffVal.toFixed(2);
    const bCrit = `${b.scores.formScore}/${b.scores.answerScore}/${b.scores.ruleScore}/${b.scores.applicationScore}/${b.scores.conclusionScore}`;
    const aCrit = `${a.scores.formScore}/${a.scores.answerScore}/${a.scores.ruleScore}/${a.scores.applicationScore}/${a.scores.conclusionScore}`;
    console.log(`| ${id} | ${a.categoryLabel} | ${a.modelResearchName} | ${bTotal} | ${aTotal} | ${diffStr} | ${bCrit} | ${aCrit} |`);
  }
}
