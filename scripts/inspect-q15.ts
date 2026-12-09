import * as http from 'http';
import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService, repairJsonString, extractCleanStudentSpan, verifyStrictStudentSpan } from '../src/services/ai-evaluator.service';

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
  const evals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243', modelSlot: 'MODEL_A' },
    orderBy: { createdAt: 'asc' }
  });

  for (const ev of evals) {
    const snap = JSON.parse(ev.questionSnapshot);
    if (!['TEST1-Q01', 'TEST1-Q02', 'TEST1-Q04', 'TEST1-Q05'].includes(snap.code)) continue;

    console.log(`\n=================== ${snap.code} ===================`);
    console.log(`studentAnswer:\n"""\n${ev.studentAnswer}\n"""`);

    const prompt = AiEvaluatorService.buildPass1ExtractionPrompt(ev.studentAnswer);
    const raw = await callOllama('llama3.2:3b', prompt);
    console.log('Llama Pass 1 raw output:\n', raw);
    const parsed = repairJsonString(raw);
    console.log('Parsed:', parsed);
  }
}

main().finally(() => prisma.$disconnect());







