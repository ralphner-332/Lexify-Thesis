import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function getPromptFor(code: string) {
  const q = await prisma.question.findFirst({ where: { code } });
  const activeRubric = await RubricService.getActiveRubric();
  const rubricSnapshot = activeRubric!.criteria;
  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const gemmaConfig = modelConfigs.find(m => m.modelSlot === 'MODEL_C')!;

  const questionSnapshot = {
    ...q,
    legalSources: JSON.parse(q!.legalSources || '[]'),
    statutoryElements: JSON.parse(q!.statutoryElements || '[]'),
    caseCitations: JSON.parse(q!.caseCitations || '[]'),
    conceptVariations: JSON.parse(q!.conceptVariations || '[]'),
    relevantProvisions: JSON.parse(q!.relevantProvisions || '[]'),
  };

  const validatedEvidence = {
    answerEvidence: ['Stance'],
    ruleEvidence: ['Rule text'],
    applicationEvidence: ['App text'],
    conclusionEvidence: ['Concl text'],
  };

  const structuralFormMetadata = {
    paragraphCount: 4,
    nonEmptyParagraphCount: 4,
    wordCount: 140,
    sentenceCount: 7,
    hasDistinctParagraphs: true,
  };

  return (AiEvaluatorService as any).buildPass2ScoringPrompt(
    questionSnapshot,
    rubricSnapshot,
    gemmaConfig.systemInstructions,
    validatedEvidence,
    structuralFormMetadata,
    'STANDARD',
    []
  );
}

async function main() {
  const p1 = await getPromptFor('TEST1-Q01');
  const sections = p1.split('===');
  console.log(`Prompt has ${sections.length} sections:\n`);
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const header = sec.substring(0, 40).replace(/\n/g, ' ');
    console.log(`Section ${i} [${header.padEnd(42)}]: ${sec.length} chars`);
  }
}

main().finally(() => prisma.$disconnect());
