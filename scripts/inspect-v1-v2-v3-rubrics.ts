import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const ids = ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official', 'default-criminal-law-rubric'];
  for (const id of ids) {
    const r = await prisma.rubric.findUnique({
      where: { id },
      include: { criteria: { orderBy: { orderIndex: 'asc' } } },
    });
    console.log(`================================================================================`);
    console.log(`ID:                  ${r?.id}`);
    console.log(`Name:                ${r?.name}`);
    console.log(`Custom Label:        ${r?.customLabel}`);
    console.log(`Version:             ${r?.version}`);
    console.log(`Target Iteration:    ${r?.targetIteration}`);
    console.log(`Category:            ${r?.category}`);
    console.log(`Status:              ${r?.status}`);
    console.log(`isActive:            ${r?.isActive}`);
    console.log(`isDefault:           ${r?.isDefault}`);
    console.log(`isLocked:            ${r?.isLocked}`);
    console.log(`isResearchApproved:  ${r?.isResearchApproved}`);
    console.log(`isDemo:              ${r?.isDemo}`);
    console.log(`parentRubricId:      ${r?.parentRubricId}`);
    console.log(`Created At:          ${r?.createdAt.toISOString()}`);
    console.log(`Updated At:          ${r?.updatedAt.toISOString()}`);
    console.log(`Criteria Count:      ${r?.criteria.length}`);
    for (const c of r?.criteria || []) {
      console.log(`  - [${c.name}] maxPoints: ${c.maxPoints}, weight: ${c.weightPercent}%`);
      console.log(`    desc: "${c.description}"`);
      console.log(`    instructions: "${(c.detailedInstructions || '').slice(0, 80)}..."`);
    }
  }

  await prisma.$disconnect();
}

check().catch(console.error);
