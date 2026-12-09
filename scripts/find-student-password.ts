import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  const annie = await prisma.user.findUnique({ where: { email: 'annie.castro@urios.edu.ph' } });
  console.log('Annie password hash:', annie?.passwordHash);

  // Common passwords to check:
  const common = ['Student123!', 'Password123!', 'password', 'lexify123', 'Annie123!', 'Student1234!', '12345678', 'annie.castro'];
  for (const pw of common) {
    if (annie && await bcrypt.compare(pw, annie.passwordHash)) {
      console.log('Found matching password for Annie:', pw);
      return;
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
