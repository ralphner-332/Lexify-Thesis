import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('================================================================================');
  console.log('       PHASE 1: RESEARCH BASELINE PRESERVATION & CHECKPOINT AUDIT               ');
  console.log('================================================================================\n');

  // 1. Audit Evaluation Records
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expertCount = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const v2Official = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Official = await prisma.evaluation.count({
    where: { researchVersion: 'V3', isDemo: false },
  });
  const v3Demo = await prisma.evaluation.count({
    where: { researchVersion: 'V3', isDemo: true },
  });

  // 2. Audit Official 7 Research Cohort Sessions & Submissions (105 answers)
  const officialSessions = await prisma.assessmentSession.findMany({
    where: {
      datasetType: 'OFFICIAL_STUDENT_EVALUATION',
      isDemo: false,
      expertEvaluations: { some: {} },
    },
    include: { drafts: true, student: true },
  });

  let totalOfficialDrafts = 0;
  for (const s of officialSessions) {
    totalOfficialDrafts += s.drafts.length;
  }

  const officialQuestions = await prisma.question.count({
    where: { code: { startsWith: 'TEST1-Q' } },
  });

  // 3. Audit Rubrics
  const rubrics = await prisma.rubric.findMany({
    where: { id: { in: ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'] } },
    select: { id: true, name: true, version: true, isResearchApproved: true },
  });

  console.log('Current Baseline Audit:');
  console.log(`- Active Official V1 Evaluations:   ${v1Active} (Target: 315)`);
  console.log(`- Superseded Historical V1 Records: ${v1Superseded} (Target: 21)`);
  console.log(`- Independent Expert Evaluations:   ${expertCount} (Target: 105)`);
  console.log(`- Official V2 Evaluations:          ${v2Official} (Target: 315)`);
  console.log(`- Official V3 Evaluations:          ${v3Official} (Target: 0)`);
  console.log(`- Demo V3 Evaluations in DB:        ${v3Demo} (Target: 0)`);
  console.log(`- Official Research Sessions:       ${officialSessions.length} (Target: 7)`);
  console.log(`- Total Official Student Answers:   ${totalOfficialDrafts} (Target: 105)`);
  console.log(`- Official Research Questions:      ${officialQuestions} (Target: 15)`);
  console.log(`- Research Rubrics:                 ${rubrics.length} (Target: 3)`);
  rubrics.forEach(r => console.log(`   * ${r.id} (${r.name}) - v${r.version}`));

  console.log('\nOfficial Student Cohort:');
  officialSessions.forEach((s, idx) => {
    console.log(`  ${idx + 1}. ${s.student.name} (${s.student.email}) - ${s.drafts.length} answers`);
  });

  if (
    v1Active !== 315 ||
    v1Superseded !== 21 ||
    expertCount !== 105 ||
    v2Official !== 315 ||
    v3Official !== 0 ||
    officialSessions.length !== 7 ||
    totalOfficialDrafts !== 105 ||
    officialQuestions !== 15
  ) {
    throw new Error('Baseline integrity check failed! Counts mismatch.');
  }

  // 4. Create Checkpoint Directory
  const checkpointDir = path.resolve(process.cwd(), 'checkpoints/v3_dev_checkpoint_pre_reason_first_20261123');
  if (!fs.existsSync(checkpointDir)) {
    fs.mkdirSync(checkpointDir, { recursive: true });
  }

  // Copy database backup
  const dbSrc = path.resolve(process.cwd(), 'prisma/dev.db');
  const dbDest = path.join(checkpointDir, 'dev.db.bak');
  fs.copyFileSync(dbSrc, dbDest);

  // Snapshot V3 source files
  const filesToSnapshot = [
    'src/services/ai-evaluator.service.ts',
    'src/services/text-analysis.service.ts',
    'scripts/seed-official-v3-attorney-rubric.ts',
    'scripts/run-live-preliminary-v3-suite-corrected.ts',
  ];

  for (const relPath of filesToSnapshot) {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (fs.existsSync(fullPath)) {
      const destPath = path.join(checkpointDir, path.basename(relPath));
      fs.copyFileSync(fullPath, destPath);
    }
  }

  // Write checkpoint manifest
  const manifest = {
    timestamp: new Date().toISOString(),
    checkpointName: 'v3_dev_checkpoint_pre_reason_first_20261123',
    description: 'V3 development state prior to implementing Reason-First Chain-of-Thought architecture and contrastive stance audit',
    databaseAudit: {
      v1Active,
      v1Superseded,
      expertCount,
      v2Official,
      v3Official,
      officialSessionsCount: officialSessions.length,
      totalOfficialDrafts,
      officialQuestions,
      officialStudents: officialSessions.map(s => ({ name: s.student.name, email: s.student.email })),
    },
    rubrics: rubrics.map(r => r.id),
  };

  fs.writeFileSync(path.join(checkpointDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`\n✓ Checkpoint created successfully at: ${checkpointDir}`);
  console.log('✓ Baseline preservation fully verified!\n');
}

main()
  .catch(err => {
    console.error('Error in Phase 1:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
