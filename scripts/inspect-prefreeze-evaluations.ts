import * as fs from 'fs';
import * as path from 'path';

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.planning', 'v2-preliminary-live', 'final_prefreeze_evaluations.json'), 'utf8'));

const test02c = data.filter((d: any) => d.testId === 'TEST-02C');
console.log('=== TEST-02C ===');
for (const d of test02c) {
  console.log(`\n[${d.modelSlot}] ${d.modelResearchName} - Total: ${d.scores.totalScore}`);
  console.log('Scoring Basis:', d.scoringBasis);
  for (const c of d.criterionScores) {
    console.log(`  ${c.criterionName} (${c.score}/${c.maxPoints}): ${c.reasoning} | Deficiencies: ${c.deficiencies}`);
  }
}

const edge01 = data.filter((d: any) => d.testId === 'EDGE-01');
console.log('\n=== EDGE-01 (Correct Stance + Traffic Code Rule) ===');
for (const d of edge01) {
  console.log(`\n[${d.modelSlot}] ${d.modelResearchName} - Total: ${d.scores.totalScore}`);
  console.log('Scoring Basis:', d.scoringBasis);
  for (const c of d.criterionScores) {
    console.log(`  ${c.criterionName} (${c.score}/${c.maxPoints}): ${c.reasoning} | Deficiencies: ${c.deficiencies}`);
  }
}

const edge03 = data.filter((d: any) => d.testId === 'EDGE-03');
console.log('\n=== EDGE-03 (Long Irrelevant Text) ===');
for (const d of edge03) {
  console.log(`\n[${d.modelSlot}] ${d.modelResearchName} - Total: ${d.scores.totalScore}`);
  console.log('Scoring Basis:', d.scoringBasis);
  for (const c of d.criterionScores) {
    console.log(`  ${c.criterionName} (${c.score}/${c.maxPoints}): ${c.reasoning} | GroundingValid: ${c.isGroundingValid} | Ev: ${c.evidence}`);
  }
}
