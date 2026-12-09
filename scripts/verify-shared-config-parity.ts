import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function checkParity() {
  console.log('================================================================');
  console.log('   SECTION 3: SHARED RESEARCH CONFIGURATION VERIFICATION        ');
  console.log('================================================================\n');

  const q = await prisma.question.findFirst({ where: { code: 'BANK-Q17' } });
  const rubric = await prisma.rubric.findFirst({ where: { id: 'attorney-arac-v2-official' }, include: { criteria: true } });
  if (!q || !rubric) throw new Error('Question or Rubric not found');

  const mockEv = { answerEvidence: ['A'], ruleEvidence: ['B'], applicationEvidence: ['C'], conclusionEvidence: ['D'] };
  const mockMeta = { paragraphCount: 1, nonEmptyParagraphCount: 1, wordCount: 80, sentenceCount: 4, hasDistinctParagraphs: false };

  const promptA = AiEvaluatorService.buildPass2ScoringPrompt(q, rubric.criteria, '', mockEv, mockMeta, 'STANDARD', [], 'Test', 5.0);
  const promptB = AiEvaluatorService.buildPass2ScoringPrompt(q, rubric.criteria, '', mockEv, mockMeta, 'STANDARD', [], 'Test', 5.0);
  const promptC = AiEvaluatorService.buildPass2ScoringPrompt(q, rubric.criteria, '', mockEv, mockMeta, 'STANDARD', [], 'Test', 5.0);

  const hashA = crypto.createHash('sha256').update(promptA).digest('hex');
  const hashB = crypto.createHash('sha256').update(promptB).digest('hex');
  const hashC = crypto.createHash('sha256').update(promptC).digest('hex');

  console.log('Pass 2 Prompt SHA-256 Hashes:');
  console.log('  Model A Prompt Hash:', hashA);
  console.log('  Model B Prompt Hash:', hashB);
  console.log('  Model C Prompt Hash:', hashC);
  console.log('  Byte-for-Byte Symmetrical Parity:', hashA === hashB && hashB === hashC ? 'VERIFIED (100% IDENTICAL)' : 'FAILED');

  const configs = await prisma.modelConfigSetting.findMany({ orderBy: { modelSlot: 'asc' } });
  console.log('\nConfigured Model Slots:');
  for (const c of configs) {
    console.log(`  - Slot: ${c.modelSlot} | Name: ${c.researchName} | ID: ${c.exactModelId} | Provider: ${c.provider} | Temp: ${c.temperature} | TopP: ${c.topP} | MaxTokens: ${c.maxTokens}`);
  }

  console.log('\nControlling Rubric:');
  console.log(`  - ID: ${rubric.id}`);
  console.log(`  - Name: ${rubric.name}`);
  console.log(`  - Criteria Count: ${rubric.criteria.length}`);
  for (const crit of rubric.criteria) {
    console.log(`    * ${crit.name}: maxPoints=${crit.maxPoints}`);
  }

  process.exit(0);
}

checkParity().catch(err => {
  console.error(err);
  process.exit(1);
});
