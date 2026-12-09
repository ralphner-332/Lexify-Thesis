import { prisma } from '../src/lib/prisma';
import Database from 'better-sqlite3';
import path from 'path';

async function inspectAllCalibrationRuns() {
  console.log('=== INVESTIGATION: CALIBRATION DATASETS & RUNS ===\n');

  // 1. Current Database
  console.log('--- 1. CURRENT DATABASE (prisma/dev.db) ---');
  const allSessions = await prisma.assessmentSession.findMany({
    include: {
      student: true,
      _count: { select: { evaluations: true, drafts: true } },
    },
  });
  console.log(`Total sessions in dev.db: ${allSessions.length}`);
  for (const s of allSessions) {
    console.log(`Session ID: ${s.id} | student: ${s.student?.name} (${s.student?.email}) | testNumber: ${s.testNumber} | testSet: ${s.testSet} | researchVersion: ${s.researchVersion} | datasetType: ${s.datasetType} | answerSource: ${s.answerSource} | isDemo: ${s.isDemo} | evals count: ${s._count.evaluations}`);
  }

  const allEvals = await prisma.evaluation.findMany({
    include: { student: true },
    orderBy: { createdAt: 'asc' },
  });
  console.log(`\nTotal evaluations in dev.db: ${allEvals.length}`);

  // Group evaluations by sessionId
  const bySession: Record<string, typeof allEvals> = {};
  for (const ev of allEvals) {
    const key = ev.sessionId || 'NO_SESSION';
    if (!bySession[key]) bySession[key] = [];
    bySession[key].push(ev);
  }

  for (const [sessId, evList] of Object.entries(bySession)) {
    console.log(`\nSession ${sessId} (Count: ${evList.length}):`);
    const modelA = evList.filter((e) => e.modelSlot === 'MODEL_A');
    const modelB = evList.filter((e) => e.modelSlot === 'MODEL_B');
    const modelC = evList.filter((e) => e.modelSlot === 'MODEL_C');
    console.log(`  Model A: ${modelA.length}, Model B: ${modelB.length}, Model C: ${modelC.length}`);
    console.log(`  CreatedAt min: ${evList[0]?.createdAt.toISOString()}, max: ${evList[evList.length - 1]?.createdAt.toISOString()}`);
    console.log(`  Rubric versions: ${Array.from(new Set(evList.map((e) => e.rubricVersion))).join(', ')}`);
    console.log(`  Research versions: ${Array.from(new Set(evList.map((e) => e.researchVersion))).join(', ')}`);
    console.log(`  Test numbers: ${Array.from(new Set(evList.map((e) => e.testNumber))).join(', ')}`);
    console.log(`  Test sets: ${Array.from(new Set(evList.map((e) => e.testSet))).join(', ')}`);
    console.log(`  Dataset types: ${Array.from(new Set(evList.map((e) => e.datasetType))).join(', ')}`);
    console.log(`  Answer sources: ${Array.from(new Set(evList.map((e) => e.answerSource))).join(', ')}`);
    console.log(`  isDemo flags: ${Array.from(new Set(evList.map((e) => e.isDemo))).join(', ')}`);

    // Calculate sum of rounded scores out of 75
    const computeRoundedSum = (evals: typeof evList) => {
      let sum = 0;
      for (const e of evals) {
        const criteria = JSON.parse(e.criterionScores as string || '[]');
        const form = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('form'))?.score ?? 0;
        const answer = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('answer'))?.score ?? 0;
        const rule = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('rule'))?.score ?? 0;
        const app = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('app'))?.score ?? 0;
        const conc = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('conc'))?.score ?? 0;
        const rawPct = form + answer + rule + app + conc;
        const outOf5 = (rawPct / 100) * 5;
        // round custom
        const rounded = (outOf5 % 1) > 0.5 ? Math.ceil(outOf5) : Math.floor(outOf5);
        sum += rounded;
      }
      return sum;
    };
    console.log(`  Calculated Weighted Scores (/75):`);
    console.log(`    Llama 3.2: ${computeRoundedSum(modelA)}/75`);
    console.log(`    Phi-4-mini: ${computeRoundedSum(modelB)}/75`);
    console.log(`    Gemma 2: ${computeRoundedSum(modelC)}/75`);
  }

  // 2. Check backup databases in prisma/
  const backups = [
    'dev.db.bak_test0_v0_reclassification_20261026',
    'dev.db.bak_shared_rubric_20261025_233925',
    'dev.db.bak_rubric_system_20261025_163100',
  ];

  for (const bName of backups) {
    const bPath = path.join(__dirname, '..', 'prisma', bName);
    console.log(`\n--- BACKUP DATABASE: ${bName} ---`);
    try {
      const db = new Database(bPath, { readonly: true });
      const evCount = db.prepare('SELECT count(*) as c FROM evaluations').get() as any;
      console.log(`  Evaluations count: ${evCount.c}`);

      const sessions = db.prepare('SELECT id, studentId, testNumber, testSet, isDemo FROM assessment_sessions').all() as any[];
      console.log(`  Sessions: ${sessions.map((s) => `${s.id} (testNum: ${s.testNumber}, testSet: ${s.testSet})`).join(', ')}`);

      const evRows = db.prepare('SELECT id, sessionId, modelSlot, numericalScore, criterionScores, createdAt, rubricVersion FROM evaluations').all() as any[];
      const bySess: Record<string, any[]> = {};
      for (const r of evRows) {
        if (!bySess[r.sessionId]) bySess[r.sessionId] = [];
        bySess[r.sessionId].push(r);
      }
      for (const [sId, rList] of Object.entries(bySess)) {
        console.log(`  Session ${sId} (${rList.length} evals):`);
        const mA = rList.filter((r) => r.modelSlot === 'MODEL_A');
        const mB = rList.filter((r) => r.modelSlot === 'MODEL_B');
        const mC = rList.filter((r) => r.modelSlot === 'MODEL_C');
        const computeR = (rows: any[]) => {
          let sum = 0;
          for (const e of rows) {
            const criteria = JSON.parse(e.criterionScores || '[]');
            const form = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('form'))?.score ?? 0;
            const answer = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('answer'))?.score ?? 0;
            const rule = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('rule'))?.score ?? 0;
            const app = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('app'))?.score ?? 0;
            const conc = criteria.find((c: any) => c.criterionName?.toLowerCase().includes('conc'))?.score ?? 0;
            const rawPct = form + answer + rule + app + conc;
            const outOf5 = (rawPct / 100) * 5;
            const rounded = (outOf5 % 1) > 0.5 ? Math.ceil(outOf5) : Math.floor(outOf5);
            sum += rounded;
          }
          return sum;
        };
        console.log(`    Llama: ${computeR(mA)}/75, Phi: ${computeR(mB)}/75, Gemma: ${computeR(mC)}/75`);
        console.log(`    Numerical sums: A=${mA.reduce((a, b) => a + b.numericalScore, 0)}, B=${mB.reduce((a, b) => a + b.numericalScore, 0)}, C=${mC.reduce((a, b) => a + b.numericalScore, 0)}`);
      }
      db.close();
    } catch (err: any) {
      console.log(`  Error opening ${bName}: ${err.message}`);
    }
  }
}

inspectAllCalibrationRuns()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
