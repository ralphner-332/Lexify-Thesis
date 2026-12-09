import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const filePath = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix.json');
  const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const gemmaRuns = data.filter((d: any) => d.modelSlot === 'MODEL_C');

  console.log(`=== GEMMA POST-FIX RUNS (${gemmaRuns.length} questions) ===\n`);
  for (const r of gemmaRuns) {
    console.log(`[${r.questionCode}] Raw: ${r.rawPercentage}% -> Norm: ${r.normalizedScore}/5`);
    console.log(`  Scores: Form: ${r.formScore}/15, Answer: ${r.answerScore}/15, Rule: ${r.ruleScore}/30, Application: ${r.applicationScore}/30, Conclusion: ${r.conclusionScore}/10`);
    console.log(`  ScoringBasis: ${r.scoringBasis.substring(0, 180)}...`);
    console.log(`  Answer Evidence: ${r.answerEvidence}`);
    console.log('');
  }
}

main().catch(console.error);
