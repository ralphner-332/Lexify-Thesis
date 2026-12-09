import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const versions = await prisma.agentVersion.findMany();
  console.log('Agent versions:', versions.map((v) => ({ id: v.id, tag: v.versionTag, label: v.label, isActive: v.isActive })));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
