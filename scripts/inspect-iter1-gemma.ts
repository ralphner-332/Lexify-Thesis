import * as fs from 'fs';
import * as path from 'path';

function roundToCustomFivePoint(rawScoreOut100: number): number {
  const fivePoint = rawScoreOut100 / 20;
  const intPart = Math.floor(fivePoint);
  const fracPart = Number((fivePoint - intPart).toFixed(4));
  return fracPart > 0.50 ? intPart + 1 : intPart;
}

async function main() {
  const p = path.join(process.cwd(), 'exports', 'ground-truth-iteration-1.json');
  if (!fs.existsSync(p)) {
    console.log('File not found');
    return;
  }
  const data = JSON.parse(fs.readFileSync(p, 'utf-8'));
  console.log(`Loaded ${data.length} questions from ground-truth-iteration-1.json`);

  let sumNorm = 0;
  for (const q of data) {
    const g = q.evaluations?.MODEL_C;
    const raw = g?.rawPercentage ?? 0;
    const norm = roundToCustomFivePoint(raw);
    sumNorm += norm;
    console.log(`${q.questionCode} | Raw: ${raw}% | Norm: ${norm}/5 | F:${g?.formScore} A:${g?.answerScore} R:${g?.ruleScore} Ap:${g?.applicationScore} C:${g?.conclusionScore}`);
  }
  console.log(`\nTotal Normalized in ground-truth-iteration-1.json: ${sumNorm}/75`);
}

main();
