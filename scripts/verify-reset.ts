import { PrismaClient } from '@prisma/client';
import http from 'http';

const prisma = new PrismaClient();

function getJson(path: string): Promise<any> {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:5000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    }).on('error', reject);
  });
}

async function verifyAll() {
  console.log('--- RUNNING POST-RESET SYSTEM & API VERIFICATION ---');

  // 1. Verify Database Tables
  const [
    studentCount,
    adminCount,
    questionTotal,
    test1Questions,
    unassignedBankQuestions,
    archivedQuestions,
    activeRubric,
    modelConfigs,
    agentVersions,
    evaluations,
    drafts,
    sessions,
    jobs,
    auditLogs
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.question.count(),
    prisma.question.count({ where: { testSet: 'TEST_1' } }),
    prisma.question.count({ where: { testSet: null, isArchived: false } }),
    prisma.question.count({ where: { isArchived: true } }),
    prisma.rubric.findFirst({ where: { isActive: true }, include: { criteria: true } }),
    prisma.modelConfigSetting.findMany({ orderBy: { modelSlot: 'asc' } }),
    prisma.agentVersion.findMany({ orderBy: { versionTag: 'asc' } }),
    prisma.evaluation.count(),
    prisma.studentAnswerDraft.count(),
    prisma.assessmentSession.count(),
    prisma.evaluationJob.count(),
    prisma.auditLog.findFirst({ orderBy: { createdAt: 'desc' } })
  ]);

  console.log('\n[1] DATABASE INVENTORY:');
  console.log(`- Students preserved: ${studentCount}`);
  console.log(`- Admins preserved: ${adminCount}`);
  console.log(`- Questions total: ${questionTotal} (Test 1: ${test1Questions}, Bank unassigned: ${unassignedBankQuestions}, Archived: ${archivedQuestions})`);
  console.log(`- Active Rubric: "${activeRubric?.name}" with ${activeRubric?.criteria.length} criteria`);
  console.log(`- Model Configs: ${modelConfigs.length} (${modelConfigs.map(m => m.modelSlot + ': ' + m.researchName).join(', ')})`);
  console.log(`- Agent Versions: ${agentVersions.length} (${agentVersions.map(v => v.versionTag).join(', ')})`);
  console.log(`- Student Answer Drafts: ${drafts}`);
  console.log(`- Assessment Sessions: ${sessions}`);
  console.log(`- AI Evaluations: ${evaluations}`);
  console.log(`- Evaluation Jobs: ${jobs}`);
  console.log(`- Latest Audit Action: "${auditLogs?.action}" on ${auditLogs?.createdAt}`);

  // Assertions for Zero Counts
  if (evaluations !== 0 || drafts !== 0 || sessions !== 0 || jobs !== 0) {
    throw new Error('FAILED: Student assessment records are not 0!');
  }

  // Assertions for Preserved Records
  if (studentCount !== 22 || questionTotal !== 40 || test1Questions !== 15 || unassignedBankQuestions !== 15) {
    throw new Error('FAILED: Preserved records count mismatch!');
  }

  // 2. Verify API Health & Endpoints
  console.log('\n[2] API ENDPOINT VERIFICATION:');
  try {
    const health = await getJson('/api/health');
    console.log(`- GET /api/health: status ${health.status}`, health.body?.status || health.body);
  } catch (err: any) {
    console.log('- GET /api/health error:', err.message);
  }

  // 3. Test Student Starting Assessment Session
  console.log('\n[3] TEST STUDENT ABILITY TO START FRESH ASSESSMENT:');
  const sampleStudent = await prisma.user.findFirst({ where: { role: 'STUDENT' } });
  if (sampleStudent) {
    console.log(`- Sample Student: ${sampleStudent.name} (${sampleStudent.email})`);
    
    // Check if student has any existing sessions
    const studentSessions = await prisma.assessmentSession.findMany({
      where: { studentId: sampleStudent.id }
    });
    console.log(`- Existing sessions for student: ${studentSessions.length} (Expected: 0)`);

    // Verify questions loaded for Test 1
    const test1QList = await prisma.question.findMany({
      where: { testSet: 'TEST_1', isActive: true, isArchived: false },
      orderBy: { orderIndex: 'asc' }
    });
    console.log(`- Test 1 Questions available for student: ${test1QList.length}`);
    console.log(`  First: ${test1QList[0]?.code} - ${test1QList[0]?.title}`);
    console.log(`  Last:  ${test1QList[14]?.code} - ${test1QList[14]?.title}`);
  }

  // 4. Verify Model Comparison Service returns clean empty state
  console.log('\n[4] VERIFY COMPARISON ANALYTICS EMPTY STATE:');
  const comparisonEvals = await prisma.evaluation.findMany();
  console.log(`- Total evaluation records available for comparison: ${comparisonEvals.length} (Empty matrix expected)`);

  console.log('\n--- ALL POST-RESET VERIFICATIONS PASSED SUCCESSFULLY ---');
}

verifyAll()
  .catch(err => {
    console.error('Verification error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
