import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  console.log(`Checking Pass 1 Validated Evidence for all ${questions.length} questions:\n`);

  for (const q of questions) {
    const studentText = stripHeaders(q.modelAnswer);
    // Call Pass 1 extraction logic (we can mock pass1Parsed from headings or run extraction)
    const normalizedText = studentText.replace(/\n(?=(Answer|Rule|Application|Conclusion):)/gi, '\n\n');
    const paragraphs = normalizedText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

    console.log(`[${q.code}] ${q.title}`);
    console.log(`  Paragraphs: ${paragraphs.length}`);
  }
}

main().finally(() => prisma.$disconnect());
