import { PrismaClient } from '@prisma/client';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';
import { ModelConfigService } from '../src/services/model-config.service';
import { RubricService } from '../src/services/rubric.service';

const prisma = new PrismaClient();

function stripHeaders(t: string): string {
  return t.replace(/^(ANSWER|RULE|APPLICATION|CONCLUSION):\s*/gim, '').trim();
}

async function main() {
  console.log('Testing updated evaluator pipeline on target questions...\n');

  const activeRubric = await RubricService.getActiveRubric();
  const rubricSnapshot = activeRubric!.criteria;

  const modelConfigs = await ModelConfigService.getAllModelConfigs();
  const sortedModels = [...modelConfigs].sort((a, b) => a.modelSlot.localeCompare(b.modelSlot));

  const targetCodes = ['TEST1-Q01', 'TEST1-Q02', 'TEST1-Q04', 'TEST1-Q05', 'TEST1-Q09'];
  const questions = await prisma.question.findMany({
    where: { code: { in: targetCodes } },
    orderBy: { code: 'asc' }
  });

  for (const q of questions) {
    const questionSnapshot = {
      ...q,
      legalSources: JSON.parse(q.legalSources || '[]'),
      statutoryElements: JSON.parse(q.statutoryElements || '[]'),
      caseCitations: JSON.parse(q.caseCitations || '[]'),
      conceptVariations: JSON.parse(q.conceptVariations || '[]'),
      relevantProvisions: JSON.parse(q.relevantProvisions || '[]'),
    };

    const studentText = stripHeaders(q.modelAnswer); // Unlabeled continuous prose as in dashboard

    console.log(`\n=================== ${q.code}: ${q.title} ===================`);
    console.log(`Input (first 100 chars): "${studentText.substring(0, 100).replace(/\n/g, ' ')}"`);

    for (const model of sortedModels) {
      const startTime = Date.now();
      const res = await AiEvaluatorService.evaluateAnswer({
        questionSnapshot,
        modelConfigSnapshot: model as any,
        rubricSnapshot,
        systemInstructions: model.systemInstructions,
        studentAnswer: studentText,
        isDemo: true,
        accuracyLevel: 'STANDARD',
      });
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

      console.log(`[${model.modelSlot}] ${model.researchName} (${elapsed}s):`);
      console.log(`  Scores: Form=${res.formScore}, Answer=${res.answerScore}, Rule=${res.ruleScore}, App=${res.applicationScore}, Concl=${res.conclusionScore} => Total=${res.weightedPercentage}% (Norm: ${res.finalRoundedGrade}/5)`);
      console.log(`  Answer Evidence:`, res.criterionScores.find(c => c.criterionName === 'Answer')?.evidence);
      console.log(`  Application Evidence:`, res.criterionScores.find(c => c.criterionName === 'Application')?.evidence?.substring(0, 80));
    }
  }
}

main().finally(() => prisma.$disconnect());
