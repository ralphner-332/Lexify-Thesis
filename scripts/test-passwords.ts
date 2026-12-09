import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  const annie = await prisma.user.findUnique({ where: { email: 'annie.castro@urios.edu.ph' } });
  const admin = await prisma.user.findUnique({ where: { email: 'admin@lexify.local' } });

  const anniePwValid = annie ? await bcrypt.compare('Password123!', annie.passwordHash) : false;
  const adminPwValid = admin ? await bcrypt.compare('Password123!', admin.passwordHash) : false;

  console.log('Annie Castro password valid with Password123!:', anniePwValid);
  console.log('Admin password valid with Password123!:', adminPwValid);
}

main().catch(console.error).finally(() => prisma.$disconnect());
