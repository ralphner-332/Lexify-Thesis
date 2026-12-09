import * as http from 'http';
import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService, repairJsonString } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function callOllama(model: string, prompt: string): Promise<string> {
  const reqData = JSON.stringify({
    model,
    prompt,
    stream: false,
    options: { temperature: 0.1 },
  });

  return new Promise<string>((resolve, reject) => {
    const req = http.request(
      'http://127.0.0.1:11434/api/generate',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(reqData),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve(parsed.response);
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.write(reqData);
    req.end();
  });
}

function stripAracHeaders(text: string): string {
  return text.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  const qs = await prisma.question.findMany({
    where: { code: { in: ['TEST1-Q02', 'TEST1-Q03', 'TEST1-Q05'] } },
    orderBy: { code: 'asc' }
  });

  for (const q of qs) {
    const stripped = stripAracHeaders(q.modelAnswer);
    console.log(`\n=================== ${q.code} (STRIPPED HEADINGS) ===================`);
    console.log(stripped);

    const prompt = AiEvaluatorService.buildPass1ExtractionPrompt(stripped);
    const raw = await callOllama('gemma2:2b', prompt);
    console.log('\nGemma raw output:\n', raw);
  }
}

main().finally(() => prisma.$disconnect());
