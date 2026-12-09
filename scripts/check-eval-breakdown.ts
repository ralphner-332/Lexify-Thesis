import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const versions = await prisma.agentVersion.findMany();
  for (const v of versions) {
    const totalEvals = await prisma.evaluation.count({ where: { agentVersionId: v.id } });
    const demoEvals = await prisma.evaluation.count({ where: { agentVersionId: v.id, isDemo: true } });
    const researchEvals = await prisma.evaluation.count({ where: { agentVersionId: v.id, isDemo: false } });
    console.log(`Agent Version ${v.versionTag} (${v.label}):`);
    console.log(`  UUID: ${v.id}`);
    console.log(`  isActive: ${v.isActive}, isLocked: ${v.isLocked}`);
    console.log(`  Total evals: ${totalEvals} (Research: ${researchEvals}, Demo: ${demoEvals})`);
  }

  const allEvalsCount = await prisma.evaluation.count();
  console.log('\nTotal evaluations across entire database:', allEvalsCount);
}

main().catch(console.error).finally(() => prisma.$disconnect());
