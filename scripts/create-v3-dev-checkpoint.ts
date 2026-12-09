import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { prisma } from '../src/lib/prisma';

function sha256(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

async function main() {
  console.log('================================================================================');
  console.log('         CREATING V3 DEVELOPMENT CHECKPOINT & PRESERVING V1/V2 RESEARCH         ');
  console.log('================================================================================\n');

  // 1. Audit Database Counts
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expertCount = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const v2Count = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Count = await prisma.evaluation.count({ where: { researchVersion: 'V3' } });
  const integrity: any = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');

  console.log('Database Research Inventory:');
  console.log(`- Active Official V1 Evaluations:   ${v1Active} (Expected: 315)`);
  console.log(`- Superseded Historical V1 Records: ${v1Superseded} (Expected: 21)`);
  console.log(`- Total Official V1 Retest Records: ${v1Active + v1Superseded} (Expected: 336)`);
  console.log(`- Independent Expert Evaluations:   ${expertCount} (Expected: 105)`);
  console.log(`- Official V2 Evaluations:          ${v2Count} (Expected: 315)`);
  console.log(`- Official V3 Evaluations:          ${v3Count} (Expected: 0)`);
  console.log(`- SQLite Integrity Check:           ${JSON.stringify(integrity)}`);

  if (v1Active !== 315 || v1Superseded !== 21 || expertCount !== 105 || v2Count !== 315 || v3Count !== 0) {
    throw new Error('Database research inventory mismatch! Aborting checkpoint creation.');
  }

  // 2. Backup SQLite Database
  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });

  const backupFilename = 'dev_v2_post_official_eval_20261123.db';
  const backupPath = path.join(backupsDir, backupFilename);
  const dbPath = path.resolve(process.cwd(), 'prisma/dev.db');
  fs.copyFileSync(dbPath, backupPath);
  const dbHash = sha256(backupPath);
  const dbStats = fs.statSync(backupPath);
  console.log(`\n[DB BACKUP] prisma/dev.db -> backups/${backupFilename}`);
  console.log(`            Size: ${dbStats.size} bytes | SHA-256: ${dbHash}`);

  // 3. Create Checkpoint Directory
  const checkpointDir = path.resolve(process.cwd(), 'checkpoints/v3_development_start_20261123');
  if (!fs.existsSync(checkpointDir)) fs.mkdirSync(checkpointDir, { recursive: true });

  const filesToFreeze: { source: string; targetName: string }[] = [
    { source: 'src/services/ai-evaluator.service.ts', targetName: 'ai-evaluator.service.ts' },
    { source: 'src/services/text-analysis.service.ts', targetName: 'text-analysis.service.ts' },
    { source: 'src/services/export.service.ts', targetName: 'export.service.ts' },
    { source: 'src/utils/student-mapping.ts', targetName: 'student-mapping.ts' },
    { source: 'src/utils/scoring.ts', targetName: 'scoring.ts' },
    { source: 'scripts/execute-official-v2-evaluations.ts', targetName: 'execute-official-v2-evaluations.ts' },
    { source: 'scripts/generate-official-v2-exports.ts', targetName: 'generate-official-v2-exports.ts' },
    { source: 'frontend/src/pages/admin/SubmissionsExplorer.tsx', targetName: 'SubmissionsExplorer.tsx' },
    { source: 'frontend/src/pages/admin/ModelComparisonDashboard.tsx', targetName: 'ModelComparisonDashboard.tsx' },
    { source: 'frontend/src/pages/admin/ResearchExportReportPortal.tsx', targetName: 'ResearchExportReportPortal.tsx' },
    { source: 'frontend/src/pages/admin/RubricBuilder.tsx', targetName: 'RubricBuilder.tsx' },
    { source: 'frontend/src/api/client.ts', targetName: 'client.ts' },
  ];

  const frozenHashes: Record<string, string> = {};
  for (const item of filesToFreeze) {
    const srcPath = path.resolve(process.cwd(), item.source);
    const destPath = path.join(checkpointDir, item.targetName);
    fs.copyFileSync(srcPath, destPath);
    const hash = sha256(srcPath);
    frozenHashes[item.source] = hash;
    console.log(`[CHECKPOINT] ${item.source} -> ${hash}`);
  }

  // 4. Git Info
  let gitCommit = 'UNKNOWN';
  let gitBranch = 'UNKNOWN';
  try {
    gitCommit = execSync('git rev-parse HEAD').toString().trim();
    gitBranch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
  } catch {}

  const manifest = {
    checkpointName: 'V3_DEVELOPMENT_START_20261123',
    timestamp: new Date().toISOString(),
    git: { commit: gitCommit, branch: gitBranch },
    databaseBackup: {
      path: `backups/${backupFilename}`,
      sizeBytes: dbStats.size,
      sha256: dbHash,
    },
    researchBaselineStats: {
      v2AgreementResults: {
        llama32_3b: { qwk: 0.0438, icc_a1: 0.0172, spearman: -0.0407 },
        phi4_mini_38b: { qwk: 0.1330, icc_a1: 0.1718, spearman: 0.0600 },
        gemma2_2b: { qwk: 0.0037, icc_a1: 0.0006, spearman: 0.1755 },
      },
      databaseCounts: {
        activeV1Evaluations: v1Active,
        supersededV1Evaluations: v1Superseded,
        totalV1Evaluations: v1Active + v1Superseded,
        independentAttorneyEvaluations: expertCount,
        officialV2Evaluations: v2Count,
        officialV3Evaluations: v3Count,
      },
    },
    frozenSourceFiles: frozenHashes,
  };

  fs.writeFileSync(path.join(checkpointDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\n[MANIFEST] Saved manifest to ${path.join(checkpointDir, 'manifest.json')}`);
  console.log('\n================================================================================');
  console.log('       V3 DEVELOPMENT CHECKPOINT CREATED SUCCESSFULLY (STATE PRESERVED)         ');
  console.log('================================================================================\n');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
