import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrate() {
  console.log('=== STARTING AGENT VERSION CONSOLIDATION MIGRATION ===');

  const oldV1Id = '79e43338-7b7d-4d2b-9c96-b8b0aec2f574';
  const officialV2Id = '8dc6b8dd-42a8-47a4-9eb6-4c75a532aa96';

  // 1. Verify existence and counts before transaction
  const oldV1 = await prisma.agentVersion.findUnique({ where: { id: oldV1Id } });
  const officialV2 = await prisma.agentVersion.findUnique({ where: { id: officialV2Id } });

  if (!oldV1) {
    throw new Error(`Old V1 record (${oldV1Id}) not found!`);
  }
  if (!officialV2) {
    throw new Error(`Official V2 record (${officialV2Id}) not found!`);
  }

  const oldV1Evals = await prisma.evaluation.count({ where: { agentVersionId: oldV1Id } });
  if (oldV1Evals > 0) {
    throw new Error(`Safety violation: Old V1 has ${oldV1Evals} evaluations! Aborting.`);
  }

  const officialV2Evals = await prisma.evaluation.count({ where: { agentVersionId: officialV2Id } });
  if (officialV2Evals !== 45) {
    throw new Error(`Safety violation: Expected 45 evaluations on official evaluator, found ${officialV2Evals}! Aborting.`);
  }

  console.log('Pre-conditions verified successfully:');
  console.log(`- Old V1 (${oldV1.versionTag}): ${oldV1Evals} evaluations`);
  console.log(`- Official V2 (${officialV2.versionTag}): ${officialV2Evals} evaluations`);

  // 2. Perform consolidation inside a transaction
  await prisma.$transaction(async (tx) => {
    // A. Reconcile parent reference on official evaluator
    console.log('Step A: Clearing parent reference on official evaluator...');
    await tx.agentVersion.update({
      where: { id: officialV2Id },
      data: {
        parentVersionId: null,
      },
    });

    // B. Delete the old V1 baseline record
    console.log('Step B: Deleting old baseline evaluator record...');
    await tx.agentVersion.delete({
      where: { id: oldV1Id },
    });

    // C. Update official evaluator to V1 (Official Evaluator)
    console.log('Step C: Renaming official evaluator to V1...');
    await tx.agentVersion.update({
      where: { id: officialV2Id },
      data: {
        versionTag: 'V1',
        label: 'Agent Version 1.0 (Official Evaluator)',
        isActive: true,
        isLocked: true,
      },
    });

    // D. Record an audit log for traceability
    console.log('Step D: Writing consolidation audit log...');
    await tx.auditLog.create({
      data: {
        action: 'AGENT_VERSION_CONSOLIDATED_TO_OFFICIAL_V1',
        entityType: 'AGENT_VERSION',
        entityId: officialV2Id,
        details: JSON.stringify({
          previousVersionTag: 'V2',
          newVersionTag: 'V1',
          retainedUUID: officialV2Id,
          deletedBaselineUUID: oldV1Id,
          preservedEvaluationsCount: officialV2Evals,
          timestamp: new Date().toISOString(),
        }),
        isDemo: false,
      },
    });
  });

  console.log('\n=== MIGRATION COMPLETED SUCCESSFULLY ===');

  // 3. Post-migration verification
  const remainingVersions = await prisma.agentVersion.findMany();
  console.log(`Remaining agent versions count: ${remainingVersions.length}`);
  for (const v of remainingVersions) {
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

  const postEvalsCount = await prisma.evaluation.count({ where: { agentVersionId: officialV2Id } });
  console.log(`Evaluations linked to retained official evaluator (${officialV2Id}): ${postEvalsCount}`);

  // Check joined evaluation record sample
  const sampleEval = await prisma.evaluation.findFirst({
    where: { agentVersionId: officialV2Id },
    include: { agentVersion: true },
  });
  console.log('Sample evaluation joined version tag:', sampleEval?.agentVersion?.versionTag);
  console.log('Sample evaluation joined version label:', sampleEval?.agentVersion?.label);
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
