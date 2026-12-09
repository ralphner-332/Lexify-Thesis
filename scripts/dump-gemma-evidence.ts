import * as fs from 'fs';
import * as path from 'path';

const postFixPath = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix.json');
const postFixData = JSON.parse(fs.readFileSync(postFixPath, 'utf-8'));
const gemmaRuns = postFixData.filter((d: any) => d.modelSlot === 'MODEL_C');

console.log(`Dumping Gemma Evidence across all 15 questions:\n`);

for (const r of gemmaRuns) {
  console.log(`=== [${r.questionCode}] ${r.questionTitle} ===`);
  console.log(`Scores: F=${r.formScore} A=${r.answerScore} R=${r.ruleScore} Ap=${r.applicationScore} C=${r.conclusionScore} => Raw=${r.rawPercentage}% Norm=${r.normalizedScore}/5`);
  console.log(`Answer Evidence: ${r.answerEvidence}`);
  console.log(`Scoring Basis: ${r.scoringBasis.substring(0, 160)}...`);
  console.log('');
}
