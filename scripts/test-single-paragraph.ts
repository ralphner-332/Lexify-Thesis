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

function toSingleParagraph(text: string): string {
  return text
    .replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const q2 = await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } });
  if (!q2) return;

  const singlePara = toSingleParagraph(q2.modelAnswer);
  console.log('=== SINGLE PARAGRAPH INPUT (TEST1-Q02) ===\n', singlePara);

  const prompt = AiEvaluatorService.buildPass1ExtractionPrompt(singlePara);

  for (const model of ['llama3.2:3b', 'phi4-mini:3.8b', 'gemma2:2b']) {
    console.log(`\n--- Model: ${model} ---`);
    const raw = await callOllama(model, prompt);
    console.log(raw);
  }
}

main().finally(() => prisma.$disconnect());
