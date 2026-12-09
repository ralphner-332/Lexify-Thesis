"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionDTO = void 0;
class SessionDTO {
    /**
     * Strictly sanitizes AssessmentSession and full questionsSnapshot for student response.
     * Model answer, statutory elements, provisions, variations, and keys are completely stripped on the server side.
     */
    static toStudentDTO(session, draftsMap) {
        let fullQuestions = [];
        try {
            fullQuestions = JSON.parse(session.questionsSnapshot || '[]');
        }
        catch {
            fullQuestions = [];
        }
        const firstQ = fullQuestions[0];
        const sessionTestSet = session.testSet || firstQ?.testSet ||
            (firstQ?.code?.startsWith('TEST2') ? 'TEST_2' :
                firstQ?.code?.startsWith('TEST3') ? 'TEST_3' :
                    firstQ?.code?.startsWith('TEST4') ? 'TEST_4' : 'TEST_1');
        const sanitizedQuestions = fullQuestions.map((q) => {
            const draft = draftsMap[q.id] || '';
            const qTestSet = q.testSet || session.testSet ||
                (q.code?.startsWith('TEST2') ? 'TEST_2' :
                    q.code?.startsWith('TEST3') ? 'TEST_3' :
                        q.code?.startsWith('TEST4') ? 'TEST_4' : 'TEST_1');
            return {
                id: q.id,
                code: q.code,
                title: q.title,
                testSet: qTestSet,
                scenario: q.scenario,
                orderIndex: q.orderIndex,
                draftAnswer: draft,
                isAnswered: draft.trim().length > 0,
            };
        });
        return {
            id: session.id,
            studentId: session.studentId,
            testSet: sessionTestSet,
            testNumber: session.testNumber !== undefined && session.testNumber !== null ? session.testNumber : (sessionTestSet === 'TEST_0' ? 0 : sessionTestSet === 'TEST_2' ? 2 : sessionTestSet === 'TEST_3' ? 3 : 1),
            researchVersion: session.researchVersion || (sessionTestSet === 'TEST_0' ? 'V0' : 'V1'),
            datasetType: session.datasetType || (sessionTestSet === 'TEST_0' ? 'PRELIMINARY_CALIBRATION' : (session.isDemo ? 'DEMO_TESTING' : 'OFFICIAL_STUDENT_EVALUATION')),
            answerSource: session.answerSource || (sessionTestSet === 'TEST_0' ? 'ATTORNEY_REFERENCE' : (session.isDemo ? 'DEMO_STUDENT' : 'STUDENT_SUBMISSION')),
            isDemo: Boolean(session.isDemo),
            status: session.status,
            startedAt: session.startedAt,
            submittedAt: session.submittedAt,
            questions: sanitizedQuestions,
        };
    }
}
exports.SessionDTO = SessionDTO;
