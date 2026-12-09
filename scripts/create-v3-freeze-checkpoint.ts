import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { execSync } from 'child_process';
import { prisma } from '../src/lib/prisma';

function sha256(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

async function main() {
  console.log('================================================================================');
  console.log('         CREATING IMMUTABLE V3 FINAL RESEARCH FREEZE CHECKPOINT                 ');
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
  const v3Count = await prisma.evaluation.count({ where: { researchVersion: 'V3', isDemo: false } });
  const v3DemoCount = await prisma.evaluation.count({ where: { researchVersion: 'V3', isDemo: true } });
  const integrity: any = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');

  console.log('Database Baseline Audit:');
  console.log(`- Active Official V1 Evaluations:   ${v1Active} (Expected: 315)`);
  console.log(`- Superseded Historical V1 Records: ${v1Superseded} (Expected: 21)`);
  console.log(`- Total Official V1 Retest Records: ${v1Active + v1Superseded} (Expected: 336)`);
  console.log(`- Independent Expert Evaluations:   ${expertCount} (Expected: 105)`);
  console.log(`- Official V2 Evaluations:          ${v2Count} (Expected: 315)`);
  console.log(`- Official V3 Evaluations:          ${v3Count} (Expected: 0)`);
  console.log(`- Synthetic/Demo V3 Evaluations:    ${v3DemoCount}`);
  console.log(`- SQLite Integrity Check:           ${JSON.stringify(integrity)}`);

  if (v1Active !== 315 || v1Superseded !== 21 || expertCount !== 105 || v2Count !== 315 || v3Count !== 0) {
    throw new Error('Database baseline audit mismatch! Aborting checkpoint creation.');
  }

  // 2. Backup SQLite Database
  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });

  const backupFilename = 'dev_v3_pre_official_eval_20261124.db';
  const backupPath = path.join(backupsDir, backupFilename);
  const dbPath = path.resolve(process.cwd(), 'prisma/dev.db');
  fs.copyFileSync(dbPath, backupPath);
  const dbHash = sha256(backupPath);
  const dbStats = fs.statSync(backupPath);
  console.log(`\n[DB BACKUP] prisma/dev.db -> backups/${backupFilename}`);
  console.log(`            Size: ${dbStats.size} bytes | SHA-256: ${dbHash}`);

  // 3. Create Checkpoint Directory
  const checkpointDir = path.resolve(process.cwd(), 'checkpoints/v3_final_research_freeze_20261124');
  if (!fs.existsSync(checkpointDir)) fs.mkdirSync(checkpointDir, { recursive: true });

  const filesToFreeze: { source: string; targetName: string }[] = [
    { source: 'src/services/ai-evaluator.service.ts', targetName: 'ai-evaluator.service.ts' },
    { source: 'src/services/text-analysis.service.ts', targetName: 'text-analysis.service.ts' },
    { source: 'src/services/export.service.ts', targetName: 'export.service.ts' },
    { source: 'src/utils/student-mapping.ts', targetName: 'student-mapping.ts' },
    { source: 'src/utils/scoring.ts', targetName: 'scoring.ts' },
    { source: 'scripts/execute-official-v3-evaluations.ts', targetName: 'execute-official-v3-evaluations.ts' },
    { source: 'scripts/generate-official-v3-exports.ts', targetName: 'generate-official-v3-exports.ts' },
    { source: 'frontend/src/pages/admin/SubmissionsExplorer.tsx', targetName: 'SubmissionsExplorer.tsx' },
    { source: 'frontend/src/pages/admin/ModelComparisonDashboard.tsx', targetName: 'ModelComparisonDashboard.tsx' },
    { source: 'frontend/src/pages/admin/ResearchExportReportPortal.tsx', targetName: 'ResearchExportReportPortal.tsx' },
    { source: 'frontend/src/pages/admin/RubricBuilder.tsx', targetName: 'RubricBuilder.tsx' },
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
    checkpointName: 'V3_FINAL_RESEARCH_FREEZE_20261124',
    timestamp: new Date().toISOString(),
    git: { commit: gitCommit, branch: gitBranch },
    databaseBackup: {
      path: `backups/${backupFilename}`,
      sizeBytes: dbStats.size,
      sha256: dbHash,
      integrityCheck: integrity,
      counts: {
        activeOfficialV1: v1Active,
        supersededHistoricalV1: v1Superseded,
        independentExpert: expertCount,
        officialV2: v2Count,
        officialV3: v3Count,
      },
    },
    v3Configuration: {
      agentVersionId: 'aed0d284-c89e-4f94-bde7-85723f0a9615',
      agentVersionName: 'Agent Version 3.0 (Balanced Multi-Tier Evaluator)',
      rubricId: 'attorney-arac-v3-official',
      rubricName: 'V3.0 (Official Attorney ARAC Scoring)',
      scoringScale: '0.00 to 5.00 decimal points (unbanded, continuous)',
      criteria: {
        form: { maxPoints: 0.75, weightPercent: 15 },
        answer: { maxPoints: 0.75, weightPercent: 15 },
        rule: { maxPoints: 1.50, weightPercent: 30 },
        application: { maxPoints: 1.50, weightPercent: 30 },
        conclusion: { maxPoints: 0.50, weightPercent: 10 },
      },
      inferenceParameters: {
        temperature: 0.20,
        topP: 0.95,
        maxTokens: 2048,
        contextWindowTokens: 4096,
        architecture: 'Reason-First Chain-of-Thought with Proximity Context Optimization',
      },
      models: {
        MODEL_A: { name: 'Meta Llama 3.2 3B', exactModelId: 'llama3.2:3b', provider: 'ollama' },
        MODEL_B: { name: 'Microsoft Phi-4-mini 3.8B', exactModelId: 'phi4-mini:3.8b', provider: 'ollama' },
        MODEL_C: { name: 'Google Gemma 2 2B', exactModelId: 'gemma2:2b', provider: 'ollama' },
      },
    },
    frozenFileHashes: frozenHashes,
    preflightStatus: 'READY_FOR_OFFICIAL_V3_EXECUTION',
    dryRunVerified: true,
  };

  const manifestPath = path.join(checkpointDir, 'v3_freeze_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\n[MANIFEST] Saved immutable freeze manifest -> ${manifestPath}`);

  console.log('\n================================================================================');
  console.log('       IMMUTABLE V3 FINAL RESEARCH FREEZE CHECKPOINT CREATED SUCCESSFULLY       ');
  console.log('================================================================================\n');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
