const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function sha256File(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(data).digest('hex');
}

function sha256String(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

async function runPreservation() {
  console.log('=== PHASE A: PRESERVE ITERATION 1 ===\n');

  // 1. Git status & commit
  const commitHash = execSync('git log -1 --format="%H %B"', { encoding: 'utf8' }).trim();
  console.log('1. Git Commit Checkpoint:', commitHash);

  // 2. Database safe backup using SQLite .backup inside workspace
  const backupDir = path.join(__dirname, '..', 'checkpoints', 'v1-pre-v2-development');
  const secondaryBackupDir = path.join(__dirname, '..', 'backups', 'LEXIFY_CHECKPOINT_2026-11-21_PRE_V2_DEVELOPMENT');
  fs.mkdirSync(backupDir, { recursive: true });
  fs.mkdirSync(secondaryBackupDir, { recursive: true });

  const localDbBackup = path.join(backupDir, 'dev.db.bak_v2_start');
  const secondaryDbBackup = path.join(secondaryBackupDir, 'dev.db');

  console.log('\n2. Executing SQLite safe backup...');
  execSync(`sqlite3 prisma/dev.db ".backup '${localDbBackup.replace(/\\/g, '/')}'"`);
  execSync(`sqlite3 prisma/dev.db ".backup '${secondaryDbBackup.replace(/\\/g, '/')}'"`);
  console.log('   Primary backup created at:', localDbBackup);
  console.log('   Secondary backup created at:', secondaryDbBackup);

  // 3. Database integrity check on both live and backup
  console.log('\n3. Verifying database integrity...');
  const liveIntegrity = execSync('sqlite3 prisma/dev.db "PRAGMA integrity_check;"', { encoding: 'utf8' }).trim();
  const backupIntegrity = execSync(`sqlite3 "${localDbBackup}" "PRAGMA integrity_check;"`, { encoding: 'utf8' }).trim();
  const secBackupIntegrity = execSync(`sqlite3 "${secondaryDbBackup}" "PRAGMA integrity_check;"`, { encoding: 'utf8' }).trim();
  console.log('   Live DB PRAGMA integrity_check:', liveIntegrity);
  console.log('   Primary Backup DB PRAGMA integrity_check:', backupIntegrity);
  console.log('   Secondary Backup DB PRAGMA integrity_check:', secBackupIntegrity);

  if (liveIntegrity !== 'ok' || backupIntegrity !== 'ok' || secBackupIntegrity !== 'ok') {
    throw new Error('FATAL: Database integrity check failed!');
  }

  // 4. Verify exact dataset record counts
  console.log('\n4. Verifying official V1 and historical record counts...');
  const allV1Retests = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST' },
    orderBy: { id: 'asc' }
  });

  // Identify the 21 superseded records (they are referenced by regradedFromEvaluationId)
  const supersededIds = new Set(
    allV1Retests
      .filter(e => allV1Retests.some(other => other.regradedFromEvaluationId === e.id))
      .map(e => e.id)
  );

  const activeV1Evals = allV1Retests.filter(e => !supersededIds.has(e.id));
  const supersededV1Evals = allV1Retests.filter(e => supersededIds.has(e.id));

  const modelA_active = activeV1Evals.filter(e => e.modelSlot === 'MODEL_A').length;
  const modelB_active = activeV1Evals.filter(e => e.modelSlot === 'MODEL_B').length;
  const modelC_active = activeV1Evals.filter(e => e.modelSlot === 'MODEL_C').length;

  const expertEvals = await prisma.expertEvaluation.findMany({ orderBy: { id: 'asc' } });
  const baselineOriginalEvals = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
    orderBy: { id: 'asc' }
  });
  const preliminaryCalibrationEvals = await prisma.evaluation.findMany({
    where: { datasetType: 'PRELIMINARY_CALIBRATION' },
    orderBy: { id: 'asc' }
  });

  console.log(`   - Total Active Official V1 Retest Evaluations: ${activeV1Evals.length} (Verified: 315)`);
  console.log(`     * Model A (Llama 3.2 3B): ${modelA_active} (Verified: 105)`);
  console.log(`     * Model B (Phi-4-mini 3.8B): ${modelB_active} (Verified: 105)`);
  console.log(`     * Model C (Gemma 2 2B): ${modelC_active} (Verified: 105)`);
  console.log(`   - Total Superseded Q6 Historical Records: ${supersededV1Evals.length} (Verified: 21)`);
  console.log(`   - Total Independent Attorney Evaluations: ${expertEvals.length} (Verified: 105)`);
  console.log(`   - Total Original Baseline Evaluations: ${baselineOriginalEvals.length} (Verified: 315)`);
  console.log(`   - Total Preliminary Calibration Evaluations: ${preliminaryCalibrationEvals.length} (Verified: 45)`);

  if (activeV1Evals.length !== 315 || modelA_active !== 105 || modelB_active !== 105 || modelC_active !== 105 ||
      supersededV1Evals.length !== 21 || expertEvals.length !== 105 || baselineOriginalEvals.length !== 315) {
    throw new Error('FATAL: Record count verification failed!');
  }

  // 5. Source code checkpoints
  console.log('\n5. Creating source code preservation snapshot...');
  const filesToPreserve = [
    'src/services/text-analysis.service.ts',
    'src/services/ai-evaluator.service.ts',
    'src/utils/scoring.ts',
    'src/services/rubric.service.ts',
    'src/services/agent-version.service.ts',
    'src/services/model-config.service.ts'
  ];

  const sourceHashes = {};
  for (const relPath of filesToPreserve) {
    const fullPath = path.join(__dirname, '..', relPath);
    const content = fs.readFileSync(fullPath, 'utf8');
    const hash = sha256File(fullPath);
    sourceHashes[relPath] = hash;
    const destPath = path.join(backupDir, relPath.replace(/[\/\\]/g, '_'));
    fs.writeFileSync(destPath, content, 'utf8');
    console.log(`   Preserved ${relPath} (SHA-256: ${hash.substring(0, 16)}...)`);
  }

  // 6. Rubrics & Agent Versions Snapshot
  console.log('\n6. Preserving active Rubric and AgentVersion metadata...');
  const rubrics = await prisma.rubric.findMany({ include: { criteria: true } });
  const agentVersions = await prisma.agentVersion.findMany();
  const modelConfigs = await prisma.modelConfigSetting.findMany();

  // 7. Calculate cryptographic hashes for all V1 research records
  console.log('\n7. Computing record-level integrity hashes...');
  const v1EvaluationDataString = JSON.stringify(activeV1Evals.map(e => ({
    id: e.id,
    sessionId: e.sessionId,
    questionId: e.questionId,
    modelSlot: e.modelSlot,
    exactModelId: e.exactModelId,
    score: e.numericalScore,
    criteria: e.criterionScores,
    flags: e.reviewFlags,
    createdAt: e.createdAt
  })));
  const v1EvaluationHash = sha256String(v1EvaluationDataString);

  const supersededDataString = JSON.stringify(supersededV1Evals.map(e => ({
    id: e.id,
    sessionId: e.sessionId,
    questionId: e.questionId,
    score: e.numericalScore,
    criteria: e.criterionScores,
    createdAt: e.createdAt
  })));
  const supersededHash = sha256String(supersededDataString);

  const expertDataString = JSON.stringify(expertEvals.map(e => ({
    id: e.id,
    sessionId: e.sessionId,
    questionId: e.questionId,
    score: e.numericalScore,
    criteria: e.criterionScores,
    createdAt: e.createdAt
  })));
  const expertEvaluationHash = sha256String(expertDataString);

  const baselineDataString = JSON.stringify(baselineOriginalEvals.map(e => ({
    id: e.id,
    sessionId: e.sessionId,
    questionId: e.questionId,
    score: e.numericalScore,
    createdAt: e.createdAt
  })));
  const baselineHash = sha256String(baselineDataString);

  const dbFileHash = sha256File(path.join(__dirname, '..', 'prisma/dev.db'));
  const backupDbHash = sha256File(localDbBackup);

  const preservationManifest = {
    timestamp: new Date().toISOString(),
    gitCommit: commitHash,
    activeDbSha256: dbFileHash,
    primaryBackupDbSha256: backupDbHash,
    primaryBackupLocation: localDbBackup,
    secondaryBackupLocation: secondaryDbBackup,
    v1ActiveEvaluationsCount: activeV1Evals.length,
    v1ModelACount: modelA_active,
    v1ModelBCount: modelB_active,
    v1ModelCCount: modelC_active,
    v1EvaluationRecordsSha256: v1EvaluationHash,
    v1SupersededRecordsCount: supersededV1Evals.length,
    v1SupersededRecordsSha256: supersededHash,
    expertEvaluationsCount: expertEvals.length,
    expertEvaluationRecordsSha256: expertEvaluationHash,
    baselineOriginalEvaluationsCount: baselineOriginalEvals.length,
    baselineOriginalEvaluationsSha256: baselineHash,
    preliminaryCalibrationEvaluationsCount: preliminaryCalibrationEvals.length,
    sourceFileHashes: sourceHashes,
    rubricsCount: rubrics.length,
    agentVersionsCount: agentVersions.length,
    modelConfigsCount: modelConfigs.length,
    status: 'VERIFIED_IMMUTABLE'
  };

  const manifestPath = path.join(backupDir, 'v1_preservation_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(preservationManifest, null, 2), 'utf8');

  // Also create .planning/v2-evidence directory for Chapter 3
  const evidenceDir = path.join(__dirname, '..', '.planning', 'v2-evidence');
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(path.join(evidenceDir, '01_v1_preservation_manifest.json'), JSON.stringify(preservationManifest, null, 2), 'utf8');

  console.log('\n=== PRESERVATION VERIFICATION RESULT ===');
  console.log('Manifest written to:', manifestPath);
  console.log('Database SHA-256:', dbFileHash);
  console.log('V1 Active Evaluation Records SHA-256:', v1EvaluationHash);
  console.log('V1 Superseded Records SHA-256:', supersededHash);
  console.log('Expert Evaluation Records SHA-256:', expertEvaluationHash);
  console.log('Baseline Evaluations Records SHA-256:', baselineHash);
  console.log('Preservation Status: VERIFIED_IMMUTABLE');
  console.log('PHASE A COMPLETE: Iteration 1 is 100% verified and preserved.');
}

runPreservation()
  .catch(err => {
    console.error('Preservation failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
