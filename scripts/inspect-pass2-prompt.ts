import * as http from 'http';
import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function callOllama(prompt: string): Promise<string> {
  const reqData = JSON.stringify({
    model: 'gemma2:2b',
    prompt,
    stream: false,
    options: { temperature: 0.2 },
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
  const q = await prisma.question.findFirst({ where: { code: 'TEST1-Q02' } });
  if (!q) return;

  const activeRubric = await RubricService.getActiveRubric();
  const rubricSnapshot = activeRubric!.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const gemmaConfig = modelConfigs.find(m => m.modelSlot === 'MODEL_C')!;

  const questionSnapshot = {
    ...q,
    legalSources: JSON.parse(q.legalSources || '[]'),
    statutoryElements: JSON.parse(q.statutoryElements || '[]'),
    caseCitations: JSON.parse(q.caseCitations || '[]'),
    conceptVariations: JSON.parse(q.conceptVariations || '[]'),
    relevantProvisions: JSON.parse(q.relevantProvisions || '[]'),
  };

  const studentText = stripHeaders(q.modelAnswer);

  const validatedEvidence = {
    answerEvidence: [
      'No, a partnership was not formed among A, B, and C by reason of their co-ownership and division of the payments derived from the property.'
    ],
    ruleEvidence: [
      'Under Article 1769(2) of the Civil Code, co-ownership or co-possession does not by itself establish a partnership, regardless of whether the co-owners or co-possessors share any profits made from the use of the property.'
    ],
    applicationEvidence: [
      'Here, A, B, and C inherited the land as co-owners and allowed D to use it as a parking area. They divided the resulting payments according to their respective ownership shares. They did not agree to contribute the land to a common fund or to operate a business as partners.',
      'Therefore, their co-ownership and division of the payments did not by themselves establish a partnership.'
    ],
    conclusionEvidence: [
      'Thus, A, B, and C remained co-owners of the land, and no partnership arose from their sharing of the payments derived from its use.'
    ]
  };

  const structuralFormMetadata = {
    paragraphCount: 4,
    nonEmptyParagraphCount: 4,
    wordCount: 148,
    sentenceCount: 7,
    hasDistinctParagraphs: true,
  };

  let prompt = (AiEvaluatorService as any).buildPass2ScoringPrompt(
    questionSnapshot,
    rubricSnapshot,
    gemmaConfig.systemInstructions,
    validatedEvidence,
    structuralFormMetadata,
    'STANDARD',
    []
  );

  // Inject full student essay text right before the validated evidence section
  prompt = prompt.replace(
    '=== STUDENT SUBMISSION EVIDENCE (PASS 1 VALIDATED) ===',
    `=== STUDENT'S WRITTEN ESSAY SUBMISSION ===\n"""\n${studentText}\n"""\n\n=== VERIFIED ARAC EVIDENCE EXTRACTED FROM SUBMISSION (PASS 1) ===`
  );

  console.log('Calling Gemma 2 2B with prompt containing full essay + evidence...');
  const res = await callOllama(prompt);
  console.log('--- GEMMA RESPONSE ---');
  console.log(res);
}

main().finally(() => prisma.$disconnect());
