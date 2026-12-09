import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('================================================================================');
  console.log('         DATABASE RUBRIC INVENTORY & EVALUATION PROVENANCE AUDIT                ');
  console.log('================================================================================\n');

  // 1. Fetch all rubrics
  const rubrics = await prisma.rubric.findMany({
    include: {
      criteria: { orderBy: { orderIndex: 'asc' } },
      _count: { select: { evaluations: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Found ${rubrics.length} total rubric records in database:\n`);

  for (const r of rubrics) {
    console.log(`--------------------------------------------------------------------------------`);
    console.log(`Rubric ID:             ${r.id}`);
    console.log(`Name:                  ${r.name}`);
    console.log(`Custom Label:          ${r.customLabel}`);
    console.log(`Version:               ${r.version}`);
    console.log(`Target Iteration:      ${r.targetIteration}`);
    console.log(`Category:              ${r.category}`);
    console.log(`Status:                ${r.status} (isActive: ${r.isActive}, isDefault: ${r.isDefault}, isLocked: ${r.isLocked})`);
    console.log(`isResearchApproved:    ${r.isResearchApproved} | isDemo: ${r.isDemo}`);
    console.log(`Parent Rubric ID:      ${r.parentRubricId || 'NONE'}`);
    console.log(`Created At:            ${r.createdAt.toISOString()}`);
    console.log(`Updated At:            ${r.updatedAt.toISOString()}`);
    console.log(`Associated Evals:      ${r._count.evaluations}`);
    console.log(`Criteria Count:        ${r.criteria.length}`);
    for (const c of r.criteria) {
      console.log(`  - [${c.name}] maxPoints: ${c.maxPoints}, weight: ${c.weightPercent}% | desc: "${c.description.slice(0, 60)}..."`);
    }
  }

  // 2. Audit Evaluations by researchVersion and rubricId
  console.log('\n================================================================================');
  console.log('         EVALUATION COUNTS GROUPED BY RESEARCH VERSION & RUBRIC ID              ');
  console.log('================================================================================\n');

  const versions = ['V1', 'V2', 'V3'];
  for (const v of versions) {
    const evals = await prisma.evaluation.findMany({
      where: { researchVersion: v },
      select: {
        id: true,
        rubricId: true,
        agentVersionId: true,
        datasetType: true,
        isDemo: true,
        modelSlot: true,
        exactModelId: true,
      },
    });

    console.log(`--- Research Version: ${v} (Total: ${evals.length}) ---`);
    const byRubric: Record<string, number> = {};
    const byAgent: Record<string, number> = {};
    const byDataset: Record<string, number> = {};
    const byDemo: Record<string, number> = {};
    const byModel: Record<string, number> = {};

    evals.forEach(e => {
      const rId = e.rubricId || 'NULL';
      byRubric[rId] = (byRubric[rId] || 0) + 1;
      const aId = e.agentVersionId || 'NULL';
      byAgent[aId] = (byAgent[aId] || 0) + 1;
      const dType = e.datasetType || 'NULL';
      byDataset[dType] = (byDataset[dType] || 0) + 1;
      const demo = String(e.isDemo);
      byDemo[demo] = (byDemo[demo] || 0) + 1;
      const m = e.exactModelId || e.modelSlot || 'NULL';
      byModel[m] = (byModel[m] || 0) + 1;
    });

    console.log('  By rubricId:        ', byRubric);
    console.log('  By agentVersionId:  ', byAgent);
    console.log('  By datasetType:     ', byDataset);
    console.log('  By isDemo:          ', byDemo);
    console.log('  By model:           ', byModel);
    console.log('');
  }

  // 3. Specifically inspect V2 AgentVersion
  console.log('================================================================================');
  console.log('                     AGENT VERSIONS IN DATABASE                                 ');
  console.log('================================================================================\n');

  const agentVersions = await prisma.agentVersion.findMany({
    orderBy: { createdAt: 'asc' },
  });
  for (const av of agentVersions) {
    console.log(`Agent Version ID:    ${av.id}`);
    console.log(`Version:             ${av.version}`);
    console.log(`Name:                ${av.name}`);
    console.log(`Status:              ${av.status}`);
    console.log(`Architecture:        ${av.architectureType}`);
    console.log(`Created At:          ${av.createdAt.toISOString()}`);
    console.log(`System Prompt:       ${(av.systemPrompt || '').slice(0, 100)}...`);
    console.log('--------------------------------------------------------------------------------');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
