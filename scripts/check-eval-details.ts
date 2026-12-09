import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function main() {
  const ev = await prisma.evaluation.findFirst({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243', modelSlot: 'MODEL_C' }
  });
  console.log('Old DB flags:', ev?.reviewFlags);
  console.log('Old DB scoringBasis:', ev?.scoringBasis);

  const postFix = JSON.parse(fs.readFileSync('exports/preliminary-test-post-fix.json', 'utf8'));
  const pfC = postFix.find((d: any) => d.modelSlot === 'MODEL_C');
  console.log('\nPost fix elapsed:', pfC.elapsedSeconds);
  console.log('Post fix scoringBasis:', pfC.scoringBasis);

  const iter1 = JSON.parse(fs.readFileSync('exports/ground-truth-iteration-1.json', 'utf8'));
  const it1C = iter1[0]?.evaluations?.MODEL_C;
  console.log('\nIter 1 elapsed:', it1C?.elapsedSeconds);
  console.log('Iter 1 scoringBasis:', it1C?.scoringBasis);
}

main().finally(() => prisma.$disconnect());
