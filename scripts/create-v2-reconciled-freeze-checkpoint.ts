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
  console.log('       CREATING RECONCILED OFFICIAL V2 RESEARCH FREEZE CHECKPOINT               ');
  console.log('================================================================================\n');

  const freezeTimestamp = new Date().toISOString();
  const checkpointDir = path.resolve(process.cwd(), 'checkpoints/v2_final_research_freeze_20261122_reconciled');
  if (!fs.existsSync(checkpointDir)) {
    fs.mkdirSync(checkpointDir, { recursive: true });
  }

  // Files to freeze
  const filesToFreeze: { source: string; targetName: string }[] = [
    { source: 'src/services/ai-evaluator.service.ts', targetName: 'ai-evaluator.service.ts' },
    { source: 'src/services/text-analysis.service.ts', targetName: 'text-analysis.service.ts' },
    { source: 'src/services/export.service.ts', targetName: 'export.service.ts' },
    { source: 'src/utils/student-mapping.ts', targetName: 'student-mapping.ts' },
    { source: 'src/utils/scoring.ts', targetName: 'scoring.ts' },
    { source: 'scripts/execute-official-v2-evaluations.ts', targetName: 'execute-official-v2-evaluations.ts' },
    { source: 'frontend/src/pages/admin/SubmissionsExplorer.tsx', targetName: 'SubmissionsExplorer.tsx' },
    { source: 'frontend/src/pages/admin/ModelComparisonDashboard.tsx', targetName: 'ModelComparisonDashboard.tsx' },
    { source: 'frontend/src/pages/admin/ResearchExportReportPortal.tsx', targetName: 'ResearchExportReportPortal.tsx' },
    { source: 'frontend/src/api/client.ts', targetName: 'client.ts' },
  ];

  const frozenFileHashes: Record<string, string> = {};

  for (const item of filesToFreeze) {
    const srcPath = path.resolve(process.cwd(), item.source);
    const destPath = path.join(checkpointDir, item.targetName);
    fs.copyFileSync(srcPath, destPath);
    const hash = sha256(srcPath);
    frozenFileHashes[item.source] = hash;
    console.log(`[FROZEN] ${item.source} -> ${hash}`);
  }

  // Backup SQLite database
  const dbPath = path.resolve(process.cwd(), 'prisma/dev.db');
  const backupFilename = 'dev_v2_final_freeze_20261122_reconciled.db';
  const backupPath = path.resolve(process.cwd(), 'backups', backupFilename);
  fs.copyFileSync(dbPath, backupPath);
  const dbHash = sha256(backupPath);
  const dbStats = fs.statSync(backupPath);
  console.log(`\n[DB BACKUP] prisma/dev.db -> backups/${backupFilename}`);
  console.log(`            Size: ${dbStats.size} bytes | SHA-256: ${dbHash}`);

  // Query configuration states
  const gitCommit = execSync('git rev-parse HEAD').toString().trim();
  const gitBranch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();

  const v2Agent = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V2' },
  });

  const rubric = await prisma.rubric.findUnique({
    where: { id: 'attorney-arac-v2-official' },
    include: { criteria: true },
  });

  const models = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' },
  });

  const manifest = {
    freezeName: 'OFFICIAL_V2_RESEARCH_FREEZE_20261122_RECONCILED',
    parentFreezeName: 'OFFICIAL_V2_RESEARCH_FREEZE_20261122',
    freezeTimestamp,
    git: {
      commit: gitCommit,
      branch: gitBranch,
    },
    databaseBackup: {
      path: `backups/${backupFilename}`,
      sizeBytes: dbStats.size,
      sha256: dbHash,
    },
    frozenSourceFiles: frozenFileHashes,
    agentVersionV2: {
      id: v2Agent?.id,
      label: v2Agent?.label,
      versionTag: v2Agent?.versionTag,
      isActive: v2Agent?.isActive,
      description: v2Agent?.description,
    },
    officialRubric: {
      id: rubric?.id,
      name: rubric?.name,
      totalWeight: rubric?.criteria.reduce((s, c) => s + c.maxPoints, 0),
      criteria: rubric?.criteria.map((c) => ({
        name: c.name,
        maxPoints: c.maxPoints,
        weightPercent: c.weightPercent,
      })),
    },
    modelConfigs: models.map((m) => ({
      slot: m.modelSlot,
      researchName: m.researchName,
      exactModelId: m.exactModelId,
      provider: m.provider,
      temperature: m.temperature,
      topP: m.topP,
      maxTokens: m.maxTokens,
    })),
    studyCorpus: {
      participants: 7,
      questions: 15,
      studentResponses: 105,
      models: 3,
      plannedV2Evaluations: 315,
      activeOfficialV1Evaluations: 315,
      supersededV1Evaluations: 21,
      independentExpertEvaluations: 105,
      officialV2EvaluationsInDatabase: 0,
    },
  };

  fs.writeFileSync(path.join(checkpointDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`\n[MANIFEST] Saved reconciled checkpoint manifest to ${path.join(checkpointDir, 'manifest.json')}`);
  console.log('\n================================================================================');
  console.log('             RECONCILED FREEZE COMPLETED SUCCESSFULLY (STATE PRESERVED)          ');
  console.log('================================================================================\n');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
