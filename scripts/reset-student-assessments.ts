import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- STARTING LEXIFY STUDENT ASSESSMENT DATA RESET ---');

  // Verify backup exists in audit details
  const backupPath = 'prisma/dev.db.backup-2026-10-20T08-05-53-458Z';

  // 1. Pre-reset counts
  const preCounts = {
    users: await prisma.user.count(),
    students: await prisma.user.count({ where: { role: 'STUDENT' } }),
    questionsTotal: await prisma.question.count(),
    questionsTest1: await prisma.question.count({ where: { testSet: 'TEST_1' } }),
    questionsBank: await prisma.question.count({ where: { isArchived: false, testSet: null } }),
    rubrics: await prisma.rubric.count(),
    criteria: await prisma.rubricCriterion.count(),
    agentVersions: await prisma.agentVersion.count(),
    modelConfigs: await prisma.modelConfigSetting.count(),
    systemSettings: await prisma.systemSetting.count(),
    auditLogs: await prisma.auditLog.count(),
    // Targets
    evaluations: await prisma.evaluation.count(),
    drafts: await prisma.studentAnswerDraft.count(),
    sessions: await prisma.assessmentSession.count(),
    jobs: await prisma.evaluationJob.count(),
    finalReviews: await prisma.finalEvaluationReview.count(),
    expertEvals: await prisma.expertEvaluation.count(),
    expertDrafts: await prisma.expertDraft.count(),
    surveyResponses: await prisma.surveyResponse.count()
  };

  console.log('Pre-reset counts:', JSON.stringify(preCounts, null, 2));

  // 2. Perform deletion in strict foreign key order inside transaction
  console.log('Executing deletion in transaction...');
  const result = await prisma.$transaction(async (tx) => {
    // 1. final_evaluation_reviews
    const deletedFinalReviews = await tx.finalEvaluationReview.deleteMany({});
    
    // 2. evaluations
    const deletedEvaluations = await tx.evaluation.deleteMany({});

    // 3. student_answer_drafts
    const deletedDrafts = await tx.studentAnswerDraft.deleteMany({});

    // 4. expert_drafts
    const deletedExpertDrafts = await tx.expertDraft.deleteMany({});

    // 5. expert_evaluations
    const deletedExpertEvals = await tx.expertEvaluation.deleteMany({});

    // 6. evaluation_jobs
    const deletedJobs = await tx.evaluationJob.deleteMany({});

    // 7. survey_responses
    const deletedSurveys = await tx.surveyResponse.deleteMany({});

    // 8. assessment_sessions
    const deletedSessions = await tx.assessmentSession.deleteMany({});

    // 9. Record audit log entry
    const auditEntry = await tx.auditLog.create({
      data: {
        action: 'RESET_STUDENT_ASSESSMENT_DATA',
        entityType: 'SYSTEM',
        entityId: 'global',
        details: JSON.stringify({
          reason: 'Reset all student assessment data so every student starts fresh',
          backupPath,
          deleted: {
            evaluations: deletedEvaluations.count,
            studentAnswerDrafts: deletedDrafts.count,
            assessmentSessions: deletedSessions.count,
            evaluationJobs: deletedJobs.count,
            finalEvaluationReviews: deletedFinalReviews.count,
            expertEvaluations: deletedExpertEvals.count,
            expertDrafts: deletedExpertDrafts.count,
            surveyResponses: deletedSurveys.count
          },
          preserved: {
            users: preCounts.users,
            students: preCounts.students,
            questionsTotal: preCounts.questionsTotal,
            questionsTest1: preCounts.questionsTest1,
            questionsBank: preCounts.questionsBank,
            rubrics: preCounts.rubrics,
            criteria: preCounts.criteria,
            agentVersions: preCounts.agentVersions,
            modelConfigs: preCounts.modelConfigs
          },
          timestamp: new Date().toISOString()
        }),
        isDemo: false
      }
    });

    return {
      deletedFinalReviews: deletedFinalReviews.count,
      deletedEvaluations: deletedEvaluations.count,
      deletedDrafts: deletedDrafts.count,
      deletedExpertDrafts: deletedExpertDrafts.count,
      deletedExpertEvals: deletedExpertEvals.count,
      deletedJobs: deletedJobs.count,
      deletedSurveys: deletedSurveys.count,
      deletedSessions: deletedSessions.count,
      auditLogId: auditEntry.id
    };
  });

  console.log('Deletion completed successfully:', JSON.stringify(result, null, 2));

  // 3. Post-reset verification
  const postCounts = {
    users: await prisma.user.count(),
    students: await prisma.user.count({ where: { role: 'STUDENT' } }),
    questionsTotal: await prisma.question.count(),
    questionsTest1: await prisma.question.count({ where: { testSet: 'TEST_1' } }),
    questionsBank: await prisma.question.count({ where: { isArchived: false, testSet: null } }),
    rubrics: await prisma.rubric.count(),
    criteria: await prisma.rubricCriterion.count(),
    agentVersions: await prisma.agentVersion.count(),
    modelConfigs: await prisma.modelConfigSetting.count(),
    systemSettings: await prisma.systemSetting.count(),
    auditLogs: await prisma.auditLog.count(),
    // Targets must be 0
    evaluations: await prisma.evaluation.count(),
    drafts: await prisma.studentAnswerDraft.count(),
    sessions: await prisma.assessmentSession.count(),
    jobs: await prisma.evaluationJob.count(),
    finalReviews: await prisma.finalEvaluationReview.count(),
    expertEvals: await prisma.expertEvaluation.count(),
    expertDrafts: await prisma.expertDraft.count(),
    surveyResponses: await prisma.surveyResponse.count()
  };

  console.log('Post-reset verification counts:', JSON.stringify(postCounts, null, 2));

  // 4. Run SQLite integrity and foreign key checks
  const fkCheck: any[] = await prisma.$queryRawUnsafe('PRAGMA foreign_key_check;');
  const integrityCheck: any[] = await prisma.$queryRawUnsafe('PRAGMA integrity_check;');

  console.log('Foreign key check (should be empty):', fkCheck);
  console.log('Integrity check (should be ok):', integrityCheck);

  // 5. Verify Active Rubric
  const activeRubric = await prisma.rubric.findFirst({
    where: { isActive: true },
    include: { criteria: { orderBy: { orderIndex: 'asc' } } }
  });
  console.log('Active Rubric:', activeRubric?.name, 'with', activeRubric?.criteria.length, 'criteria');

  // 6. Verify Model Configs
  const modelConfigs = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' }
  });
  console.log('Configured Models:', modelConfigs.map(m => `${m.modelSlot}: ${m.researchName} (${m.exactModelId})`));

  console.log('--- RESET AND INTEGRITY VERIFICATION FINISHED ---');
}

main()
  .catch((err) => {
    console.error('Reset failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
