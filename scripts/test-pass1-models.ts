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

async function main() {
  const targetCodes = ['TEST1-Q01', 'TEST1-Q02', 'TEST1-Q04', 'TEST1-Q05', 'TEST1-Q09'];
  const qs = await prisma.question.findMany({
    where: { code: { in: targetCodes } },
    orderBy: { code: 'asc' }
  });

  const models = ['llama3.2:3b', 'phi4-mini:3.8b', 'gemma2:2b'];

  for (const q of qs) {
    console.log(`\n======================================================`);
    console.log(`QUESTION: ${q.code} - ${q.title}`);
    console.log(`STUDENT (LAWYER) ANSWER:\n${q.modelAnswer}\n`);

    const prompt = AiEvaluatorService.buildPass1ExtractionPrompt(q.modelAnswer);

    for (const m of models) {
      console.log(`--- Model: ${m} ---`);
      try {
        const raw = await callOllama(m, prompt);
        console.log(`Raw output:\n${raw.trim()}`);
        const parsed = repairJsonString(raw);
        console.log(`Parsed keys:`, Object.keys(parsed));
        console.log(`answerEvidence:`, parsed.answerEvidence);
        console.log(`applicationEvidence:`, parsed.applicationEvidence);
        console.log(`conclusionEvidence:`, parsed.conclusionEvidence);
      } catch (err: any) {
        console.error(`Error calling ${m}:`, err.message);
      }
    }
  }
}

main().finally(() => prisma.$disconnect());
