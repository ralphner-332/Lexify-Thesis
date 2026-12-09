import { PrismaClient } from '@prisma/client';
import { TextAnalysisService } from '../src/services/text-analysis.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  const qs = await prisma.question.findMany({
    where: { code: { startsWith: 'TEST1-' } },
    orderBy: { code: 'asc' }
  });

  for (const q of qs) {
    const stripped = stripHeaders(q.modelAnswer);
    const sem = TextAnalysisService.analyzeSemantic(stripped, q, 'STANDARD');
    console.log(`[${q.code}] hasDirectStance: ${sem.hasDirectStance} | hasFactSynthesis: ${sem.hasFactSynthesis} | hasExplicitConcl: ${sem.hasExplicitConclusion}`);
    if (!sem.hasDirectStance) {
      console.log(`   --> FAILED STANCE on: "${stripped.substring(0, 100).replace(/\n/g, ' ')}"`);
    }
  }
}

main().finally(() => prisma.$disconnect());
