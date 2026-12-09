import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true },
  });
  console.log('Users in database:', users);

  const sessions = await prisma.assessmentSession.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
    select: { id: true, studentId: true, student: { select: { name: true, email: true } } },
    take: 10,
  });
  console.log('Sample Official Sessions:', sessions);
}

main().catch(console.error).finally(() => prisma.$disconnect());
