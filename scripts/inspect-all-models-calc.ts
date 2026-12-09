import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const p = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix.json');
  const data = JSON.parse(fs.readFileSync(p, 'utf-8'));

  ['MODEL_A', 'MODEL_B', 'MODEL_C'].forEach(slot => {
    const runs = data.filter((d: any) => d.modelSlot === slot);
    console.log(`\n=== MODEL: ${slot} (${runs[0]?.modelName}) ===`);
    let sumNorm = 0;
    for (const r of runs) {
      sumNorm += r.normalizedScore;
      const critSum = r.formScore + r.answerScore + r.ruleScore + r.applicationScore + r.conclusionScore;
      console.log(`${r.questionCode} | Raw: ${r.rawPercentage}% | CritSum: ${critSum} | Norm: ${r.normalizedScore}/5 | F:${r.formScore} A:${r.answerScore} R:${r.ruleScore} Ap:${r.applicationScore} C:${r.conclusionScore}`);
    }
    console.log(`Total Normalized: ${sumNorm}/75`);
  });
}

main();
