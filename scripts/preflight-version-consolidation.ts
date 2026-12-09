import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('=== STEP 1: INSPECT AGENT VERSIONS ===');
  const versions = await prisma.agentVersion.findMany();
  console.log('All agent versions:');
  for (const v of versions) {
    console.log({
      id: v.id,
      versionTag: v.versionTag,
      label: v.label,
      isActive: v.isActive,
      isLocked: v.isLocked,
      parentVersionId: v.parentVersionId,
      createdAt: v.createdAt,
    });
  }

  const oldV1Id = '79e43338-7b7d-4d2b-9c96-b8b0aec2f574';
  const currentV2Id = '8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96';

  console.log('\n=== STEP 2: CHECK EVALUATION COUNTS ===');
  const oldV1Evals = await prisma.evaluation.count({ where: { agentVersionId: oldV1Id } });
  const currentV2Evals = await prisma.evaluation.count({ where: { agentVersionId: currentV2Id } });
  console.log(`Evaluations linked to Old V1 (${oldV1Id}): ${oldV1Evals}`);
  console.log(`Evaluations linked to Current V2 (${currentV2Id}): ${currentV2Evals}`);

  console.log('\n=== STEP 3: CHECK OTHER REFERENCES ===');
  const refinementWithOld = await prisma.refinementLog.count({
    where: {
      OR: [
        { agentVersionId: oldV1Id },
        { agentVersionId: 'V1' },
        { resultingAgentVersionId: oldV1Id },
      ],
    },
  });
  console.log(`RefinementLogs referencing Old V1: ${refinementWithOld}`);

  const finalReviewsWithOld = await prisma.finalEvaluationReview.count({
    where: { agentVersionId: oldV1Id },
  });
  console.log(`FinalEvaluationReviews referencing Old V1 ID: ${finalReviewsWithOld}`);

  const auditLogsWithOld = await prisma.auditLog.count({
    where: {
      OR: [
        { entityId: oldV1Id },
        { details: { contains: oldV1Id } },
      ],
    },
  });
  console.log(`AuditLogs referencing Old V1: ${auditLogsWithOld}`);

  const evalJobsWithOld = await prisma.evaluationJob.count();
  console.log(`EvaluationJobs count: ${evalJobsWithOld}`);

  console.log('\n=== STEP 4: VERIFY CURRENT V2 PARENT REFERENCE ===');
  const v2Record = versions.find(v => v.id === currentV2Id);
  console.log('V2 parentVersionId:', v2Record?.parentVersionId);
}

main().catch(console.error).finally(() => prisma.$disconnect());
