import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  const q = await prisma.question.findFirst({ where: { code: 'TEST1-Q01' } });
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
    answerEvidence: ['No. A partnership was not created between Alyssa and Bam.'],
    ruleEvidence: [
      'Under Article 1767 of the Civil Code, a partnership requires an agreement to contribute money, property, or industry to a common fund with the intention of dividing profits.',
      'In Santiago v. Garcia, G.R. No. 228356, March 9, 2020, the Supreme Court held that there must be an unmistakable intention to form a partnership and that the absence of profit sharing and mutual agency militates against its existence.'
    ],
    applicationEvidence: [
      'Here, Alyssa was entitled only to fixed monthly interest and the return of her principal. She did not agree to share profits or losses and had no authority to bind Bam in the ordinary course of the lending business.'
    ],
    conclusionEvidence: ['Thus, Alyssa and Bam did not form a partnership.']
  };

  const structuralFormMetadata = {
    paragraphCount: 4,
    nonEmptyParagraphCount: 4,
    wordCount: 136,
    sentenceCount: 7,
    hasDistinctParagraphs: true,
  };

  const prompt = (AiEvaluatorService as any).buildPass2ScoringPrompt(
    questionSnapshot,
    rubricSnapshot,
    gemmaConfig.systemInstructions,
    validatedEvidence,
    structuralFormMetadata,
    'STANDARD',
    []
  );

  console.log('PROMPT LENGTH:', prompt.length);
  console.log('--- FIRST 500 CHARS ---');
  console.log(prompt.substring(0, 500));
  console.log('\n--- SECTION WITH EVIDENCE ---');
  const evIdx = prompt.indexOf('=== STUDENT SUBMISSION EVIDENCE');
  console.log(prompt.substring(evIdx, evIdx + 600));
}

main().finally(() => prisma.$disconnect());
