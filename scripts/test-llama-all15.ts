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
  const qs = await prisma.question.findMany({
    where: { code: { startsWith: 'TEST1-' } },
    orderBy: { code: 'asc' }
  });

  console.log('Testing Llama 3.2 3B Pass 1 extractions across all 15 questions:');

  for (const q of qs) {
    const prompt = AiEvaluatorService.buildPass1ExtractionPrompt(q.modelAnswer);
    const raw = await callOllama('llama3.2:3b', prompt);
    const parsed = repairJsonString(raw);
    const rawAns = parsed?.answerEvidence || [];
    
    // Test current validateSpans logic:
    const currentValid: string[] = [];
    const fixedValid: string[] = [];
    
    for (const item of (Array.isArray(rawAns) ? rawAns : [rawAns])) {
      if (typeof item !== 'string') continue;
      const clean = extractCleanStudentSpan(item);
      if (verifyStrictStudentSpan(clean, q.modelAnswer)) {
        const words = clean.split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
          currentValid.push(clean);
        }
        // If allowing single-word affirmative/negative/legal stance:
        if (words.length >= 1) {
          fixedValid.push(clean);
        }
      }
    }

    console.log(`[${q.code}] rawAns: ${JSON.stringify(rawAns)} | currentValid (>=2 words): ${JSON.stringify(currentValid)} | fixedValid (>=1 word): ${JSON.stringify(fixedValid)}`);
  }
}

main().finally(() => prisma.$disconnect());
