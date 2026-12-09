import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';
import { EvaluationDTO } from '../src/dto/evaluation.dto';

const prisma = new PrismaClient();

async function main() {
  console.log('=== INVESTIGATING ALL EVALUATIONS FOR STUDENT-01 TEST1-Q06 ===\n');

  const s1 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-01')!;
  const q6 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } }))!;

  console.log(`Student: ${s1.code} (${s1.name})`);
  console.log(`Session ID: ${s1.sessionId}`);
  console.log(`Question: ${q6.code} (ID: ${q6.id})\n`);

  const allEvals = await prisma.evaluation.findMany({
    where: { sessionId: s1.sessionId, questionId: q6.id },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Total evaluation records found: ${allEvals.length}\n`);

  for (let i = 0; i < allEvals.length; i++) {
    const e = allEvals[i];
    const criteria = typeof e.criterionScores === 'string' ? JSON.parse(e.criterionScores) : e.criterionScores;
    const studentDto = EvaluationDTO.toStudentDTO(e);

    console.log(`--------------------------------------------------------------------------------`);
    console.log(`Record #${i + 1}:`);
    console.log(`  Evaluation ID:    ${e.id}`);
    console.log(`  Model Slot:       ${e.modelSlot}`);
    console.log(`  Model Family:     ${e.modelFamily}`);
    console.log(`  Exact Model ID:   ${e.exactModelId}`);
    console.log(`  Research Version: ${e.researchVersion}`);
    console.log(`  Dataset Type:     ${e.datasetType}`);
    console.log(`  isDemo:           ${e.isDemo}`);
    console.log(`  Rubric ID:        ${e.rubricId}`);
    console.log(`  Rubric Version:   ${e.rubricVersion}`);
    console.log(`  Numerical Score:  ${e.numericalScore}`);
    console.log(`  Student DTO Final:${studentDto.finalScore}`);
    console.log(`  Student DTO Round:${studentDto.roundedScore}`);
    console.log(`  Created At:       ${e.createdAt}`);
    console.log(`  Criteria count:   ${Array.isArray(criteria) ? criteria.length : 0}`);
    if (Array.isArray(criteria)) {
      console.log(`  Criteria Details:`, criteria.map((c: any) => `${c.criterionName}: ${c.score}/${c.maxPoints}`).join(', '));
    }
    console.log(`  Scoring Basis Snippet: ${e.scoringBasis?.slice(0, 120)}...`);
  }

  // Now simulate what EvaluationService.getStudentSessionEvaluations does:
  console.log('\n================================================================================');
  console.log('SIMULATING CURRENT EvaluationService.getStudentSessionEvaluations:');
  console.log('================================================================================');

  const session = await prisma.assessmentSession.findUnique({
    where: { id: s1.sessionId },
  });
  const evals = await prisma.evaluation.findMany({
    where: { sessionId: s1.sessionId },
  });

  const qEvals = evals.filter((e) => e.questionId === q6.id);
  console.log(`qEvals for Q06 found: ${qEvals.length}`);

  for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
    const chosen = qEvals.find((e) => e.modelSlot === slot);
    if (chosen) {
      const sDto = EvaluationDTO.toStudentDTO(chosen);
      console.log(`Slot ${slot}: Picked Eval ID: ${chosen.id}`);
      console.log(`  ResearchVersion: ${chosen.researchVersion}, NumericalScore: ${chosen.numericalScore}`);
      console.log(`  StudentDTO Score: ${sDto.finalScore ?? sDto.roundedScore} / 5.00`);
      const c = typeof chosen.criterionScores === 'string' ? JSON.parse(chosen.criterionScores) : chosen.criterionScores;
      if (Array.isArray(c)) {
        console.log(`  Criteria:`, c.map((x: any) => `${x.criterionName}: ${x.score}/${x.maxPoints}`).join(', '));
      }
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
