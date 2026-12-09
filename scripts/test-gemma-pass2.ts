import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  const q = await prisma.question.findFirst({ where: { code: 'TEST1-Q05' } });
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

  console.log('Running evaluation on TEST1-Q01 for Gemma...');
  const res = await AiEvaluatorService.evaluateAnswer({
    questionSnapshot,
    modelConfigSnapshot: gemmaConfig as any,
    rubricSnapshot,
    systemInstructions: gemmaConfig.systemInstructions,
    studentAnswer: studentText,
    isDemo: true,
    accuracyLevel: 'STANDARD',
  });

  console.log('\n=== EVALUATION RESULT ===');
  console.log('Form:', res.formScore);
  console.log('Answer:', res.answerScore);
  console.log('Rule:', res.ruleScore);
  console.log('Application:', res.applicationScore);
  console.log('Conclusion:', res.conclusionScore);
  console.log('WeightedPercentage:', res.weightedPercentage);
  console.log('\n=== CRITERION SCORES ===');
  for (const c of res.criterionScores) {
    console.log(`[${c.criterionName}] Score: ${c.score}/${c.maxPoints}`);
    console.log(`  Reasoning: ${c.reasoning}`);
    console.log(`  Evidence: ${c.evidence}`);
    console.log(`  Deficiencies: ${c.deficiencies}`);
  }

  console.log('\n=== PASS 1 VALIDATED EVIDENCE ===');
  console.log((res as any).pass1ValidatedEvidence);

  console.log('\n=== RAW PASS 2 OUTPUT ===');
  console.log((res as any).pass2RawOutput);
}

main().finally(() => prisma.$disconnect());
