import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const s1 = CANONICAL_STUDENT_REGISTRY.find(s => s.code === 'Student-01')!;
  const q6 = (await prisma.question.findFirst({ where: { code: 'TEST1-Q06' } }))!;

  // 1. Student answer
  const draft = await prisma.studentAnswerDraft.findFirst({
    where: { sessionId: s1.sessionId, questionId: q6.id }
  });

  // 2. Expert Evaluation
  const expert = await prisma.expertEvaluation.findFirst({
    where: { sessionId: s1.sessionId, questionId: q6.id }
  });

  // 3. V2 Evaluations
  const v2 = await prisma.evaluation.findMany({
    where: { sessionId: s1.sessionId, questionId: q6.id, researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
    orderBy: { modelSlot: 'asc' }
  });

  // 4. V3 Evaluations
  const v3 = await prisma.evaluation.findMany({
    where: { sessionId: s1.sessionId, questionId: q6.id, researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
    orderBy: { modelSlot: 'asc' }
  });

  const q6CaseStudy = {
    studentCode: 'Student-01',
    questionCode: 'TEST1-Q06',
    questionTitle: q6.title,
    studentAnswer: draft?.answerText,
    expert: {
      score: expert?.numericalScore,
      maxScore: expert?.maxScore,
      criterionScores: expert?.criterionScores ? JSON.parse(expert.criterionScores) : null,
      scoringBasis: expert?.scoringBasis,
      qualitativeComments: expert?.qualitativeComments,
    },
    v2: v2.map(ev => ({
      slot: ev.modelSlot,
      model: ev.modelFamily,
      exactModelId: ev.exactModelId,
      score: ev.numericalScore,
      criterionScores: ev.criterionScores ? JSON.parse(ev.criterionScores) : null,
      scoringBasis: ev.scoringBasis,
      strengths: ev.strengths ? JSON.parse(ev.strengths) : null,
      missingElements: ev.missingElements ? JSON.parse(ev.missingElements) : null,
      areasForImprovement: ev.areasForImprovement ? JSON.parse(ev.areasForImprovement) : null,
      reviewFlags: ev.reviewFlags ? JSON.parse(ev.reviewFlags) : null,
    })),
    v3: v3.map(ev => ({
      slot: ev.modelSlot,
      model: ev.modelFamily,
      exactModelId: ev.exactModelId,
      score: ev.numericalScore,
      criterionScores: ev.criterionScores ? JSON.parse(ev.criterionScores) : null,
      scoringBasis: ev.scoringBasis,
      strengths: ev.strengths ? JSON.parse(ev.strengths) : null,
      missingElements: ev.missingElements ? JSON.parse(ev.missingElements) : null,
      areasForImprovement: ev.areasForImprovement ? JSON.parse(ev.areasForImprovement) : null,
      reviewFlags: ev.reviewFlags ? JSON.parse(ev.reviewFlags) : null,
      lexicalAnalysis: ev.lexicalAnalysis ? JSON.parse(ev.lexicalAnalysis) : null,
      semanticAnalysis: ev.semanticAnalysis ? JSON.parse(ev.semanticAnalysis) : null,
    })),
  };

  fs.writeFileSync('reports/q06_case_study_raw.json', JSON.stringify(q6CaseStudy, null, 2), 'utf8');
  console.log('Saved Q06 case study to reports/q06_case_study_raw.json');

  const samplePairs = [
    { studentCode: 'Student-01', qCode: 'TEST1-Q01' },
    { studentCode: 'Student-02', qCode: 'TEST1-Q04' },
    { studentCode: 'Student-03', qCode: 'TEST1-Q10' },
    { studentCode: 'Student-05', qCode: 'TEST1-Q11' },
    { studentCode: 'Student-07', qCode: 'TEST1-Q15' },
  ];

  const broaderSample: any[] = [];
  for (const pair of samplePairs) {
    const st = CANONICAL_STUDENT_REGISTRY.find(s => s.code === pair.studentCode)!;
    const qu = (await prisma.question.findFirst({ where: { code: pair.qCode } }))!;

    const sAns = await prisma.studentAnswerDraft.findFirst({
      where: { sessionId: st.sessionId, questionId: qu.id }
    });
    const exp = await prisma.expertEvaluation.findFirst({
      where: { sessionId: st.sessionId, questionId: qu.id }
    });
    const evV2 = await prisma.evaluation.findMany({
      where: { sessionId: st.sessionId, questionId: qu.id, researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
      orderBy: { modelSlot: 'asc' }
    });
    const evV3 = await prisma.evaluation.findMany({
      where: { sessionId: st.sessionId, questionId: qu.id, researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
      orderBy: { modelSlot: 'asc' }
    });

    broaderSample.push({
      pair,
      questionTitle: qu.title,
      studentAnswer: sAns?.answerText,
      expert: {
        score: exp?.numericalScore,
        criterionScores: exp?.criterionScores ? JSON.parse(exp.criterionScores) : null,
        scoringBasis: exp?.scoringBasis,
        qualitativeComments: exp?.qualitativeComments,
      },
      v2: evV2.map(e => ({
        slot: e.modelSlot,
        score: e.numericalScore,
        criterionScores: e.criterionScores ? JSON.parse(e.criterionScores) : null,
        scoringBasis: e.scoringBasis,
        strengths: e.strengths ? JSON.parse(e.strengths) : null,
        missingElements: e.missingElements ? JSON.parse(e.missingElements) : null,
        areasForImprovement: e.areasForImprovement ? JSON.parse(e.areasForImprovement) : null,
      })),
      v3: evV3.map(e => ({
        slot: e.modelSlot,
        score: e.numericalScore,
        criterionScores: e.criterionScores ? JSON.parse(e.criterionScores) : null,
        scoringBasis: e.scoringBasis,
        strengths: e.strengths ? JSON.parse(e.strengths) : null,
        missingElements: e.missingElements ? JSON.parse(e.missingElements) : null,
        areasForImprovement: e.areasForImprovement ? JSON.parse(e.areasForImprovement) : null,
        reviewFlags: e.reviewFlags ? JSON.parse(e.reviewFlags) : null,
      })),
    });
  }

  fs.writeFileSync('reports/broader_sample_evals_raw.json', JSON.stringify(broaderSample, null, 2), 'utf8');
  console.log('Saved broader sample to reports/broader_sample_evals_raw.json');
}

main().catch(console.error).finally(() => prisma.$disconnect());
