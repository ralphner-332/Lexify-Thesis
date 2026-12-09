import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const oldEvals = await prisma.evaluation.findMany({
    where: {
      sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
      modelSlot: 'MODEL_C',
    },
    orderBy: { createdAt: 'asc' },
  });

  const postFixPath = path.join(process.cwd(), 'exports', 'preliminary-test-post-fix.json');
  const postFixData = JSON.parse(fs.readFileSync(postFixPath, 'utf-8'));
  const newGemma = postFixData.filter((d: any) => d.modelSlot === 'MODEL_C');

  console.log('Question | Old Raw | Old Norm | New Raw | New Norm | Old (F/A/R/Ap/C) | New (F/A/R/Ap/C)');
  console.log('----------------------------------------------------------------------------------------');

  for (const oldEv of oldEvals) {
    const snap = JSON.parse(oldEv.questionSnapshot);
    const code = snap.code;
    const oldCrits = JSON.parse(oldEv.criterionScores || '[]');
    const oF = oldCrits.find((c: any) => c.criterionName === 'Form')?.score ?? 0;
    const oA = oldCrits.find((c: any) => c.criterionName === 'Answer')?.score ?? 0;
    const oR = oldCrits.find((c: any) => c.criterionName === 'Rule')?.score ?? 0;
    const oAp = oldCrits.find((c: any) => c.criterionName === 'Application')?.score ?? 0;
    const oC = oldCrits.find((c: any) => c.criterionName === 'Conclusion')?.score ?? 0;

    const newEv = newGemma.find((d: any) => d.questionCode === code);
    const nF = newEv?.formScore ?? 0;
    const nA = newEv?.answerScore ?? 0;
    const nR = newEv?.ruleScore ?? 0;
    const nAp = newEv?.applicationScore ?? 0;
    const nC = newEv?.conclusionScore ?? 0;

    const oldNorm = Math.round((oldEv.numericalScore / 100) * 5);
    const newNorm = newEv?.normalizedScore ?? 0;
    console.log(
      `${code.padEnd(9)} | ${String(oldEv.numericalScore).padStart(3)}%   | ${oldNorm}/5      | ${String(newEv?.rawPercentage).padStart(3)}%   | ${newNorm}/5      | ${oF}/${oA}/${oR}/${oAp}/${oC} | ${nF}/${nA}/${nR}/${nAp}/${nC}`
    );
  }

  console.log('\n================================================================================');
  console.log('QUESTION-BY-QUESTION EVIDENCE COMPARISON (OLD vs NEW)');
  console.log('================================================================================');

  for (const oldEv of oldEvals) {
    const snap = JSON.parse(oldEv.questionSnapshot);
    const code = snap.code;
    const oldCrits = JSON.parse(oldEv.criterionScores || '[]');
    const newEv = newGemma.find((d: any) => d.questionCode === code);

    console.log(`\n------------------- [${code}] ${snap.title} -------------------`);
    ['Answer', 'Rule', 'Application', 'Conclusion'].forEach(critName => {
      const oCrit = oldCrits.find((c: any) => c.criterionName?.toLowerCase() === critName.toLowerCase());
      console.log(`[${critName.toUpperCase()}]`);
      console.log(`  OLD (${oCrit?.score} pts): ${oCrit?.evidence || 'NONE'}`);
      // In new JSON, let's see what was recorded
      if (critName === 'Answer') {
        console.log(`  NEW (${newEv?.answerScore} pts): ${newEv?.answerEvidence || 'NONE'}`);
      }
    });
  }
}

main().finally(() => prisma.$disconnect());
