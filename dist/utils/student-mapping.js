"use strict";
/**
 * Canonical Anonymization Crosswalk for Official Research Participants
 *
 * Ground truth verified against:
 * 1. Independent Attorney Evaluation Workbook: Lexify_Expert_Grades_105_Mariel_Confirmed.xlsx (Sheet 3: Student Totals)
 * 2. Original Chronological Student Submissions (Test 1)
 * 3. Official Active V1 Retest Evaluation Records (315 evaluations across 7 students x 15 questions)
 * 4. Expert Evaluation Records in database (105 evaluations, exact score sums 67.36, 67.66, 64.66, 67.75, 68.86, 55.16, 69.48)
 *
 * DO NOT alter this mapping or sort arbitrarily by UUID hashes.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CANONICAL_STUDENT_REGISTRY = void 0;
exports.getCanonicalStudentCode = getCanonicalStudentCode;
exports.resolveStudentIdentifier = resolveStudentIdentifier;
exports.CANONICAL_STUDENT_REGISTRY = [
    {
        code: 'Student-01',
        name: 'Annie Castro',
        studentId: '730911fc-874f-432d-8822-29792e828b11',
        sessionId: '355a4ff1-cf9f-4203-92bc-a26d5c102d3e',
        pdfAlias: 'ANNIE JEAN MAE R. CAMINO-CASTRO',
        expertScoreTotal: 67.36,
    },
    {
        code: 'Student-02',
        name: 'Marie Molde',
        studentId: '11475b0e-14ec-45f2-9883-438463ab8597',
        sessionId: '195f7b7b-bdd7-4788-8c27-02b754d4f4b5',
        pdfAlias: 'MARIE ANN MOLDE',
        expertScoreTotal: 67.66,
    },
    {
        code: 'Student-03',
        name: 'Charles Sapon',
        studentId: 'ed3cb915-3062-46c5-950e-3a59c65efb3a',
        sessionId: '22b6baaa-3be2-48a3-93b6-44745aea886d',
        pdfAlias: 'CHARLES EVAN SAPON',
        expertScoreTotal: 64.66,
    },
    {
        code: 'Student-04',
        name: 'Mariel Bayen',
        studentId: 'bc896aaa-a25e-47b5-868a-0841bb252cd6',
        sessionId: 'a909869d-a613-4848-b52c-e4400e86996e',
        pdfAlias: 'MARIEL ESPILOY',
        expertScoreTotal: 67.75,
    },
    {
        code: 'Student-05',
        name: 'Frances Bequilla',
        studentId: 'feb9700a-923e-4b6a-ba57-559f8f65ae54',
        sessionId: 'cf97d0cc-a71e-43bb-96a1-55aba487c4e9',
        pdfAlias: 'FRANCES EL E. BEQUILLA',
        expertScoreTotal: 68.86,
    },
    {
        code: 'Student-06',
        name: 'James Autor',
        studentId: 'dd2f7a54-ffe1-480e-aa82-b10658a12501',
        sessionId: 'ebdcb1da-3bc2-4b71-8526-1920be6f7c23',
        pdfAlias: 'JAMES AUTOR',
        expertScoreTotal: 55.16,
    },
    {
        code: 'Student-07',
        name: 'Frank Prajes',
        studentId: 'd88a29c2-fccb-4479-83da-dbaa9491a316',
        sessionId: '9515fb1e-3a70-423d-8b6f-abd3d539f4cb',
        pdfAlias: 'FRANK PRAJES',
        expertScoreTotal: 69.48,
    },
];
const studentIdToCodeMap = new Map();
const sessionIdToCodeMap = new Map();
exports.CANONICAL_STUDENT_REGISTRY.forEach((st) => {
    studentIdToCodeMap.set(st.studentId, st.code);
    sessionIdToCodeMap.set(st.sessionId, st.code);
});
/**
 * Resolves the canonical anonymous student identifier (Student-01 .. Student-07)
 * from a studentId, sessionId, or user UUID.
 */
function getCanonicalStudentCode(idOrSessionId) {
    if (!idOrSessionId)
        return undefined;
    return studentIdToCodeMap.get(idOrSessionId) || sessionIdToCodeMap.get(idOrSessionId);
}
/**
 * Returns canonical student code or fallback label
 */
function resolveStudentIdentifier(idOrSessionId, isCalibration) {
    if (isCalibration || idOrSessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243') {
        return 'Attorney Ground Truth Calibration';
    }
    const canonical = getCanonicalStudentCode(idOrSessionId);
    return canonical || 'Student';
}
