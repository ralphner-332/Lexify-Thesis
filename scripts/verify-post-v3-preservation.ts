import { PrismaClient } from '@prisma/client';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';

const prisma = new PrismaClient();

async function main() {
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expert = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const expertScoreSum = await prisma.expertEvaluation.aggregate({
    where: { isDemo: false },
    _sum: { numericalScore: true },
    _avg: { numericalScore: true },
    _min: { numericalScore: true },
    _max: { numericalScore: true },
  });
  const v2Official = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v2ScoreSum = await prisma.evaluation.aggregate({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    _sum: { numericalScore: true }
  });
  const v3Official = await prisma.evaluation.count({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3ScoreSum = await prisma.evaluation.aggregate({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    _sum: { numericalScore: true }
  });
  const v3Demo = await prisma.evaluation.count({
    where: { researchVersion: 'V3', isDemo: true },
  });
  const questionsCount = await prisma.question.count({ where: { testSet: 'TEST_1' } });

  const canonicalSessions = await prisma.assessmentSession.findMany({
    where: {
      isDemo: false,
      status: 'SUBMITTED',
      id: { in: CANONICAL_STUDENT_REGISTRY.map((c) => c.sessionId) },
    },
    include: {
      drafts: true,
    },
  });
  const totalCanonicalDrafts = canonicalSessions.reduce((acc, s) => acc + s.drafts.length, 0);

  console.log('--- POST-V3 COMPREHENSIVE DATABASE PRESERVATION AUDIT ---');
  console.log(`Active Official V1:     ${v1Active} (Target: 315)`);
  console.log(`Superseded V1:          ${v1Superseded} (Target: 21)`);
  console.log(`Independent Expert:     ${expert} (Target: 105)`);
  console.log(`Expert Score Sum:       ${expertScoreSum._sum.numericalScore?.toFixed(2)} (Target: 460.93)`);
  console.log(`Expert Mean Score:      ${expertScoreSum._avg.numericalScore?.toFixed(4)} (Target: 4.3898)`);
  console.log(`Expert Range:           ${expertScoreSum._min.numericalScore?.toFixed(2)} - ${expertScoreSum._max.numericalScore?.toFixed(2)} (Target: 0.91 - 4.73)`);
  console.log(`Official V2:            ${v2Official} (Target: 315)`);
  console.log(`Official V2 Score Sum:  ${v2ScoreSum._sum.numericalScore} (Target: 1322.67)`);
  console.log(`Official V3 (isDemo=F): ${v3Official} (Target: 315)`);
  console.log(`Official V3 Score Sum:  ${v3ScoreSum._sum.numericalScore} (Target: 1273.92)`);
  console.log(`Demo V3 (isDemo=T):     ${v3Demo} (Target: 0)`);
  console.log(`Questions (TEST_1):     ${questionsCount} (Target: 15)`);
  console.log(`Canonical Submissions:  ${totalCanonicalDrafts} (Target: 105 across 7 sessions)`);

  const passed = (
    v1Active === 315 &&
    v1Superseded === 21 &&
    expert === 105 &&
    Math.abs((expertScoreSum._sum.numericalScore || 0) - 460.93) < 0.01 &&
    v2Official === 315 &&
    Math.abs((v2ScoreSum._sum.numericalScore || 0) - 1322.67) < 0.01 &&
    v3Official === 315 &&
    Math.abs((v3ScoreSum._sum.numericalScore || 0) - 1273.92) < 0.01 &&
    v3Demo === 0 &&
    questionsCount === 15 &&
    canonicalSessions.length === 7 &&
    totalCanonicalDrafts === 105
  );

  if (!passed) {
    console.error('CRITICAL: Database preservation check failed!');
    process.exit(1);
  } else {
    console.log('SUCCESS: All historical counts, V3 official counts, scores, questions, and submissions perfectly preserved!');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
