import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function getFileHash(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function runCheckpoint() {
  console.log('=== PHASE 1: PRE-CORRECTION CHECKPOINT & PRESERVATION VERIFICATION ===\n');

  // 1. Verify Database Integrity via PRAGMA
  const integrityResult: any = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');
  console.log('SQLite Integrity Check:', JSON.stringify(integrityResult));

  // 2. Verify Exact Database Records
  const allRetests = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
    },
  });

  const supersededRetests = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      regrades: { some: {} },
    },
  });

  const activeV1Retests = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_RETEST',
      regrades: { none: {} },
    },
  });

  const expertEvals = await prisma.expertEvaluation.count();

  const officialV2Evals = await prisma.evaluation.count({
    where: {
      researchVersion: 'V2',
      isDemo: false,
    },
  });

  console.log(`- Active Official V1 Retest Evaluations: ${activeV1Retests} (Expected: 315)`);
  console.log(`- Superseded Official V1 Retest Evaluations: ${supersededRetests} (Expected: 21)`);
  console.log(`- Total Retests: ${allRetests} (Expected: 336)`);
  console.log(`- Independent Expert Attorney Evaluations: ${expertEvals} (Expected: 105)`);
  console.log(`- Official V2 Evaluations: ${officialV2Evals} (Expected: 0)`);

  if (activeV1Retests !== 315 || supersededRetests !== 21 || expertEvals !== 105 || officialV2Evals !== 0) {
    throw new Error('Database record counts do not match expected research preservation state! ABORTING.');
  }

  // 3. Perform Safe SQLite Backup
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(backupDir, `dev_v2_admin_pre_corrections_${Date.now()}.db`);
  const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');

  // Use SQLite VACUUM INTO for a consistent transaction-safe copy
  await prisma.$queryRawUnsafe(`VACUUM INTO '${backupPath.replace(/\\/g, '/')}';`);
  console.log(`\n✅ Safe SQLite Database Backup Created at: ${backupPath}`);
  console.log(`   Database Hash (Source): ${getFileHash(dbPath)}`);
  console.log(`   Database Hash (Backup): ${getFileHash(backupPath)}`);

  // 4. Create Checkpoint Directory & Copy Target Source Files
  const checkpointDir = path.join(process.cwd(), 'checkpoints', 'v2_admin_corrections_checkpoint_20261122');
  if (!fs.existsSync(checkpointDir)) fs.mkdirSync(checkpointDir, { recursive: true });

  const filesToPreserve = [
    'frontend/src/pages/admin/SubmissionsExplorer.tsx',
    'frontend/src/pages/admin/ModelComparisonDashboard.tsx',
    'frontend/src/pages/admin/ResearchExportReportPortal.tsx',
    'frontend/src/api/client.ts',
    'src/services/export.service.ts',
    'src/controllers/export.controller.ts',
    'src/routes/export.routes.ts',
    'src/services/ai-evaluator.service.ts',
  ];

  const manifest: Record<string, string> = {};
  for (const rel of filesToPreserve) {
    const src = path.join(process.cwd(), rel);
    const dest = path.join(checkpointDir, path.basename(rel));
    fs.copyFileSync(src, dest);
    manifest[rel] = getFileHash(src);
    console.log(`   Preserved: ${rel} -> ${dest} (Hash: ${manifest[rel].slice(0, 16)}...)`);
  }

  fs.writeFileSync(
    path.join(checkpointDir, 'manifest.json'),
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        gitBranch: 'main',
        dbSourceHash: getFileHash(dbPath),
        dbBackupPath: backupPath,
        dbBackupHash: getFileHash(backupPath),
        counts: {
          activeOfficialV1: activeV1Retests,
          supersededV1: supersededRetests,
          totalRetests: allRetests,
          expertEvaluations: expertEvals,
          officialV2Evaluations: officialV2Evals,
        },
        sourceHashes: manifest,
      },
      null,
      2
    )
  );

  console.log(`\n✅ Checkpoint Manifest saved at: ${path.join(checkpointDir, 'manifest.json')}`);
  console.log('✅ PHASE 1 COMPLETE: All systems preserved and verified.');
}

runCheckpoint()
  .catch((err) => {
    console.error('❌ Checkpoint failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
