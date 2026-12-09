import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const configs = await prisma.modelConfigSetting.findMany();
  for (const c of configs) {
    console.log(`[${c.modelSlot}] ${c.researchName} (${c.exactModelId})`);
    console.log(`  temperature: ${c.temperature}, provider: ${c.provider}`);
    console.log(`  systemInstructions: "${c.systemInstructions}"`);
  }
}

main().finally(() => prisma.$disconnect());
