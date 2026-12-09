import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('=== Lexify: Classifying Test 0 & V0 Calibration Dataset ===\n');

  // 1. Ensure AgentVersion V0 exists
  let v0 = await prisma.agentVersion.findUnique({
    where: { versionTag: 'V0' },
  });

  if (!v0) {
    v0 = await prisma.agentVersion.create({
      data: {
        id: 'v0-preliminary-agent',
        versionTag: 'V0',
        label: 'Agent Version 0 (Preliminary Evaluator)',
        description: 'Preliminary calibration evaluator for attorney-approved ground truth answers.',
        systemInstructions: 'Preliminary baseline calibration evaluator.',
        skillsDefinition: '{}',
        rubricSnapshot: '{}',
        evaluationPatterns: '{}',
        modelConfig: '{}',
        changelog: JSON.stringify([
          {
            component: 'Evaluator Version',
            changeSummary: 'Established V0 Preliminary Evaluator for attorney ground truth calibration.',
            timestamp: new Date().toISOString(),
          },
        ]),
        isLocked: true,
        isActive: false,
      },
    });
    console.log('Created AgentVersion V0 record:', v0.id);
  } else {
    console.log('AgentVersion V0 already exists:', v0.id);
  }

  // 2. Classify historical calibration session '04dfe4e4-0dc9-42f1-b97b-b412378ae243'
  const histSession = await prisma.assessmentSession.findUnique({
    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
  });

  if (histSession) {
    await prisma.assessmentSession.update({
      where: { id: histSession.id },
      data: {
        testNumber: 0,
        testSet: 'TEST_0',
        researchVersion: 'V0',
        datasetType: 'PRELIMINARY_CALIBRATION',
        answerSource: 'ATTORNEY_REFERENCE',
      },
    });
    console.log('Updated historical session to Test 0 / V0 / PRELIMINARY_CALIBRATION');

    const evalUpdate = await prisma.evaluation.updateMany({
      where: { sessionId: histSession.id },
      data: {
        testNumber: 0,
        testSet: 'TEST_0',
        researchVersion: 'V0',
        datasetType: 'PRELIMINARY_CALIBRATION',
        answerSource: 'ATTORNEY_REFERENCE',
        agentVersionId: v0.id,
      },
    });
    console.log(`Updated ${evalUpdate.count} evaluations for historical session to Test 0 / V0`);
  }

  // 3. Classify any demo student sessions
  const studentSessions = await prisma.assessmentSession.findMany({
    where: {
      id: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    },
    include: { student: true },
  });

  for (const s of studentSessions) {
    const isAttorney = s.student?.name?.toLowerCase().includes('attorney') ||
      s.student?.email?.toLowerCase().includes('attorney') ||
      s.student?.name?.toLowerCase().includes('calibration');

    if (isAttorney) {
      await prisma.assessmentSession.update({
        where: { id: s.id },
        data: {
          testNumber: 0,
          testSet: 'TEST_0',
          researchVersion: 'V0',
          datasetType: 'PRELIMINARY_CALIBRATION',
          answerSource: 'ATTORNEY_REFERENCE',
        },
      });
      await prisma.evaluation.updateMany({
        where: { sessionId: s.id },
        data: {
          testNumber: 0,
          testSet: 'TEST_0',
          researchVersion: 'V0',
          datasetType: 'PRELIMINARY_CALIBRATION',
          answerSource: 'ATTORNEY_REFERENCE',
        },
      });
      console.log(`Classified session ${s.id} (${s.student?.name}) as PRELIMINARY_CALIBRATION`);
    } else {
      await prisma.assessmentSession.update({
        where: { id: s.id },
        data: {
          testNumber: 1,
          testSet: 'TEST_1',
          researchVersion: 'V1',
          datasetType: s.isDemo ? 'DEMO_TESTING' : 'OFFICIAL_STUDENT_EVALUATION',
          answerSource: s.isDemo ? 'DEMO_STUDENT' : 'STUDENT_SUBMISSION',
        },
      });
      await prisma.evaluation.updateMany({
        where: { sessionId: s.id },
        data: {
          testNumber: 1,
          testSet: 'TEST_1',
          researchVersion: 'V1',
          datasetType: s.isDemo ? 'DEMO_TESTING' : 'OFFICIAL_STUDENT_EVALUATION',
          answerSource: s.isDemo ? 'DEMO_STUDENT' : 'STUDENT_SUBMISSION',
        },
      });
      console.log(`Classified session ${s.id} (${s.student?.name}) as ${s.isDemo ? 'DEMO_TESTING' : 'OFFICIAL_STUDENT_EVALUATION'}`);
    }
  }

  // 4. Record Audit Log entry
  await prisma.auditLog.create({
    data: {
      action: 'CALIBRATION_DATASET_CLASSIFIED',
      entityType: 'AssessmentSession',
      entityId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
      userId: 'system-admin',
      userEmail: 'admin@fsuu.edu.ph',
      details: JSON.stringify({
        description: 'Classified attorney ground truth calibration dataset as Test 0 / V0 / PRELIMINARY_CALIBRATION.',
        testNumber: 0,
        researchVersion: 'V0',
        datasetType: 'PRELIMINARY_CALIBRATION',
        answerSource: 'ATTORNEY_REFERENCE',
        timestamp: new Date().toISOString(),
      }),
    },
  });

  console.log('\nAudit log record created successfully.');
  console.log('=== Classification Complete ===');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
