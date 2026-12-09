"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportService = void 0;
const prisma_1 = require("../lib/prisma");
const statistics_service_1 = require("./statistics.service");
const evaluation_service_1 = require("./evaluation.service");
const exceljs_1 = __importDefault(require("exceljs"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const scoring_1 = require("../utils/scoring");
const student_mapping_1 = require("../utils/student-mapping");
class ExportService {
    /**
     * Generates a comprehensive JSON bundle containing all 10 research datasets.
     * Server default: isDemo = false (research data only).
     */
    static async exportResearchBundleJSON(options) {
        const isDemoFilter = options?.isDemo !== undefined ? options.isDemo : false;
        const datasets = await this.fetchAllDatasets(isDemoFilter);
        const recordCounts = {};
        Object.keys(datasets).forEach((key) => {
            recordCounts[key] = datasets[key]?.length || 0;
        });
        return {
            metadata: {
                title: 'Lexify Academic Research Dataset Export Bundle (Multi-LLM Comparative Study)',
                version: '3.0',
                exportedAt: new Date().toISOString(),
                isDemo: isDemoFilter,
                disclaimer: 'ACADEMIC RESEARCH PROTOTYPE — Evaluates student written essay answers for comparative research on local LLMs (Meta Llama 3.2 3B, Microsoft Phi-4-mini 3.8B, Google Gemma 2 2B). Not an official legal exam, bar review grading system, or legal advice.',
                recordCounts,
            },
            datasets,
        };
    }
    /**
     * Generates a dictionary of CSV strings for all 10 research datasets.
     * Server default: isDemo = false.
     */
    static async exportResearchDatasetsCSV(options) {
        const isDemoFilter = options?.isDemo !== undefined ? options.isDemo : false;
        const datasets = await this.fetchAllDatasets(isDemoFilter);
        const csvMap = {};
        csvMap['01_student_submissions.csv'] = this.arrayToCSV(datasets.submissions);
        csvMap['02_llama_3_2_3b_evaluations.csv'] = this.arrayToCSV(datasets.llamaEvaluations);
        csvMap['03_phi_4_mini_evaluations.csv'] = this.arrayToCSV(datasets.phi4Evaluations);
        csvMap['04_gemma_2_2b_evaluations.csv'] = this.arrayToCSV(datasets.gemma2Evaluations);
        csvMap['05_model_comparative_matrix.csv'] = this.arrayToCSV(datasets.comparativeMatrix);
        csvMap['06_lexical_semantic_analysis.csv'] = this.arrayToCSV(datasets.lexicalSemanticAnalysis);
        csvMap['07_student_usability_surveys.csv'] = this.arrayToCSV(datasets.studentSurveys);
        csvMap['08_model_configurations.csv'] = this.arrayToCSV(datasets.modelConfigs);
        csvMap['09_scoring_rubric.csv'] = this.arrayToCSV(datasets.scoringRubrics);
        csvMap['10_research_data_dictionary.csv'] = this.arrayToCSV(datasets.dataDictionary);
        // Keep model alias keys for backward compatibility
        csvMap['02_llama_3_1_8b_evaluations.csv'] = this.arrayToCSV(datasets.llamaEvaluations);
        csvMap['03_mistral_7b_evaluations.csv'] = this.arrayToCSV(datasets.phi4Evaluations);
        csvMap['04_gemma_2_9b_evaluations.csv'] = this.arrayToCSV(datasets.gemma2Evaluations);
        csvMap['02_ai_evaluations.csv'] = this.arrayToCSV(datasets.allAiEvaluations);
        csvMap['03_expert_evaluations.csv'] = this.arrayToCSV(datasets.expertEvaluations || []);
        csvMap['04_paired_comparisons.csv'] = this.arrayToCSV(datasets.comparisons || []);
        csvMap['05_refinement_logs.csv'] = this.arrayToCSV(datasets.refinementLogs || []);
        csvMap['06_agent_versions.csv'] = this.arrayToCSV(datasets.agentVersions || []);
        csvMap['07_final_v3_expert_reviews.csv'] = this.arrayToCSV(datasets.finalV3Reviews || []);
        csvMap['09_expert_capability_surveys.csv'] = this.arrayToCSV(datasets.expertSurveys || []);
        return csvMap;
    }
    /**
     * Generates Class Record Excel (.xlsx) export with side-by-side three-model columns (Llama 3.2, Phi-4 Mini, Gemma 2).
     * Exact layout matching the Model Comparison dashboard:
     * Title row -> Dual headers -> Student section banners -> Q01..Q10 breakdown rows -> Weighted score summary rows.
     * Supports selecting an individual test ('TEST_1'..'TEST_4') or 'ALL' (multi-sheet workbook).
     */
    static async exportClassRecordExcel(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : false;
        const requestedTest = (options?.testSet || 'TEST_1').toUpperCase();
        const requestedIteration = (options?.iteration || 'V1').toUpperCase();
        const testSetsToExport = requestedTest === 'ALL'
            ? ['TEST_1', 'TEST_2', 'TEST_3']
            : requestedTest === 'TEST_0'
                ? ['TEST_0']
                : [requestedTest];
        // Query preliminary calibration evaluations
        const prelimRes = await evaluation_service_1.EvaluationService.getAdminEvaluations({
            dataset: 'PRELIMINARY',
            calibrationRun: options?.calibrationRun || 'v2',
        });
        const prelimEvals = prelimRes.evaluations.map((e) => ({
            ...e,
            student: { name: e.studentName, email: e.studentEmail },
            questionSnapshot: JSON.stringify(e.questionSnapshot),
            criterionScores: JSON.stringify(e.criterionScores),
        }));
        // Build iteration-aware query for official student evaluations
        const officialWhere = {
            sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
            isDemo: false,
        };
        if (requestedIteration === 'V1') {
            officialWhere.datasetType = 'OFFICIAL_STUDENT_RETEST';
            officialWhere.regrades = { none: {} }; // Exclude superseded
        }
        else if (requestedIteration === 'V2') {
            officialWhere.researchVersion = 'V2';
            officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
            officialWhere.regrades = { none: {} };
        }
        else if (requestedIteration === 'V3') {
            officialWhere.researchVersion = 'V3';
            officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
            officialWhere.regrades = { none: {} };
        }
        else {
            officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
        }
        if (options?.isDemo !== undefined) {
            officialWhere.isDemo = options.isDemo;
        }
        // Query official student evaluations
        const officialEvals = await prisma_1.prisma.evaluation.findMany({
            where: officialWhere,
            include: {
                student: true,
                session: true,
            },
            orderBy: { createdAt: 'asc' },
        });
        const evaluations = requestedTest === 'TEST_0'
            ? prelimEvals
            : officialEvals;
        const questions = await prisma_1.prisma.question.findMany({
            orderBy: { orderIndex: 'asc' },
        });
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = 'Lexify Academic Research System';
        workbook.created = new Date();
        const parseCriteria = (e) => {
            const criteria = safeParseJson(e?.criterionScores, []);
            const form = criteria.find((c) => c.criterionName?.toLowerCase().includes('form'))?.score ?? 0;
            const answer = criteria.find((c) => c.criterionName?.toLowerCase().includes('answer'))?.score ?? 0;
            const rule = criteria.find((c) => c.criterionName?.toLowerCase().includes('rule'))?.score ?? 0;
            const app = criteria.find((c) => c.criterionName?.toLowerCase().includes('app'))?.score ?? 0;
            const conc = criteria.find((c) => c.criterionName?.toLowerCase().includes('conc'))?.score ?? 0;
            const isDecimal = (0, scoring_1.isDecimalScoringRubric)(e);
            if (isDecimal) {
                const finalScore = Number((form + answer + rule + app + conc).toFixed(2));
                const weightedPercentage = Number(((finalScore / 5.00) * 100).toFixed(2));
                return {
                    form,
                    answer,
                    rule,
                    app,
                    conc,
                    total: finalScore,
                    rawPercentage: weightedPercentage,
                    weightedPercentage,
                    finalScore,
                    roundedScore: finalScore,
                    isDecimal: true,
                    createdAt: e?.createdAt ? new Date(e.createdAt).getTime() : 0,
                    datasetType: e?.datasetType || '',
                };
            }
            // Calculate Total by summing the five criterion scores (support genuine decimals)
            const rawPercentage = Math.round((form + answer + rule + app + conc) * 100) / 100;
            // Converted to 5-point scale: (rawPercentage / 100) * 5 (i.e. rawPercentage / 20)
            const rawOutOf5 = rawPercentage / 20;
            const roundedScore = e ? (0, scoring_1.roundToCustomFivePoint)(rawOutOf5) : 0;
            return {
                form,
                answer,
                rule,
                app,
                conc,
                total: Number(rawOutOf5.toFixed(2)),
                rawPercentage,
                weightedPercentage: rawPercentage,
                finalScore: Number(rawOutOf5.toFixed(2)),
                roundedScore,
                isDecimal: false,
                createdAt: e?.createdAt ? new Date(e.createdAt).getTime() : 0,
                datasetType: e?.datasetType || '',
            };
        };
        const thinBorder = { style: 'thin', color: { argb: 'FFCBD5E1' } };
        const mediumBorder = { style: 'medium', color: { argb: 'FF94A3B8' } };
        const thickBorder = { style: 'medium', color: { argb: 'FF64748B' } };
        const doubleBottom = { style: 'double', color: { argb: 'FF475569' } };
        for (const testSetKey of testSetsToExport) {
            const testNum = testSetKey.replace('TEST_', '');
            const sheetName = testSetKey === 'TEST_0' ? 'Test 0' : `Test ${testNum}`;
            const prefix = `TEST${testNum}`;
            // 1. Filter evaluations for this test set
            const relevantEvals = evaluations.filter((e) => {
                if (testSetKey === 'TEST_0') {
                    return e.testSet === 'TEST_0' || e.testNumber === 0 || e.datasetType === 'PRELIMINARY_CALIBRATION' || e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243';
                }
                if (e.testSet === 'TEST_0' || e.testNumber === 0 || e.datasetType === 'PRELIMINARY_CALIBRATION' || e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243') {
                    return false;
                }
                const q = questions.find((item) => item.id === e.questionId);
                const qSnap = safeParseJson(e.questionSnapshot, {});
                const qSet = q?.testSet || qSnap?.testSet;
                const qCode = q?.code || qSnap?.code || '';
                return qSet === testSetKey || qCode.startsWith(prefix);
            });
            // 2. Group evaluations by student
            const studentMap = new Map();
            relevantEvals.forEach((e) => {
                const q = questions.find((item) => item.id === e.questionId);
                const qSnap = safeParseJson(e.questionSnapshot, {});
                const qCode = q?.code || qSnap?.code || 'Q01';
                const qTitle = q?.title || qSnap?.title || '';
                const orderIndex = q?.orderIndex ?? qSnap?.orderIndex ?? 0;
                const studentKey = e.studentId || 'unknown';
                if (!studentMap.has(studentKey)) {
                    studentMap.set(studentKey, {
                        studentId: e.studentId,
                        studentName: e.student?.name || 'Student',
                        studentEmail: e.student?.email || '',
                        questionMap: new Map(),
                    });
                }
                const st = studentMap.get(studentKey);
                if (!st.questionMap.has(qCode)) {
                    st.questionMap.set(qCode, {
                        questionCode: qCode,
                        questionTitle: qTitle,
                        orderIndex,
                        modelA: undefined,
                        modelB: undefined,
                        modelC: undefined,
                    });
                }
                const qRow = st.questionMap.get(qCode);
                const scores = parseCriteria(e);
                const shouldAssignScore = (current, candidate) => {
                    if (!current)
                        return true;
                    const candidateIsRetest = candidate.datasetType === 'OFFICIAL_STUDENT_RETEST';
                    const currentIsRetest = current.datasetType === 'OFFICIAL_STUDENT_RETEST';
                    if (candidateIsRetest && !currentIsRetest)
                        return true;
                    if (candidateIsRetest && currentIsRetest) {
                        return candidate.createdAt > current.createdAt;
                    }
                    return false;
                };
                if (e.modelSlot === 'MODEL_A' || (!e.modelSlot && !qRow.modelA)) {
                    if (shouldAssignScore(qRow.modelA, scores))
                        qRow.modelA = scores;
                }
                else if (e.modelSlot === 'MODEL_B') {
                    if (shouldAssignScore(qRow.modelB, scores))
                        qRow.modelB = scores;
                }
                else if (e.modelSlot === 'MODEL_C') {
                    if (shouldAssignScore(qRow.modelC, scores))
                        qRow.modelC = scores;
                }
            });
            // Sort students by canonical research participant order (Student-01 through Student-07)
            const sortedStudents = Array.from(studentMap.values()).sort((a, b) => {
                const codeA = (0, student_mapping_1.resolveStudentIdentifier)(a.studentId, testSetKey === 'TEST_0');
                const codeB = (0, student_mapping_1.resolveStudentIdentifier)(b.studentId, testSetKey === 'TEST_0');
                return codeA.localeCompare(codeB, undefined, { numeric: true });
            });
            const anonymizedCodeMap = new Map();
            sortedStudents.forEach((st) => {
                anonymizedCodeMap.set(st.studentId, (0, student_mapping_1.resolveStudentIdentifier)(st.studentId, testSetKey === 'TEST_0'));
            });
            const totalStudents = sortedStudents.length;
            const totalQuestionRows = sortedStudents.reduce((acc, s) => acc + s.questionMap.size, 0);
            const ws = workbook.addWorksheet(sheetName, {
                views: [{ showGridLines: true }],
            });
            // Column widths (Col 1 to 23: A to W)
            ws.columns = [
                { key: 'c1', width: 44 }, // Question Description
                { key: 'c2', width: 14 }, // Code
                // LLAMA 3.2 (Cols 3 to 9)
                { key: 'c3', width: 10 },
                { key: 'c4', width: 10 },
                { key: 'c5', width: 10 },
                { key: 'c6', width: 10 },
                { key: 'c7', width: 10 },
                { key: 'c8', width: 12 },
                { key: 'c9', width: 14 },
                // PHI-4 MINI (Cols 10 to 16)
                { key: 'c10', width: 10 },
                { key: 'c11', width: 10 },
                { key: 'c12', width: 10 },
                { key: 'c13', width: 10 },
                { key: 'c14', width: 10 },
                { key: 'c15', width: 12 },
                { key: 'c16', width: 14 },
                // GEMMA 2 (Cols 17 to 23)
                { key: 'c17', width: 10 },
                { key: 'c18', width: 10 },
                { key: 'c19', width: 10 },
                { key: 'c20', width: 10 },
                { key: 'c21', width: 10 },
                { key: 'c22', width: 12 },
                { key: 'c23', width: 14 },
            ];
            // Row 1: Title Banner
            ws.mergeCells('A1:W1');
            const r1 = ws.getCell('A1');
            r1.value = testSetKey === 'TEST_0'
                ? `Test 0 Calibration Matrix (${totalStudents} Sources · ${totalQuestionRows} Question Rows)`
                : totalStudents === 0
                    ? `Test ${testNum} Evaluation Matrix (Reserved for Official Student Testing)`
                    : `Test ${testNum} Evaluation Matrix (${totalStudents} Students · ${totalQuestionRows} Question Rows)`;
            r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
            r1.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
            r1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            ws.getRow(1).height = 28;
            // Row 2: Header 1 (Model Categories)
            ws.mergeCells('A2:B2');
            const r2_ab = ws.getCell('A2');
            r2_ab.value = testSetKey === 'TEST_0' ? 'CALIBRATION SOURCE / QUESTION' : 'STUDENT NAME / QUESTION';
            r2_ab.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
            r2_ab.font = { name: 'Calibri', bold: true, color: { argb: 'FF334155' }, size: 10 };
            r2_ab.alignment = { vertical: 'middle', horizontal: 'center' };
            ws.mergeCells('C2:I2');
            const r2_llama = ws.getCell('C2');
            r2_llama.value = 'LLAMA 3.2';
            r2_llama.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
            r2_llama.font = { name: 'Calibri', bold: true, color: { argb: 'FF1E3A8A' }, size: 11 };
            r2_llama.alignment = { vertical: 'middle', horizontal: 'center' };
            ws.mergeCells('J2:P2');
            const r2_phi = ws.getCell('J2');
            r2_phi.value = 'PHI-4 MINI';
            r2_phi.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
            r2_phi.font = { name: 'Calibri', bold: true, color: { argb: 'FF581C87' }, size: 11 };
            r2_phi.alignment = { vertical: 'middle', horizontal: 'center' };
            ws.mergeCells('Q2:W2');
            const r2_gemma = ws.getCell('Q2');
            r2_gemma.value = 'GEMMA 2';
            r2_gemma.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
            r2_gemma.font = { name: 'Calibri', bold: true, color: { argb: 'FF064E3B' }, size: 11 };
            r2_gemma.alignment = { vertical: 'middle', horizontal: 'center' };
            ws.getRow(2).height = 24;
            // Apply borders to Row 2
            for (let c = 1; c <= 23; c++) {
                const cell = ws.getRow(2).getCell(c);
                cell.border = {
                    top: thinBorder,
                    bottom: thinBorder,
                    left: (c === 1 || c === 3 || c === 10 || c === 17) ? mediumBorder : thinBorder,
                    right: (c === 2 || c === 9 || c === 16 || c === 23) ? mediumBorder : thinBorder,
                };
            }
            const isSheetDecimal = relevantEvals.some((e) => (0, scoring_1.isDecimalScoringRubric)(e));
            // Row 3: Header 2 (Criteria & Weights)
            const r3Values = isSheetDecimal
                ? [
                    'Question Description',
                    'Code',
                    'Form (/0.75)', 'Answer (/0.75)', 'Rule (/1.50)', 'Application (/1.50)', 'Conclusion (/0.50)', 'Weighted Total (%)', 'Final Score (/5.00)',
                    'Form (/0.75)', 'Answer (/0.75)', 'Rule (/1.50)', 'Application (/1.50)', 'Conclusion (/0.50)', 'Weighted Total (%)', 'Final Score (/5.00)',
                    'Form (/0.75)', 'Answer (/0.75)', 'Rule (/1.50)', 'Application (/1.50)', 'Conclusion (/0.50)', 'Weighted Total (%)', 'Final Score (/5.00)',
                ]
                : [
                    'Question Description',
                    'Code',
                    'Form (15%)', 'Answer (15%)', 'Rule (30%)', 'Application (30%)', 'Conclusion (10%)', 'Total (/5.00)', 'Rounded Score (/5)',
                    'Form (15%)', 'Answer (15%)', 'Rule (30%)', 'Application (30%)', 'Conclusion (10%)', 'Total (/5.00)', 'Rounded Score (/5)',
                    'Form (15%)', 'Answer (15%)', 'Rule (30%)', 'Application (30%)', 'Conclusion (10%)', 'Total (/5.00)', 'Rounded Score (/5)',
                ];
            const r3 = ws.getRow(3);
            r3.values = r3Values;
            r3.height = 26;
            for (let c = 1; c <= 23; c++) {
                const cell = r3.getCell(c);
                let bgColor = 'FFF8FAFC';
                let textColor = 'FF475569';
                let bold = true;
                if (c >= 3 && c <= 7) {
                    bgColor = 'FFEFF6FF';
                    textColor = 'FF1E40AF';
                }
                else if (c === 8) {
                    bgColor = 'FFDBEAFE';
                    textColor = 'FF1E3A8A';
                }
                else if (c === 9) {
                    bgColor = 'FFBFDBFE';
                    textColor = 'FF1E3A8A';
                }
                else if (c >= 10 && c <= 14) {
                    bgColor = 'FFFAF5FF';
                    textColor = 'FF6B21A8';
                }
                else if (c === 15) {
                    bgColor = 'FFF3E8FF';
                    textColor = 'FF581C87';
                }
                else if (c === 16) {
                    bgColor = 'FFE9D5FF';
                    textColor = 'FF581C87';
                }
                else if (c >= 17 && c <= 21) {
                    bgColor = 'FFECFDF5';
                    textColor = 'FF047857';
                }
                else if (c === 22) {
                    bgColor = 'FFD1FAE5';
                    textColor = 'FF064E3B';
                }
                else if (c === 23) {
                    bgColor = 'FFA7F3D0';
                    textColor = 'FF064E3B';
                }
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
                cell.font = { name: 'Calibri', bold, color: { argb: textColor }, size: (c === 8 || c === 9 || c === 15 || c === 16 || c === 22 || c === 23) ? 9.5 : 8.5 };
                cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center' };
                cell.border = {
                    top: thinBorder,
                    bottom: mediumBorder,
                    left: (c === 1 || c === 3 || c === 10 || c === 17) ? mediumBorder : thinBorder,
                    right: (c === 2 || c === 9 || c === 16 || c === 23) ? mediumBorder : thinBorder,
                };
            }
            if (sortedStudents.length === 0) {
                ws.mergeCells('A4:W4');
                const emptyCell = ws.getCell('A4');
                emptyCell.value = `No official student evaluations yet. Test ${testNum} is reserved for future official student testing.`;
                emptyCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
                emptyCell.font = { name: 'Calibri', bold: true, italic: true, color: { argb: 'FF64748B' }, size: 10.5 };
                emptyCell.alignment = { vertical: 'middle', horizontal: 'center' };
                for (let c = 1; c <= 23; c++) {
                    ws.getRow(4).getCell(c).border = {
                        top: thinBorder,
                        bottom: mediumBorder,
                        left: c === 1 ? mediumBorder : undefined,
                        right: c === 23 ? mediumBorder : undefined,
                    };
                }
                ws.getRow(4).height = 28;
                continue;
            }
            let currentRow = 4;
            // Populate each Student Block
            for (const student of sortedStudents) {
                // A. Student Section Banner
                ws.mergeCells(`A${currentRow}:W${currentRow}`);
                const studentCell = ws.getCell(`A${currentRow}`);
                const anonymizedCode = anonymizedCodeMap.get(student.studentId) || 'Student';
                studentCell.value = testSetKey === 'TEST_0'
                    ? `CALIBRATION SOURCE:  ${student.studentName}`
                    : `ANONYMOUS PARTICIPANT:  ${anonymizedCode}  (ID: ${student.studentId.slice(0, 8)}...) · Iteration: ${requestedIteration}`;
                studentCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
                studentCell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' }, size: 10.5 };
                studentCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
                ws.getRow(currentRow).height = 24;
                for (let c = 1; c <= 23; c++) {
                    ws.getRow(currentRow).getCell(c).border = {
                        top: thickBorder,
                        bottom: mediumBorder,
                        left: c === 1 ? mediumBorder : undefined,
                        right: c === 23 ? mediumBorder : undefined,
                    };
                }
                currentRow++;
                // B. Questions Q01..Q10
                const sortedQuestions = Array.from(student.questionMap.values()).sort((a, b) => {
                    if (a.orderIndex !== b.orderIndex)
                        return a.orderIndex - b.orderIndex;
                    return a.questionCode.localeCompare(b.questionCode, undefined, { numeric: true });
                });
                let llamaRoundedSum = 0;
                let phiRoundedSum = 0;
                let gemmaRoundedSum = 0;
                for (const q of sortedQuestions) {
                    const qRow = ws.getRow(currentRow);
                    qRow.height = 21;
                    const aTot = q.modelA ? (isSheetDecimal ? `${Number(q.modelA.weightedPercentage).toFixed(2)}%` : Number(q.modelA.total).toFixed(2)) : '-';
                    const aRnd = q.modelA ? (isSheetDecimal ? Number(q.modelA.finalScore).toFixed(2) : q.modelA.roundedScore) : '-';
                    const bTot = q.modelB ? (isSheetDecimal ? `${Number(q.modelB.weightedPercentage).toFixed(2)}%` : Number(q.modelB.total).toFixed(2)) : '-';
                    const bRnd = q.modelB ? (isSheetDecimal ? Number(q.modelB.finalScore).toFixed(2) : q.modelB.roundedScore) : '-';
                    const cTot = q.modelC ? (isSheetDecimal ? `${Number(q.modelC.weightedPercentage).toFixed(2)}%` : Number(q.modelC.total).toFixed(2)) : '-';
                    const cRnd = q.modelC ? (isSheetDecimal ? Number(q.modelC.finalScore).toFixed(2) : q.modelC.roundedScore) : '-';
                    if (q.modelA?.finalScore !== undefined)
                        llamaRoundedSum += (isSheetDecimal ? q.modelA.finalScore : q.modelA.roundedScore);
                    if (q.modelB?.finalScore !== undefined)
                        phiRoundedSum += (isSheetDecimal ? q.modelB.finalScore : q.modelB.roundedScore);
                    if (q.modelC?.finalScore !== undefined)
                        gemmaRoundedSum += (isSheetDecimal ? q.modelC.finalScore : q.modelC.roundedScore);
                    qRow.values = [
                        q.questionTitle,
                        q.questionCode,
                        // Llama 3.2
                        q.modelA ? Number(q.modelA.form).toFixed(2) : '-',
                        q.modelA ? Number(q.modelA.answer).toFixed(2) : '-',
                        q.modelA ? Number(q.modelA.rule).toFixed(2) : '-',
                        q.modelA ? Number(q.modelA.app).toFixed(2) : '-',
                        q.modelA ? Number(q.modelA.conc).toFixed(2) : '-',
                        aTot !== '-' ? aTot : '-',
                        aRnd,
                        // Phi-4
                        q.modelB ? Number(q.modelB.form).toFixed(2) : '-',
                        q.modelB ? Number(q.modelB.answer).toFixed(2) : '-',
                        q.modelB ? Number(q.modelB.rule).toFixed(2) : '-',
                        q.modelB ? Number(q.modelB.app).toFixed(2) : '-',
                        q.modelB ? Number(q.modelB.conc).toFixed(2) : '-',
                        bTot !== '-' ? bTot : '-',
                        bRnd,
                        // Gemma
                        q.modelC ? Number(q.modelC.form).toFixed(2) : '-',
                        q.modelC ? Number(q.modelC.answer).toFixed(2) : '-',
                        q.modelC ? Number(q.modelC.rule).toFixed(2) : '-',
                        q.modelC ? Number(q.modelC.app).toFixed(2) : '-',
                        q.modelC ? Number(q.modelC.conc).toFixed(2) : '-',
                        cTot !== '-' ? cTot : '-',
                        cRnd,
                    ];
                    // Format cells
                    for (let c = 1; c <= 23; c++) {
                        const cell = qRow.getCell(c);
                        let fillArgb = undefined;
                        let fontColor = 'FF334155';
                        let bold = false;
                        if (c === 2) {
                            bold = true;
                            fontColor = 'FF0F172A';
                        }
                        else if (c === 8) {
                            fillArgb = 'FFEFF6FF';
                            fontColor = 'FF1E40AF';
                        }
                        else if (c === 9) {
                            fillArgb = 'FFDBEAFE';
                            fontColor = 'FF1E3A8A';
                            bold = true;
                        }
                        else if (c === 15) {
                            fillArgb = 'FFFAF5FF';
                            fontColor = 'FF6B21A8';
                        }
                        else if (c === 16) {
                            fillArgb = 'FFF3E8FF';
                            fontColor = 'FF581C87';
                            bold = true;
                        }
                        else if (c === 22) {
                            fillArgb = 'FFECFDF5';
                            fontColor = 'FF047857';
                        }
                        else if (c === 23) {
                            fillArgb = 'FFD1FAE5';
                            fontColor = 'FF064E3B';
                            bold = true;
                        }
                        if (fillArgb) {
                            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
                        }
                        cell.font = { name: 'Calibri', size: 9, bold, color: { argb: fontColor } };
                        cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center' };
                        cell.border = {
                            top: thinBorder,
                            bottom: thinBorder,
                            left: (c === 1 || c === 3 || c === 10 || c === 17) ? mediumBorder : thinBorder,
                            right: (c === 2 || c === 9 || c === 16 || c === 23) ? mediumBorder : thinBorder,
                        };
                    }
                    currentRow++;
                }
                // C. Weighted Score Row
                const wsRow = ws.getRow(currentRow);
                wsRow.height = 24;
                const isTest1 = sortedQuestions.length === 15 || testSetKey === 'TEST_1';
                const maxWeightedScore = isSheetDecimal
                    ? (isTest1 ? '75.00' : `${(sortedQuestions.length * 5).toFixed(2)}`)
                    : (isTest1 ? 75 : (sortedQuestions.length > 0 ? sortedQuestions.length * 5 : 50));
                const sumLabel = isTest1 ? 'WEIGHTED SCORE   [SUM OF Q01–Q15]' : 'WEIGHTED SCORE   [SUM OF Q01–Q10]';
                ws.mergeCells(`A${currentRow}:B${currentRow}`);
                const wsTitleCell = ws.getCell(`A${currentRow}`);
                wsTitleCell.value = sumLabel;
                wsTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
                wsTitleCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF0F172A' }, size: 9.5 };
                wsTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
                // Llama blank span & score
                ws.mergeCells(`C${currentRow}:H${currentRow}`);
                const llamaBlank = ws.getCell(`C${currentRow}`);
                llamaBlank.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
                const llamaScoreCell = ws.getCell(`I${currentRow}`);
                llamaScoreCell.value = isSheetDecimal
                    ? `${Number(llamaRoundedSum).toFixed(2)}/${maxWeightedScore}`
                    : `${llamaRoundedSum}/${maxWeightedScore}`;
                llamaScoreCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBFDBFE' } };
                llamaScoreCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF1E3A8A' }, size: 10 };
                llamaScoreCell.alignment = { vertical: 'middle', horizontal: 'center' };
                // Phi blank span & score
                ws.mergeCells(`J${currentRow}:O${currentRow}`);
                const phiBlank = ws.getCell(`J${currentRow}`);
                phiBlank.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF5FF' } };
                const phiScoreCell = ws.getCell(`P${currentRow}`);
                phiScoreCell.value = isSheetDecimal
                    ? `${Number(phiRoundedSum).toFixed(2)}/${maxWeightedScore}`
                    : `${phiRoundedSum}/${maxWeightedScore}`;
                phiScoreCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9D5FF' } };
                phiScoreCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF581C87' }, size: 10 };
                phiScoreCell.alignment = { vertical: 'middle', horizontal: 'center' };
                // Gemma blank span & score
                ws.mergeCells(`Q${currentRow}:V${currentRow}`);
                const gemmaBlank = ws.getCell(`Q${currentRow}`);
                gemmaBlank.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
                const gemmaScoreCell = ws.getCell(`W${currentRow}`);
                gemmaScoreCell.value = isSheetDecimal
                    ? `${Number(gemmaRoundedSum).toFixed(2)}/${maxWeightedScore}`
                    : `${gemmaRoundedSum}/${maxWeightedScore}`;
                gemmaScoreCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7F3D0' } };
                gemmaScoreCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF064E3B' }, size: 10 };
                gemmaScoreCell.alignment = { vertical: 'middle', horizontal: 'center' };
                for (let c = 1; c <= 23; c++) {
                    const cell = wsRow.getCell(c);
                    cell.border = {
                        top: mediumBorder,
                        bottom: doubleBottom,
                        left: (c === 1 || c === 3 || c === 10 || c === 17) ? mediumBorder : thinBorder,
                        right: (c === 2 || c === 9 || c === 16 || c === 23) ? mediumBorder : thinBorder,
                    };
                }
                currentRow++;
            }
        }
        const buffer = await workbook.xlsx.writeBuffer();
        return Buffer.from(buffer);
    }
    /**
     * Generates Class Record CSV export with side-by-side three-model columns (Llama 3.2, Phi-4-mini, Gemma 2).
     * Sorted alphabetically by Student Name (A-Z), then question Q01-Q10.
     */
    static async exportClassRecordCSV(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : false;
        const requestedTest = (options?.testSet || 'TEST_1').toUpperCase();
        const requestedIteration = (options?.iteration || 'V1').toUpperCase();
        let evaluations = [];
        if (requestedTest === 'TEST_0' || options?.dataset === 'PRELIMINARY') {
            const prelimRes = await evaluation_service_1.EvaluationService.getAdminEvaluations({
                dataset: 'PRELIMINARY',
                calibrationRun: options?.calibrationRun || 'v2',
            });
            evaluations = prelimRes.evaluations.map((e) => ({
                ...e,
                student: { name: e.studentName, email: e.studentEmail },
                questionSnapshot: JSON.stringify(e.questionSnapshot),
                criterionScores: JSON.stringify(e.criterionScores),
                createdAt: new Date(e.createdAt),
            }));
        }
        else {
            // Build iteration-aware query for official student evaluations
            const officialWhere = {
                sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
                isDemo: false,
            };
            if (requestedTest !== 'ALL') {
                officialWhere.testSet = requestedTest;
            }
            if (requestedIteration === 'V1') {
                officialWhere.datasetType = 'OFFICIAL_STUDENT_RETEST';
                officialWhere.regrades = { none: {} }; // Exclude superseded
            }
            else if (requestedIteration === 'V2') {
                officialWhere.researchVersion = 'V2';
                officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
                officialWhere.regrades = { none: {} };
            }
            else if (requestedIteration === 'V3') {
                officialWhere.researchVersion = 'V3';
                officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
                officialWhere.regrades = { none: {} };
            }
            else {
                officialWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
            }
            if (options?.isDemo !== undefined) {
                officialWhere.isDemo = options.isDemo;
            }
            evaluations = await prisma_1.prisma.evaluation.findMany({
                where: officialWhere,
                include: { student: true, session: true },
                orderBy: { createdAt: 'asc' },
            });
        }
        if (evaluations.length === 0 && requestedTest !== 'TEST_0') {
            return `Test Set,Research Iteration,Status\n` +
                `"${requestedTest}","${requestedIteration}","No official ${requestedIteration} student evaluations found. Testing for ${requestedIteration} has not been executed."`;
        }
        const rowMap = new Map();
        const parseCriteria = (e) => {
            const criteria = safeParseJson(e.criterionScores, []);
            const form = criteria.find((c) => c.criterionName?.toLowerCase()?.includes('form'))?.score ?? 0;
            const answer = criteria.find((c) => c.criterionName?.toLowerCase()?.includes('answer'))?.score ?? 0;
            const rule = criteria.find((c) => c.criterionName?.toLowerCase()?.includes('rule'))?.score ?? 0;
            const app = criteria.find((c) => c.criterionName?.toLowerCase()?.includes('app'))?.score ?? 0;
            const conc = criteria.find((c) => c.criterionName?.toLowerCase()?.includes('conc'))?.score ?? 0;
            const isDecimal = (0, scoring_1.isDecimalScoringRubric)(e);
            if (isDecimal) {
                const finalScore = Number((form + answer + rule + app + conc).toFixed(2));
                const weightedPercentage = Number(((finalScore / 5.00) * 100).toFixed(2));
                return {
                    id: e.id,
                    form: Number(form.toFixed(2)),
                    answer: Number(answer.toFixed(2)),
                    rule: Number(rule.toFixed(2)),
                    app: Number(app.toFixed(2)),
                    conc: Number(conc.toFixed(2)),
                    total: `${weightedPercentage.toFixed(2)}%`,
                    rounded: finalScore.toFixed(2),
                    rubricVersion: e.rubricVersion || 'v1.1',
                    comparisonMode: e.comparisonMode || 'BASELINE',
                };
            }
            const rawPercentage = Math.round((form + answer + rule + app + conc) * 100) / 100;
            const rawOutOf5 = (0, scoring_1.percentageToCustomFivePoint)(rawPercentage);
            const total = Number(rawOutOf5.toFixed(2));
            const rounded = (0, scoring_1.roundToCustomFivePoint)(rawOutOf5);
            return {
                id: e.id,
                form,
                answer,
                rule,
                app,
                conc,
                total,
                rounded,
                rubricVersion: e.rubricVersion || 'v1.0',
                comparisonMode: e.comparisonMode || 'BASELINE',
            };
        };
        evaluations.forEach((e) => {
            const qSnap = safeParseJson(e.questionSnapshot, {});
            const key = `${e.studentId || e.sessionId}_${e.questionId}`;
            const isCalib = e.datasetType === 'PRELIMINARY_CALIBRATION' || e.answerSource === 'ATTORNEY_REFERENCE' || e.testNumber === 0 || e.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243';
            if (!rowMap.has(key)) {
                rowMap.set(key, {
                    testNumber: isCalib ? 0 : (e.testNumber ?? 1),
                    testSet: isCalib ? 'TEST_0' : (e.testSet ?? 'TEST_1'),
                    researchVersion: isCalib ? 'V0' : (requestedIteration || e.researchVersion || 'V1'),
                    datasetType: isCalib ? 'PRELIMINARY_CALIBRATION' : (e.datasetType ?? 'OFFICIAL_STUDENT_EVALUATION'),
                    answerSource: isCalib ? 'ATTORNEY_REFERENCE' : (e.answerSource ?? 'STUDENT_SUBMISSION'),
                    studentName: isCalib ? 'Attorney Ground Truth Calibration' : (e.student?.name || e.studentName || 'Student'),
                    studentEmail: isCalib ? 'attorney.calibration@lexify.local' : (e.student?.email || e.studentEmail || ''),
                    studentId: e.studentId,
                    sessionId: e.sessionId,
                    questionId: e.questionId,
                    questionCode: qSnap.code || e.questionId,
                    orderIndex: Number(qSnap.orderIndex || 0),
                    evalDate: e.createdAt instanceof Date ? e.createdAt.toISOString().slice(0, 10) : new Date(e.createdAt).toISOString().slice(0, 10),
                });
            }
            const row = rowMap.get(key);
            const scores = parseCriteria(e);
            const shouldAssignScore = (current, candidate) => {
                if (!current)
                    return true;
                const candidateIsRetest = candidate.datasetType === 'OFFICIAL_STUDENT_RETEST';
                const currentIsRetest = current.datasetType === 'OFFICIAL_STUDENT_RETEST';
                if (candidateIsRetest && !currentIsRetest)
                    return true;
                if (candidateIsRetest && currentIsRetest) {
                    return candidate.createdAt > current.createdAt;
                }
                return false;
            };
            if (e.modelSlot === 'MODEL_A' || (!e.modelSlot && !row.modelA)) {
                if (shouldAssignScore(row.modelA, scores))
                    row.modelA = scores;
            }
            else if (e.modelSlot === 'MODEL_B') {
                if (shouldAssignScore(row.modelB, scores))
                    row.modelB = scores;
            }
            else if (e.modelSlot === 'MODEL_C') {
                if (shouldAssignScore(row.modelC, scores))
                    row.modelC = scores;
            }
        });
        // Sort students by canonical research participant order (Student-01 through Student-07), then questions Q01-Q15
        const sortedRows = Array.from(rowMap.values()).sort((a, b) => {
            const isCalibA = a.studentId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243' || a.datasetType === 'PRELIMINARY_CALIBRATION';
            const isCalibB = b.studentId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243' || b.datasetType === 'PRELIMINARY_CALIBRATION';
            const codeA = (0, student_mapping_1.resolveStudentIdentifier)(a.studentId || a.sessionId, isCalibA);
            const codeB = (0, student_mapping_1.resolveStudentIdentifier)(b.studentId || b.sessionId, isCalibB);
            const codeCompare = codeA.localeCompare(codeB, undefined, { numeric: true });
            if (codeCompare !== 0)
                return codeCompare;
            return a.orderIndex - b.orderIndex || a.questionCode.localeCompare(b.questionCode);
        });
        const csvDataRows = sortedRows.map((r) => {
            const isCalib = r.studentId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243' || r.datasetType === 'PRELIMINARY_CALIBRATION';
            const studentIdentifier = (0, student_mapping_1.resolveStudentIdentifier)(r.studentId || r.sessionId, isCalib);
            return {
                'Test Number': r.testNumber,
                'Test Set': r.testSet,
                'Research Version': requestedIteration,
                'Dataset Type': r.datasetType,
                'Answer Source': r.answerSource,
                'Student Identifier': studentIdentifier,
                'Question Code': r.questionCode,
                'Question ID': r.questionId,
                'LLAMA 3.2 - Evaluation ID': r.modelA?.id ?? '',
                'LLAMA 3.2 - Rubric Version': r.modelA?.rubricVersion ?? 'v1.1',
                'LLAMA 3.2 - Form': r.modelA?.form ?? '',
                'LLAMA 3.2 - Answer': r.modelA?.answer ?? '',
                'LLAMA 3.2 - Rule': r.modelA?.rule ?? '',
                'LLAMA 3.2 - Application': r.modelA?.app ?? '',
                'LLAMA 3.2 - Conclusion': r.modelA?.conc ?? '',
                'LLAMA 3.2 - Decimal Score (/5.00)': r.modelA?.rounded ?? '',
                'PHI-4 MINI - Evaluation ID': r.modelB?.id ?? '',
                'PHI-4 MINI - Rubric Version': r.modelB?.rubricVersion ?? 'v1.1',
                'PHI-4 MINI - Form': r.modelB?.form ?? '',
                'PHI-4 MINI - Answer': r.modelB?.answer ?? '',
                'PHI-4 MINI - Rule': r.modelB?.rule ?? '',
                'PHI-4 MINI - Application': r.modelB?.app ?? '',
                'PHI-4 MINI - Conclusion': r.modelB?.conc ?? '',
                'PHI-4 MINI - Decimal Score (/5.00)': r.modelB?.rounded ?? '',
                'GEMMA 2 - Evaluation ID': r.modelC?.id ?? '',
                'GEMMA 2 - Rubric Version': r.modelC?.rubricVersion ?? 'v1.1',
                'GEMMA 2 - Form': r.modelC?.form ?? '',
                'GEMMA 2 - Answer': r.modelC?.answer ?? '',
                'GEMMA 2 - Rule': r.modelC?.rule ?? '',
                'GEMMA 2 - Application': r.modelC?.app ?? '',
                'GEMMA 2 - Conclusion': r.modelC?.conc ?? '',
                'GEMMA 2 - Decimal Score (/5.00)': r.modelC?.rounded ?? '',
                'Evaluation Date': r.evalDate,
            };
        });
        if (csvDataRows.length === 0) {
            return this.arrayToCSV([]);
        }
        // Compute summary averages/totals without merging preliminary calibration into student totals
        const makeSummaryRow = (rows, label, datasetType) => {
            const rowAvg = (fn) => {
                const vals = rows
                    .map((r) => {
                    const v = fn(r);
                    if (typeof v === 'number')
                        return v;
                    if (typeof v === 'string') {
                        const num = parseFloat(v.replace('%', ''));
                        return isNaN(num) ? undefined : num;
                    }
                    return undefined;
                })
                    .filter((v) => typeof v === 'number');
                if (vals.length === 0)
                    return '';
                return (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(2);
            };
            return {
                'Test Number': '',
                'Test Set': '',
                'Research Version': requestedIteration,
                'Dataset Type': datasetType,
                'Answer Source': '',
                'Student Identifier': label,
                'Question Code': `Total Items: ${rows.length}`,
                'Question ID': '',
                'LLAMA 3.2 - Evaluation ID': '',
                'LLAMA 3.2 - Rubric Version': '',
                'LLAMA 3.2 - Form': rowAvg((r) => r.modelA?.form),
                'LLAMA 3.2 - Answer': rowAvg((r) => r.modelA?.answer),
                'LLAMA 3.2 - Rule': rowAvg((r) => r.modelA?.rule),
                'LLAMA 3.2 - Application': rowAvg((r) => r.modelA?.app),
                'LLAMA 3.2 - Conclusion': rowAvg((r) => r.modelA?.conc),
                'LLAMA 3.2 - Decimal Score (/5.00)': rowAvg((r) => r.modelA?.rounded),
                'PHI-4 MINI - Evaluation ID': '',
                'PHI-4 MINI - Rubric Version': '',
                'PHI-4 MINI - Form': rowAvg((r) => r.modelB?.form),
                'PHI-4 MINI - Answer': rowAvg((r) => r.modelB?.answer),
                'PHI-4 MINI - Rule': rowAvg((r) => r.modelB?.rule),
                'PHI-4 MINI - Application': rowAvg((r) => r.modelB?.app),
                'PHI-4 MINI - Conclusion': rowAvg((r) => r.modelB?.conc),
                'PHI-4 MINI - Decimal Score (/5.00)': rowAvg((r) => r.modelB?.rounded),
                'GEMMA 2 - Evaluation ID': '',
                'GEMMA 2 - Rubric Version': '',
                'GEMMA 2 - Form': rowAvg((r) => r.modelC?.form),
                'GEMMA 2 - Answer': rowAvg((r) => r.modelC?.answer),
                'GEMMA 2 - Rule': rowAvg((r) => r.modelC?.rule),
                'GEMMA 2 - Application': rowAvg((r) => r.modelC?.app),
                'GEMMA 2 - Conclusion': rowAvg((r) => r.modelC?.conc),
                'GEMMA 2 - Decimal Score (/5.00)': rowAvg((r) => r.modelC?.rounded),
                'Evaluation Date': '',
            };
        };
        if (requestedTest === 'ALL') {
            const prelimRows = sortedRows.filter((r) => r.datasetType === 'PRELIMINARY_CALIBRATION');
            const officialRows = sortedRows.filter((r) => r.datasetType === 'OFFICIAL_STUDENT_EVALUATION');
            const summaryRows = [];
            if (prelimRows.length > 0) {
                summaryRows.push(makeSummaryRow(prelimRows, 'Preliminary Calibration Average (V0)', 'PRELIMINARY_CALIBRATION'));
            }
            if (officialRows.length > 0) {
                summaryRows.push(makeSummaryRow(officialRows, 'Official Student Performance Average', 'OFFICIAL_STUDENT_EVALUATION'));
            }
            return this.arrayToCSV([...csvDataRows, ...summaryRows]);
        }
        const singleDatasetType = requestedTest === 'TEST_0' ? 'PRELIMINARY_CALIBRATION' : 'OFFICIAL_STUDENT_EVALUATION';
        const singleLabel = requestedTest === 'TEST_0' ? 'Attorney Calibration Weighted Average' : 'Student Performance Weighted Average';
        const summaryRow = makeSummaryRow(sortedRows, singleLabel, singleDatasetType);
        return this.arrayToCSV([...csvDataRows, summaryRow]);
    }
    /**
     * Generates Student Questions, Model Answer, and Student Response export (Double-blind).
     * Exact structure requested:
     *
     * EXPORT FOR STUDENT QUESTIONS, MODEL ANSWER AND ANSWER
     *
     * QUESTION SET: ___
     * NAME: KRI...... (anonymized: first 3 letters uppercase + dots)
     *
     * QUESTION 1
     *   (question scenario)
     *
     * Model Answer
     *   (model answer)
     *
     * Response
     *   (student answer)
     *
     * QUESTION 2 ... repeat up to QUESTION 10 per student
     */
    static async exportStudentQnAResponses(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : false;
        const requestedTest = (options?.testSet || 'TEST_1').toUpperCase();
        const testSetsToExport = requestedTest === 'ALL'
            ? ['TEST_1', 'TEST_2', 'TEST_3']
            : [requestedTest];
        const [sessions, allQuestions] = await Promise.all([
            prisma_1.prisma.assessmentSession.findMany({
                where: {
                    ...(options?.isDemo !== undefined ? { isDemo } : {}),
                    status: 'SUBMITTED',
                },
                include: {
                    student: true,
                    drafts: true,
                    evaluations: true,
                },
                orderBy: { submittedAt: 'asc' },
            }),
            prisma_1.prisma.question.findMany({
                orderBy: { orderIndex: 'asc' },
            }),
        ]);
        const anonymizeName = (fullName) => {
            const clean = (fullName || 'STUDENT').replace(/[^a-zA-Z]/g, '').toUpperCase();
            const prefix = clean.slice(0, 3).padEnd(3, 'X');
            return `${prefix}......`;
        };
        const fileLines = [];
        for (const testSetKey of testSetsToExport) {
            if (testSetKey === 'TEST_0') {
                const calibSession = await prisma_1.prisma.assessmentSession.findUnique({
                    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
                    include: { student: true, drafts: true, evaluations: true },
                });
                const calibQuestions = allQuestions.filter((q) => q.code.startsWith('TEST1-Q'));
                calibQuestions.sort((a, b) => {
                    if (a.orderIndex !== b.orderIndex)
                        return a.orderIndex - b.orderIndex;
                    return a.code.localeCompare(b.code, undefined, { numeric: true });
                });
                fileLines.push('================================================================================');
                fileLines.push('ATTORNEY GROUND TRUTH CALIBRATION PACKET');
                fileLines.push('================================================================================');
                fileLines.push('TEST SET: Test 0');
                fileLines.push('RESEARCH PHASE: V0 (Preliminary Evaluator)');
                fileLines.push('DATASET CLASSIFICATION: PRELIMINARY_CALIBRATION');
                fileLines.push('ANSWER SOURCE: ATTORNEY_REFERENCE');
                fileLines.push('CALIBRATION SOURCE: Attorney-Approved Reference Answers');
                fileLines.push('EVALUATOR MODELS: Meta Llama 3.2 3B, Microsoft Phi-4-mini 3.8B, Google Gemma 2 2B');
                fileLines.push('NOTICE: Preliminary system testing using attorney-approved reference answers.');
                fileLines.push('        No real student answers have been evaluated.');
                fileLines.push('================================================================================');
                fileLines.push('');
                calibQuestions.forEach((q, idx) => {
                    const qNum = idx + 1;
                    const draft = calibSession?.drafts.find((d) => d.questionId === q.id);
                    const evals = calibSession?.evaluations.filter((e) => e.questionId === q.id) || [];
                    const refAnswer = (draft?.answerText || evals[0]?.studentAnswer || '').trim();
                    const evalA = evals.find((e) => e.modelSlot === 'MODEL_A');
                    const evalB = evals.find((e) => e.modelSlot === 'MODEL_B');
                    const evalC = evals.find((e) => e.modelSlot === 'MODEL_C');
                    const scoreA = evalA ? (evalA.numericalScore / 20).toFixed(2) : '-';
                    const scoreB = evalB ? (evalB.numericalScore / 20).toFixed(2) : '-';
                    const scoreC = evalC ? (evalC.numericalScore / 20).toFixed(2) : '-';
                    fileLines.push(`QUESTION ${qNum}: ${q.code} — ${q.title}`);
                    fileLines.push(q.scenario || q.title || '');
                    fileLines.push('');
                    fileLines.push('Attorney Model Answer:');
                    fileLines.push(q.modelAnswer || '');
                    fileLines.push('');
                    fileLines.push('Attorney-Approved Reference Response (Preliminary Calibration):');
                    fileLines.push(refAnswer || '(No answer provided)');
                    fileLines.push('');
                    fileLines.push('AI Evaluation Results (V0 Preliminary Evaluator):');
                    fileLines.push(`• Meta Llama 3.2 3B (Model A): ${scoreA} / 5.00 (Weighted: ${evalA?.numericalScore ?? '-'}%)`);
                    fileLines.push(`• Microsoft Phi-4-mini 3.8B (Model B): ${scoreB} / 5.00 (Weighted: ${evalB?.numericalScore ?? '-'}%)`);
                    fileLines.push(`• Google Gemma 2 2B (Model C): ${scoreC} / 5.00 (Weighted: ${evalC?.numericalScore ?? '-'}%)`);
                    fileLines.push('');
                    if (idx < calibQuestions.length - 1) {
                        fileLines.push('--------------------------------------------------------------------------------');
                        fileLines.push('');
                    }
                });
                if (testSetsToExport.length > 1) {
                    fileLines.push('################################################################################');
                    fileLines.push('');
                }
                continue;
            }
            const testNum = testSetKey.replace('TEST_', '');
            const testLabel = `Test ${testNum}`;
            const prefix = `TEST${testNum}`;
            // Get questions for this test set
            const testQuestions = allQuestions.filter((q) => q.testSet === testSetKey || q.code.startsWith(prefix));
            testQuestions.sort((a, b) => {
                if (a.orderIndex !== b.orderIndex)
                    return a.orderIndex - b.orderIndex;
                return a.code.localeCompare(b.code, undefined, { numeric: true });
            });
            // Find submitted official student sessions that correspond to this test set
            const matchingSessions = sessions.filter((s) => {
                if (s.id === '04dfe4e4-0dc9-42f1-b97b-b412378ae243')
                    return false;
                if (s.datasetType !== 'OFFICIAL_STUDENT_EVALUATION')
                    return false;
                const snap = safeParseJson(s.questionsSnapshot, []);
                const hasSnapMatch = snap.some((sq) => sq.testSet === testSetKey || sq.code?.startsWith(prefix));
                const hasDraftMatch = s.drafts.some((d) => testQuestions.some((tq) => tq.id === d.questionId));
                return hasSnapMatch || hasDraftMatch;
            });
            // Group by studentId so each student appears once per test set
            const studentMap = new Map();
            matchingSessions.forEach((s) => {
                if (!studentMap.has(s.studentId)) {
                    studentMap.set(s.studentId, s);
                }
            });
            // Sort students alphabetically by student name
            const sortedStudents = Array.from(studentMap.values()).sort((a, b) => (a.student?.name || '').localeCompare(b.student?.name || '', undefined, { sensitivity: 'base' }));
            if (sortedStudents.length === 0) {
                fileLines.push('================================================================================');
                fileLines.push(`OFFICIAL STUDENT QUESTIONS, MODEL ANSWER & RESPONSES — TEST ${testNum}`);
                fileLines.push('================================================================================');
                fileLines.push(`QUESTION SET: Test ${testNum}`);
                fileLines.push('STATUS: Reserved for future official student evaluations.');
                fileLines.push('NOTE: No official student evaluations exist yet.');
                fileLines.push(`      Test ${testNum} is reserved for future official student testing.`);
                fileLines.push('      No real student answers have been collected or evaluated.');
                fileLines.push('================================================================================');
                fileLines.push('');
                if (testSetsToExport.length > 1) {
                    fileLines.push('################################################################################');
                    fileLines.push('');
                }
                continue;
            }
            for (let sIdx = 0; sIdx < sortedStudents.length; sIdx++) {
                const session = sortedStudents[sIdx];
                const anonName = anonymizeName(session.student?.name || 'STUDENT');
                fileLines.push(`QUESTION SET: ${testLabel}`);
                fileLines.push(`NAME: ${anonName}`);
                fileLines.push('');
                testQuestions.forEach((q, idx) => {
                    const qNum = idx + 1;
                    const draft = session.drafts.find((d) => d.questionId === q.id);
                    const evaluation = session.evaluations.find((e) => e.questionId === q.id);
                    const studentAnswer = (draft?.answerText || evaluation?.studentAnswer || '').trim();
                    fileLines.push(`QUESTION ${qNum}`);
                    fileLines.push(q.scenario || q.title || '');
                    fileLines.push('');
                    fileLines.push('Model Answer');
                    fileLines.push(q.modelAnswer || '');
                    fileLines.push('');
                    fileLines.push('Response');
                    fileLines.push(studentAnswer || '(No answer provided)');
                    fileLines.push('');
                    // Clear separation line between questions
                    if (idx < testQuestions.length - 1) {
                        fileLines.push('--------------------------------------------------------------------------------');
                        fileLines.push('');
                    }
                });
                if (sIdx < sortedStudents.length - 1) {
                    fileLines.push('================================================================================');
                    fileLines.push('');
                }
            }
            if (testSetsToExport.length > 1) {
                fileLines.push('################################################################################');
                fileLines.push('');
            }
        }
        return fileLines.join('\n');
    }
    /**
     * Generates Student Questions, Model Answer, and Student Response export as a styled PDF document (Double-blind).
     * Exact structure matching double-blind faculty review standards:
     *
     * EXPORT FOR STUDENT QUESTIONS, MODEL ANSWER AND ANSWER
     *
     * QUESTION SET: ___
     * NAME: KRI...... (anonymized: first 3 letters uppercase + dots)
     *
     * QUESTION 1
     *   (question scenario)
     *
     * Model Answer
     *   (model answer)
     *
     * Response
     *   (student answer)
     *
     * [Clear separation line]
     *
     * QUESTION 2 ... repeat up to QUESTION 10 per student
     */
    static async exportStudentQnAPDF(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : false;
        const requestedTest = (options?.testSet || 'TEST_1').toUpperCase();
        const testSetsToExport = requestedTest === 'ALL'
            ? ['TEST_1', 'TEST_2', 'TEST_3']
            : [requestedTest];
        const [sessions, allQuestions, calibSession] = await Promise.all([
            prisma_1.prisma.assessmentSession.findMany({
                where: {
                    ...(options?.isDemo !== undefined ? { isDemo } : {}),
                    status: 'SUBMITTED',
                },
                include: {
                    student: true,
                    drafts: true,
                    evaluations: true,
                },
                orderBy: { submittedAt: 'asc' },
            }),
            prisma_1.prisma.question.findMany({
                orderBy: { orderIndex: 'asc' },
            }),
            prisma_1.prisma.assessmentSession.findUnique({
                where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
                include: { student: true, drafts: true, evaluations: true },
            }),
        ]);
        const anonymizeName = (fullName) => {
            const clean = (fullName || 'STUDENT').replace(/[^a-zA-Z]/g, '').toUpperCase();
            const prefix = clean.slice(0, 3).padEnd(3, 'X');
            return `${prefix}......`;
        };
        return new Promise((resolve, reject) => {
            const doc = new pdfkit_1.default({
                size: 'LETTER',
                margins: { top: 45, bottom: 50, left: 45, right: 45 },
                bufferPages: true,
            });
            const chunks = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', (err) => reject(err));
            let isFirstPage = true;
            for (const testSetKey of testSetsToExport) {
                if (testSetKey === 'TEST_0') {
                    const calibQuestions = allQuestions.filter((q) => q.code.startsWith('TEST1-Q'));
                    calibQuestions.sort((a, b) => {
                        if (a.orderIndex !== b.orderIndex)
                            return a.orderIndex - b.orderIndex;
                        return a.code.localeCompare(b.code, undefined, { numeric: true });
                    });
                    if (!isFirstPage) {
                        doc.addPage();
                    }
                    isFirstPage = false;
                    // Header title
                    doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold')
                        .text('ATTORNEY GROUND TRUTH CALIBRATION PACKET', { align: 'center' });
                    doc.moveDown(0.6);
                    // Sub-banner box
                    const bannerY = doc.y;
                    doc.roundedRect(45, bannerY, 522, 60, 4)
                        .fillAndStroke('#f8fafc', '#cbd5e1');
                    doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                        .text('TEST SET: Test 0 (Attorney Ground Truth Calibration)', 55, bannerY + 6);
                    doc.fillColor('#1e293b').fontSize(9.5).font('Helvetica-Bold')
                        .text('RESEARCH PHASE: Evaluator V0 Preliminary Testing', 55, bannerY + 19);
                    doc.fillColor('#475569').fontSize(8.5).font('Helvetica')
                        .text('SOURCE: Attorney-Approved Reference Answers · Classification: PRELIMINARY_CALIBRATION', 55, bannerY + 32);
                    doc.fillColor('#b45309').fontSize(8).font('Helvetica-Oblique')
                        .text('NOTICE: Preliminary system testing using reference answers. No real student answers have been evaluated.', 55, bannerY + 45);
                    doc.y = bannerY + 68;
                    // Render each of the 15 questions
                    calibQuestions.forEach((q, idx) => {
                        const qNum = idx + 1;
                        const draft = calibSession?.drafts.find((d) => d.questionId === q.id);
                        const evals = calibSession?.evaluations.filter((e) => e.questionId === q.id) || [];
                        const refAnswer = (draft?.answerText || evals[0]?.studentAnswer || '').trim();
                        const evalA = evals.find((e) => e.modelSlot === 'MODEL_A');
                        const evalB = evals.find((e) => e.modelSlot === 'MODEL_B');
                        const evalC = evals.find((e) => e.modelSlot === 'MODEL_C');
                        const scoreA = evalA ? (evalA.numericalScore / 20).toFixed(2) : '-';
                        const scoreB = evalB ? (evalB.numericalScore / 20).toFixed(2) : '-';
                        const scoreC = evalC ? (evalC.numericalScore / 20).toFixed(2) : '-';
                        if (doc.y > 580) {
                            doc.addPage();
                        }
                        // Question header
                        doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold')
                            .text(`QUESTION ${qNum}: ${q.code} — ${q.title}`);
                        doc.moveDown(0.25);
                        // Question scenario
                        doc.fillColor('#334155').fontSize(9.5).font('Helvetica')
                            .text(q.scenario || q.title || '(No scenario provided)', { lineGap: 2.5 });
                        doc.moveDown(0.5);
                        // Model Answer header
                        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                            .text('Attorney Model Reference Answer');
                        doc.moveDown(0.2);
                        // Model Answer text
                        doc.fillColor('#334155').fontSize(9.5).font('Helvetica')
                            .text(q.modelAnswer || '(No model answer provided)', { lineGap: 2 });
                        doc.moveDown(0.5);
                        // Response header
                        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                            .text('Attorney-Approved Reference Response (Preliminary Calibration)');
                        doc.moveDown(0.2);
                        // Reference text
                        doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica')
                            .text(refAnswer || '(No answer provided)', { lineGap: 2 });
                        doc.moveDown(0.5);
                        // AI Evaluation Results Header
                        doc.fillColor('#1e40af').fontSize(9.5).font('Helvetica-Bold')
                            .text('AI Evaluation Results (V0 Preliminary Evaluator):');
                        doc.moveDown(0.2);
                        doc.fillColor('#334155').fontSize(9).font('Helvetica')
                            .text(`• Meta Llama 3.2 3B (Model A): ${scoreA} / 5.00  (Weighted: ${evalA?.numericalScore ?? '-'}%)`);
                        doc.text(`• Microsoft Phi-4-mini 3.8B (Model B): ${scoreB} / 5.00  (Weighted: ${evalB?.numericalScore ?? '-'}%)`);
                        doc.text(`• Google Gemma 2 2B (Model C): ${scoreC} / 5.00  (Weighted: ${evalC?.numericalScore ?? '-'}%)`);
                        doc.moveDown(0.6);
                        // Separation line
                        if (idx < calibQuestions.length - 1) {
                            const sepY = doc.y;
                            doc.strokeColor('#cbd5e1').lineWidth(1)
                                .moveTo(45, sepY)
                                .lineTo(567, sepY)
                                .stroke();
                            doc.moveDown(0.7);
                        }
                    });
                    continue;
                }
                const testNum = testSetKey.replace('TEST_', '');
                const testLabel = `Test ${testNum}`;
                const prefix = `TEST${testNum}`;
                const testQuestions = allQuestions.filter((q) => q.testSet === testSetKey || q.code.startsWith(prefix));
                testQuestions.sort((a, b) => {
                    if (a.orderIndex !== b.orderIndex)
                        return a.orderIndex - b.orderIndex;
                    return a.code.localeCompare(b.code, undefined, { numeric: true });
                });
                const matchingSessions = sessions.filter((s) => {
                    if (s.id === '04dfe4e4-0dc9-42f1-b97b-b412378ae243')
                        return false;
                    if (s.datasetType !== 'OFFICIAL_STUDENT_EVALUATION')
                        return false;
                    const snap = safeParseJson(s.questionsSnapshot, []);
                    const hasSnapMatch = snap.some((sq) => sq.testSet === testSetKey || sq.code?.startsWith(prefix));
                    const hasDraftMatch = s.drafts.some((d) => testQuestions.some((tq) => tq.id === d.questionId));
                    return hasSnapMatch || hasDraftMatch;
                });
                const studentMap = new Map();
                matchingSessions.forEach((s) => {
                    if (!studentMap.has(s.studentId)) {
                        studentMap.set(s.studentId, s);
                    }
                });
                const sortedStudents = Array.from(studentMap.values()).sort((a, b) => (a.student?.name || '').localeCompare(b.student?.name || '', undefined, { sensitivity: 'base' }));
                if (sortedStudents.length === 0) {
                    if (!isFirstPage) {
                        doc.addPage();
                    }
                    isFirstPage = false;
                    doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold')
                        .text(`OFFICIAL STUDENT QUESTIONS, MODEL ANSWER & RESPONSES — TEST ${testNum}`, { align: 'center' });
                    doc.moveDown(0.6);
                    const bannerY = doc.y;
                    doc.roundedRect(45, bannerY, 522, 50, 4)
                        .fillAndStroke('#f8fafc', '#cbd5e1');
                    doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                        .text(`QUESTION SET: Test ${testNum}`, 55, bannerY + 8);
                    doc.fillColor('#64748b').fontSize(9).font('Helvetica-Bold')
                        .text('STATUS: Reserved for future official student evaluations.', 55, bannerY + 22);
                    doc.fillColor('#94a3b8').fontSize(8.5).font('Helvetica-Oblique')
                        .text('No official student evaluations exist yet. Real student answers have not been evaluated.', 55, bannerY + 34);
                    doc.y = bannerY + 65;
                    continue;
                }
                for (let sIdx = 0; sIdx < sortedStudents.length; sIdx++) {
                    const session = sortedStudents[sIdx];
                    const anonName = anonymizeName(session.student?.name || 'STUDENT');
                    if (!isFirstPage) {
                        // Only add a new page if the current page has already had content written to it
                        if (doc.y > doc.page.margins.top) {
                            doc.addPage();
                        }
                    }
                    isFirstPage = false;
                    // Header title
                    doc.fillColor('#0f172a').fontSize(13).font('Helvetica-Bold')
                        .text('EXPORT FOR STUDENT QUESTIONS, MODEL ANSWER AND ANSWER', { align: 'center' });
                    doc.moveDown(0.6);
                    // Student Banner Box
                    const bannerY = doc.y;
                    doc.roundedRect(45, bannerY, 522, 38, 4)
                        .fillAndStroke('#f8fafc', '#cbd5e1');
                    doc.fillColor('#0f172a').fontSize(10.5).font('Helvetica-Bold')
                        .text(`QUESTION SET: ${testLabel}`, 55, bannerY + 6);
                    doc.fillColor('#1e293b').fontSize(10.5).font('Helvetica-Bold')
                        .text(`NAME: ${anonName}`, 55, bannerY + 20);
                    doc.y = bannerY + 48;
                    // Render each question (Q1 - Q10)
                    testQuestions.forEach((q, idx) => {
                        const qNum = idx + 1;
                        const draft = session.drafts.find((d) => d.questionId === q.id);
                        const evaluation = session.evaluations.find((e) => e.questionId === q.id);
                        const studentAnswer = (draft?.answerText || evaluation?.studentAnswer || '').trim();
                        // Check if remaining page height is low
                        if (doc.y > 640) {
                            doc.addPage();
                        }
                        // Question header
                        doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold')
                            .text(`QUESTION ${qNum}`);
                        doc.moveDown(0.25);
                        // Question scenario
                        doc.fillColor('#334155').fontSize(9.5).font('Helvetica')
                            .text(q.scenario || q.title || '(No scenario provided)', { lineGap: 2.5 });
                        doc.moveDown(0.5);
                        // Model Answer header
                        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                            .text('Model Answer');
                        doc.moveDown(0.2);
                        // Model Answer text
                        doc.fillColor('#334155').fontSize(9.5).font('Helvetica')
                            .text(q.modelAnswer || '(No model answer provided)', { lineGap: 2 });
                        doc.moveDown(0.5);
                        // Response header
                        doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
                            .text('Response');
                        doc.moveDown(0.2);
                        // Student Answer text
                        doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica')
                            .text(studentAnswer || '(No answer provided)', { lineGap: 2 });
                        doc.moveDown(0.6);
                        // Clear separation line between questions
                        if (idx < testQuestions.length - 1) {
                            const sepY = doc.y;
                            doc.strokeColor('#cbd5e1').lineWidth(1)
                                .moveTo(45, sepY)
                                .lineTo(567, sepY)
                                .stroke();
                            doc.moveDown(0.7);
                        }
                    });
                }
            }
            // Add page numbers on all buffered pages
            const range = doc.bufferedPageRange();
            for (let i = range.start; i < range.start + range.count; i++) {
                doc.switchToPage(i);
                // Temporarily reset bottom margin to 0 to prevent automatic page creation in footer
                doc.page.margins.bottom = 0;
                doc.fontSize(8).fillColor('#94a3b8').font('Helvetica').text(`Lexify • Double-Blind Legal Assessment Research • Page ${i + 1} of ${range.count}`, 45, 755, { align: 'center', width: 522, lineBreak: false });
            }
            doc.end();
        });
    }
    /**
     * Generates Student Submitted Answers PDF Export for TEST 1 or TEST 2.
     * Admin-only research export for peer review and thesis group evaluation.
     *
     * Strict requirements:
     * - Test title (TEST 1 or TEST 2).
     * - Anonymized participant identifier (Participant: Student-01 .. Student-07).
     * - All 15 questions in original order using frozen question snapshots.
     * - Each student's exact submitted answer (verbatim, uncorrected).
     * - Submission date.
     * - Original submissions only (isDemo: false).
     * - Strictly excludes AI grades, criterion scores, AI feedback, reference answers, and model identities.
     */
    static async exportStudentAnswersPDF(options) {
        const testSet = (options.testSet || 'TEST_1').toUpperCase();
        const testLabel = testSet === 'TEST_1'
            ? 'Commercial Law I – Philippine Partnership Law'
            : 'Commercial Law I – Philippine Partnership Law (Obligations & Relations)';
        // Determine target canonical students
        let targetStudents = student_mapping_1.CANONICAL_STUDENT_REGISTRY;
        if (options.studentId) {
            targetStudents = student_mapping_1.CANONICAL_STUDENT_REGISTRY.filter((st) => st.studentId === options.studentId);
        }
        else if (options.sessionId) {
            targetStudents = student_mapping_1.CANONICAL_STUDENT_REGISTRY.filter((st) => st.sessionId === options.sessionId);
        }
        if (targetStudents.length === 0) {
            throw new Error('No official student submissions available to export.');
        }
        // Retrieve sessions strictly for target canonical students
        const sessionIds = targetStudents.map((st) => st.sessionId);
        const sessions = await prisma_1.prisma.assessmentSession.findMany({
            where: {
                id: { in: sessionIds },
                isDemo: false,
                status: 'SUBMITTED',
            },
            include: {
                student: true,
                drafts: true,
                evaluations: { select: { questionId: true, studentAnswer: true } },
            },
        });
        // Map each target canonical student to their session in exact registry order
        const sortedItems = targetStudents
            .map((st) => {
            const session = sessions.find((s) => s.id === st.sessionId || s.studentId === st.studentId);
            return session ? { canonical: st, session } : null;
        })
            .filter((item) => item !== null);
        if (sortedItems.length === 0) {
            throw new Error('No official student submissions available to export.');
        }
        return new Promise((resolve, reject) => {
            const doc = new pdfkit_1.default({
                size: 'LETTER',
                margins: { top: 45, bottom: 50, left: 45, right: 45 },
                bufferPages: true,
            });
            const chunks = [];
            doc.on('data', (c) => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', (err) => reject(err));
            let isFirstPage = true;
            sortedItems.forEach(({ canonical, session }) => {
                const participantCode = canonical.code; // e.g. "Student-01"
                const snap = safeParseJson(session.questionsSnapshot, []);
                snap.sort((a, b) => {
                    const numA = parseInt((a.code || '').replace(/\D+/g, ''), 10) || 0;
                    const numB = parseInt((b.code || '').replace(/\D+/g, ''), 10) || 0;
                    return numA - numB;
                });
                const totalQuestions = snap.length || 15;
                if (!isFirstPage) {
                    doc.addPage();
                }
                isFirstPage = false;
                // Document Title
                doc
                    .fontSize(15)
                    .font('Helvetica-Bold')
                    .fillColor('#0f172a')
                    .text('Student Written Answers', { align: 'center' });
                doc.moveDown(0.3);
                // Subtitle
                doc
                    .fontSize(10.5)
                    .font('Helvetica-Bold')
                    .fillColor('#334155')
                    .text(testLabel, { align: 'center' });
                doc.moveDown(0.7);
                // Participant Metadata Card
                const cardY = doc.y;
                doc.roundedRect(45, cardY, 522, 42, 4).fillAndStroke('#f8fafc', '#cbd5e1');
                doc
                    .fontSize(9.5)
                    .font('Helvetica-Bold')
                    .fillColor('#0f172a')
                    .text('Participant:', 55, cardY + 8)
                    .font('Helvetica-Bold')
                    .fillColor('#1e40af')
                    .text(participantCode, 150, cardY + 8);
                const formattedDate = session.submittedAt
                    ? new Date(session.submittedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                    }) +
                        ' at ' +
                        new Date(session.submittedAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZoneName: 'short',
                        })
                    : 'Date Not Recorded';
                doc
                    .fontSize(9)
                    .font('Helvetica-Bold')
                    .fillColor('#475569')
                    .text('Submission Date:', 55, cardY + 23)
                    .font('Helvetica')
                    .fillColor('#334155')
                    .text(formattedDate, 150, cardY + 23);
                doc.y = cardY + 54;
                // Render all Questions and Student Answers
                snap.forEach((q, qIdx) => {
                    const qNum = qIdx + 1;
                    const draft = session.drafts.find((d) => d.questionId === q.id);
                    const evalMatch = session.evaluations.find((e) => e.questionId === q.id);
                    const studentAnswer = (draft?.answerText || evalMatch?.studentAnswer || '').trim();
                    // Check if page room is too tight for a new question header
                    if (doc.y > 630) {
                        doc.addPage();
                    }
                    // Question Heading Box
                    const qHeadY = doc.y;
                    doc.roundedRect(45, qHeadY, 522, 22, 3).fill('#f1f5f9');
                    doc
                        .fontSize(10)
                        .font('Helvetica-Bold')
                        .fillColor('#0f172a')
                        .text(`Question ${qNum} of ${totalQuestions}: ${q.code} — ${q.title || 'Legal Problem'}`, 53, qHeadY + 5, {
                        width: 506,
                        lineBreak: false,
                    });
                    doc.y = qHeadY + 28;
                    // Question prompt
                    doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#475569').text('Question');
                    doc.moveDown(0.25);
                    doc
                        .fontSize(9)
                        .font('Helvetica')
                        .fillColor('#1e293b')
                        .text(q.scenario || q.prompt || '(No scenario provided in snapshot)', {
                        lineGap: 2.5,
                        align: 'justify',
                    });
                    doc.moveDown(0.5);
                    // Student's Exact Submitted Answer
                    doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#1e40af').text('Student Answer');
                    doc.moveDown(0.25);
                    const answerText = studentAnswer || '[No response text submitted by student]';
                    doc
                        .fontSize(9)
                        .font('Helvetica')
                        .fillColor('#0f172a')
                        .text(answerText, {
                        lineGap: 2.5,
                        align: 'justify',
                    });
                    doc.moveDown(0.7);
                    // Horizontal Separator Line (except after last question of the student)
                    if (qIdx < snap.length - 1) {
                        const sepY = doc.y;
                        doc
                            .strokeColor('#e2e8f0')
                            .lineWidth(1)
                            .moveTo(45, sepY)
                            .lineTo(567, sepY)
                            .stroke();
                        doc.moveDown(0.7);
                    }
                });
            });
            // Add simple running page numbers footer across all pages
            const range = doc.bufferedPageRange();
            for (let i = range.start; i < range.start + range.count; i++) {
                doc.switchToPage(i);
                doc.page.margins.bottom = 0;
                // Subtle bottom footer line
                doc
                    .strokeColor('#e2e8f0')
                    .lineWidth(0.5)
                    .moveTo(45, 750)
                    .lineTo(567, 750)
                    .stroke();
                doc
                    .fontSize(8)
                    .font('Helvetica')
                    .fillColor('#64748b')
                    .text(`Page ${i + 1} of ${range.count}`, 45, 756, {
                    align: 'center',
                    width: 522,
                });
            }
            doc.end();
        });
    }
    /**
     * Generates Manual Expert Scoring Sheet (CSV).
     * Double-blind: strictly NO LLM model names or scores exposed.
     * Header: Evaluator, Question Set, Date.
     * Columns: Student Name, Question Code, Form (15%), Answer (15%), Rule (30%), Application (30%), Conclusion (10%), Total (100%).
     */
    static async exportExpertGradingCSV(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : true;
        const sessions = await prisma_1.prisma.assessmentSession.findMany({
            where: {
                ...(options?.isDemo !== undefined ? { isDemo } : {}),
                status: 'SUBMITTED',
            },
            include: {
                student: true,
                drafts: true,
            },
            orderBy: { submittedAt: 'desc' },
        });
        // Collect questions per student, sorted A-Z by student name, then Q01-Q10
        const studentEntries = [];
        for (const session of sessions) {
            const fullQuestions = safeParseJson(session.questionsSnapshot, []);
            const sortedQuestions = fullQuestions.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
            studentEntries.push({
                studentName: session.student?.name || 'Student',
                studentEmail: session.student?.email || '',
                questions: sortedQuestions.map((q) => ({
                    code: q.code || '',
                    title: q.title || '',
                    orderIndex: q.orderIndex || 0,
                })),
            });
        }
        // Sort students alphabetically A-Z
        studentEntries.sort((a, b) => a.studentName.localeCompare(b.studentName, undefined, { sensitivity: 'base' }));
        const headerLines = [
            'Expert Evaluator: ______________________________',
            'Question Set: _________________________________',
            `Date: ______________________`,
            '',
        ];
        const tableRows = [];
        studentEntries.forEach((entry) => {
            entry.questions.forEach((q) => {
                tableRows.push({
                    'Student Name': entry.studentName,
                    'Question Code': q.code,
                    'EXPERT SCORE - Form': '',
                    'EXPERT SCORE - Answer': '',
                    'EXPERT SCORE - Rule': '',
                    'EXPERT SCORE - Application': '',
                    'EXPERT SCORE - Conclusion': '',
                    'EXPERT SCORE - Total': '',
                });
            });
        });
        // Add summary row at bottom
        tableRows.push({
            'Student Name': 'Weighted Score',
            'Question Code': '',
            'EXPERT SCORE - Form': '',
            'EXPERT SCORE - Answer': '',
            'EXPERT SCORE - Rule': '',
            'EXPERT SCORE - Application': '',
            'EXPERT SCORE - Conclusion': '',
            'EXPERT SCORE - Total': '',
        });
        const csvTable = this.arrayToCSV(tableRows);
        return `${headerLines.join('\n')}\n${csvTable}`;
    }
    /**
     * Generates Double-Blind Expert Grading Package (JSON) with structured objects.
     */
    static async exportExpertGradingJSON(options) {
        const isDemo = options?.isDemo !== undefined ? options.isDemo : true;
        const sessions = await prisma_1.prisma.assessmentSession.findMany({
            where: {
                ...(options?.isDemo !== undefined ? { isDemo } : {}),
                status: 'SUBMITTED',
            },
            include: {
                drafts: true,
            },
            orderBy: { submittedAt: 'desc' },
        });
        let studentCounter = 1;
        const studentCodeMap = new Map();
        const items = [];
        for (const session of sessions) {
            if (!studentCodeMap.has(session.studentId)) {
                studentCodeMap.set(session.studentId, `STUDENT-${String(studentCounter++).padStart(3, '0')}`);
            }
            const anonymizedCode = studentCodeMap.get(session.studentId);
            const fullQuestions = safeParseJson(session.questionsSnapshot, []);
            for (const draft of session.drafts) {
                const qSnap = fullQuestions.find((q) => q.id === draft.questionId) || {};
                items.push({
                    submissionId: `${session.id}_${draft.questionId}`,
                    sessionId: session.id,
                    blindStudentCode: anonymizedCode,
                    questionCode: qSnap.code || draft.questionId,
                    questionTitle: qSnap.title || '',
                    scenario: qSnap.scenario || '',
                    modelAnswer: qSnap.modelAnswer || '',
                    statutoryElements: safeParseJson(qSnap.statutoryElements, []),
                    relevantProvisions: safeParseJson(qSnap.relevantProvisions, []),
                    studentAnswer: draft.answerText || '',
                });
            }
        }
        return {
            metadata: {
                title: 'Lexify Independent Expert Blind Grading Package',
                instruction: 'Evaluate each student essay independently according to the 5 criteria: Form (15), Answer (15), Rule (30), Application (30), Conclusion (10). AI scores are strictly omitted for double-blind integrity.',
                totalSubmissions: items.length,
                exportedAt: new Date().toISOString(),
            },
            items,
        };
    }
    /**
     * Compiles structured data for the printable/downloadable Thesis-Ready Academic Research Report.
     * Server default: isDemo = false.
     */
    static async generateAcademicReportData(options) {
        const isDemoFilter = options?.isDemo !== undefined ? options.isDemo : false;
        const datasets = await this.fetchAllDatasets(isDemoFilter);
        const multiModelStats = await statistics_service_1.StatisticsService.getMultiModelAnalytics({ isDemo: isDemoFilter });
        const progressionStats = await statistics_service_1.StatisticsService.getProgressionAnalytics({ isDemo: isDemoFilter });
        const questions = await prisma_1.prisma.question.findMany({
            where: { isDemo: isDemoFilter },
            orderBy: { orderIndex: 'asc' },
        });
        const questionScenarios = questions.map((q) => ({
            code: q.code,
            title: q.title,
            scenario: q.scenario,
            modelAnswer: q.modelAnswer,
            statutoryElements: safeParseJson(q.statutoryElements, []),
            relevantProvisions: safeParseJson(q.relevantProvisions, []),
        }));
        return {
            title: 'Lexify: AI Legal Essay Assessment & Research Platform',
            subtitle: 'An Empirical Comparative Study on Meta Llama 3.2 3B, Microsoft Phi-4-mini 3.8B, and Google Gemma 2 2B for Evaluating Written Essay Answers of Law Students in Philippine Partnership Law',
            institution: 'FSUU College of Law / Graduate Legal Studies',
            courseSubject: 'Philippine Partnership Law (Republic Act No. 386, Civil Code of the Philippines)',
            generatedAt: new Date().toISOString(),
            isDemo: isDemoFilter,
            disclaimer: 'ACADEMIC RESEARCH PROTOTYPE DISCLAIMER: This system is developed strictly as an academic research prototype to investigate comparative evaluation performance across open-weights LLMs under SCORING CRITERIA AND INSTRUCTION.pdf. It is not an official law school grading system, formal examination instrument, or legal advice platform.',
            executiveSummary: 'This research report compiles empirical comparative results evaluating student legal essay answers in Philippine Partnership Law across three independent experimental models: Model A (Meta Llama 3.2 3B), Model B (Microsoft Phi-4-mini 3.8B), and Model C (Google Gemma 2 2B). Each model independently evaluated identical student submissions using the authoritative grading rubric (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%) on a 0.00–5.00 scale.',
            datasetSummary: {
                totalStudents: new Set(datasets.submissions.map((s) => s.studentId)).size,
                totalSubmissions: datasets.submissions.length,
                totalAiEvaluations: datasets.allAiEvaluations.length,
                totalExpertEvaluations: datasets.expertEvaluations?.length || 0,
                totalPairedComparisons: datasets.comparisons?.length || 0,
                totalRefinementLogs: datasets.refinementLogs?.length || 0,
                totalPostV3Reviews: datasets.finalV3Reviews?.length || 0,
                totalStudentSurveys: datasets.studentSurveys.length,
                totalExpertSurveys: datasets.expertSurveys?.length || 0,
            },
            questionScenarios,
            iterationProgression: {
                iterations: progressionStats.iterations,
                criterionProgression: progressionStats.criterionProgression,
                progressionNarrative: 'Observed descriptive statistics across Meta Llama 3.1 8B, Mistral 7B, and Gemma 2 9B demonstrate distribution patterns and inter-model agreement rates.',
            },
            postV3AgreementFindings: progressionStats.postV3Summary,
            refinementAuditTrail: datasets.refinementLogs || [],
            surveyFindings: {
                studentUsability: datasets.studentSurveys,
                expertCapability: datasets.expertSurveys || [],
            },
            methodologyAndLimitations: [
                'Sample size (n) is determined by participating cohort submissions in Philippine Partnership Law.',
                'Independent model evaluations were conducted in parallel with identical question, student answer, reference grounding, and Attorney Rubric snapshots.',
                'All three experimental models were evaluated at target temperature 0.2 and top-p 0.95.',
                'Legal expert grading was conducted independently outside the AI pipeline.',
                'Descriptive statistics report observed means, standard deviations, and pairwise differences; inferential hypothesis tests should be conducted independently.',
            ],
            dataDictionary: datasets.dataDictionary,
        };
    }
    static async fetchAllDatasets(isDemo) {
        const [sessions, evaluations, expertEvaluations, refinementLogs, agentVersions, finalV3Reviews, surveyResponses, modelConfigSettings, rubrics,] = await Promise.all([
            prisma_1.prisma.assessmentSession.findMany({
                where: { isDemo, status: 'SUBMITTED' },
                include: { drafts: true },
            }),
            prisma_1.prisma.evaluation.findMany({
                where: { isDemo },
                include: { agentVersion: true, student: true },
                orderBy: { createdAt: 'asc' },
            }),
            prisma_1.prisma.expertEvaluation.findMany({
                where: { isDemo },
            }),
            prisma_1.prisma.refinementLog.findMany({
                where: { isDemo },
            }),
            prisma_1.prisma.agentVersion.findMany({
                orderBy: { createdAt: 'asc' },
            }),
            prisma_1.prisma.finalEvaluationReview.findMany({
                where: { isDemo },
            }),
            prisma_1.prisma.surveyResponse.findMany({
                where: { isDemo },
                include: { questionnaire: true },
            }),
            prisma_1.prisma.modelConfigSetting.findMany({
                orderBy: { modelSlot: 'asc' },
            }),
            prisma_1.prisma.rubric.findMany({
                include: { criteria: true },
            }),
        ]);
        // 01. Submissions
        const submissions = sessions.map((s, idx) => ({
            sessionId: s.id,
            studentId: s.studentId,
            studentAnonymizedCode: (0, student_mapping_1.resolveStudentIdentifier)(s.studentId, s.datasetType === 'PRELIMINARY_CALIBRATION' || s.testSet === 'TEST_0'),
            status: s.status,
            startedAt: s.startedAt.toISOString(),
            submittedAt: s.submittedAt?.toISOString() || '',
            questionCount: safeParseJson(s.questionsSnapshot, []).length,
            answersSubmittedCount: s.drafts.length,
            isDemo: s.isDemo,
            testNumber: s.testNumber,
            testSet: s.testSet,
            researchVersion: s.researchVersion,
            datasetType: s.datasetType,
            answerSource: s.answerSource,
        }));
        // Helper for formatting model evaluations
        const formatModelEval = (e) => {
            const criteria = safeParseJson(e.criterionScores, []);
            const formScore = criteria.find((c) => c.criterionName?.toLowerCase() === 'form')?.score || 0;
            const answerScore = criteria.find((c) => c.criterionName?.toLowerCase() === 'answer')?.score || 0;
            const ruleScore = criteria.find((c) => c.criterionName?.toLowerCase() === 'rule')?.score || 0;
            const applicationScore = criteria.find((c) => c.criterionName?.toLowerCase() === 'application')?.score || 0;
            const conclusionScore = criteria.find((c) => c.criterionName?.toLowerCase() === 'conclusion')?.score || 0;
            const isDecimal = (0, scoring_1.isDecimalScoringRubric)(e);
            let weightedPercentage = e.numericalScore;
            let finalScore = Number((weightedPercentage * 0.05).toFixed(4));
            let roundedScore = (0, scoring_1.percentageToCustomFivePoint)(weightedPercentage);
            if (isDecimal) {
                finalScore = Number((formScore + answerScore + ruleScore + applicationScore + conclusionScore).toFixed(2));
                weightedPercentage = Number(((finalScore / 5.00) * 100).toFixed(2));
                roundedScore = finalScore;
            }
            const rawTenPointGrade = Number((weightedPercentage / 10).toFixed(4));
            const finalRoundedGrade = Math.round(rawTenPointGrade);
            return {
                evaluationId: e.id,
                sessionId: e.sessionId,
                studentId: e.studentId,
                questionId: e.questionId,
                modelSlot: e.modelSlot || 'MODEL_A',
                modelFamily: e.modelFamily || 'Llama 3.2',
                exactModelId: e.exactModelId || 'llama3.2:3b',
                testNumber: e.testNumber,
                testSet: e.testSet,
                researchVersion: e.researchVersion,
                datasetType: e.datasetType,
                answerSource: e.answerSource,
                formScore,
                answerScore,
                ruleScore,
                applicationScore,
                conclusionScore,
                weightedPercentage,
                finalScore,
                roundedScore,
                rawPercentage: weightedPercentage,
                rawTenPointGrade,
                finalRoundedGrade,
                scoringBasis: e.scoringBasis,
                confidenceScore: e.confidenceScore,
                isDemo: e.isDemo,
                createdAt: e.createdAt.toISOString(),
            };
        };
        const llama31Evaluations = evaluations
            .filter((e) => e.modelSlot === 'MODEL_A' || (!e.modelSlot && e.agentVersionId))
            .map(formatModelEval);
        const mistral7bEvaluations = evaluations
            .filter((e) => e.modelSlot === 'MODEL_B')
            .map(formatModelEval);
        const gemma2Evaluations = evaluations
            .filter((e) => e.modelSlot === 'MODEL_C')
            .map(formatModelEval);
        const allAiEvaluations = evaluations.map(formatModelEval);
        // 05. Model Comparative Matrix (Llama 3.2 3B vs Phi-4-mini vs Gemma 2 2B)
        const comparativeMatrix = [];
        sessions.forEach((s) => {
            const qIds = Array.from(new Set(evaluations.filter((e) => e.sessionId === s.id).map((e) => e.questionId)));
            qIds.forEach((qId) => {
                const qEvals = evaluations.filter((e) => e.sessionId === s.id && e.questionId === qId);
                const evalA = qEvals
                    .filter((e) => (e.modelSlot === 'MODEL_A' || !e.modelSlot) && e.datasetType === 'OFFICIAL_STUDENT_RETEST')
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ||
                    qEvals.find((e) => (e.modelSlot === 'MODEL_A' || !e.modelSlot));
                const evalB = qEvals
                    .filter((e) => e.modelSlot === 'MODEL_B' && e.datasetType === 'OFFICIAL_STUDENT_RETEST')
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ||
                    qEvals.find((e) => e.modelSlot === 'MODEL_B');
                const evalC = qEvals
                    .filter((e) => e.modelSlot === 'MODEL_C' && e.datasetType === 'OFFICIAL_STUDENT_RETEST')
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ||
                    qEvals.find((e) => e.modelSlot === 'MODEL_C');
                const formattedA = evalA ? formatModelEval(evalA) : null;
                const formattedB = evalB ? formatModelEval(evalB) : null;
                const formattedC = evalC ? formatModelEval(evalC) : null;
                const scoreA = formattedA ? formattedA.finalScore : null;
                const scoreB = formattedB ? formattedB.finalScore : null;
                const scoreC = formattedC ? formattedC.finalScore : null;
                const roundedA = formattedA ? formattedA.roundedScore : null;
                const roundedB = formattedB ? formattedB.roundedScore : null;
                const roundedC = formattedC ? formattedC.roundedScore : null;
                const scores = [scoreA, scoreB, scoreC].filter((g) => g !== null);
                const maxDelta = scores.length >= 2 ? Math.round((Math.max(...scores) - Math.min(...scores)) * 100) / 100 : 0;
                comparativeMatrix.push({
                    sessionId: s.id,
                    studentId: s.studentId,
                    questionId: qId,
                    model_a_score: scoreA !== null ? scoreA : 'N/A',
                    model_b_score: scoreB !== null ? scoreB : 'N/A',
                    model_c_score: scoreC !== null ? scoreC : 'N/A',
                    model_a_rounded_score: roundedA !== null ? roundedA : 'N/A',
                    model_b_rounded_score: roundedB !== null ? roundedB : 'N/A',
                    model_c_rounded_score: roundedC !== null ? roundedC : 'N/A',
                    maxDelta,
                    delta_A_minus_B: scoreA !== null && scoreB !== null ? Math.round((scoreA - scoreB) * 100) / 100 : 'N/A',
                    delta_B_minus_C: scoreB !== null && scoreC !== null ? Math.round((scoreB - scoreC) * 100) / 100 : 'N/A',
                    delta_A_minus_C: scoreA !== null && scoreC !== null ? Math.round((scoreA - scoreC) * 100) / 100 : 'N/A',
                    isDemo: s.isDemo,
                });
            });
        });
        // 06. Lexical & Semantic Analysis
        const lexicalSemanticAnalysis = evaluations.map((e) => {
            const lex = safeParseJson(e.lexicalAnalysis, {});
            const sem = safeParseJson(e.semanticAnalysis, {});
            return {
                evaluationId: e.id,
                sessionId: e.sessionId,
                studentId: e.studentId,
                questionId: e.questionId,
                modelSlot: e.modelSlot || 'MODEL_A',
                wordCount: lex.wordCount || 0,
                sentenceCount: lex.sentenceCount || 0,
                averageSentenceLength: lex.averageSentenceLength || 0,
                legalTermCount: lex.legalTermCount || 0,
                uniqueLegalTermsCount: (lex.uniqueLegalTerms || []).length,
                elementsIdentifiedCount: (sem.elementsIdentified || []).length,
                missingElementsCount: (sem.missingElements || []).length,
                hasDirectStance: sem.hasDirectStance ?? false,
                hasDoctrinalGrounding: sem.hasDoctrinalGrounding ?? false,
                hasFactSynthesis: sem.hasFactSynthesis ?? false,
                hasExplicitConclusion: sem.hasExplicitConclusion ?? false,
                syllogismStructureScore: sem.syllogismStructureScore || 0,
                isDemo: e.isDemo,
            };
        });
        // 07. Student Usability Surveys
        const studentSurveys = surveyResponses
            .filter((sr) => sr.respondentRole === 'STUDENT')
            .map((sr) => ({
            responseId: sr.id,
            respondentId: sr.respondentId,
            questionnaireTitle: sr.questionnaire?.title || 'Student Usability Questionnaire',
            answers: sr.answers,
            qualitativeNotes: sr.qualitativeNotes,
            isDemo: sr.isDemo,
            createdAt: sr.createdAt.toISOString(),
        }));
        // 08. Model Configurations
        const modelConfigs = modelConfigSettings.map((mc) => ({
            modelSlot: mc.modelSlot,
            researchName: mc.researchName,
            modelFamily: mc.modelFamily,
            parameterClass: mc.parameterClass,
            provider: mc.provider,
            exactModelId: mc.exactModelId,
            temperature: mc.temperature,
            topP: mc.topP,
            maxTokens: mc.maxTokens,
            isLocked: mc.isLocked,
        }));
        // 09. Scoring Rubric
        const scoringRubrics = [];
        rubrics.forEach((r) => {
            r.criteria.forEach((c) => {
                scoringRubrics.push({
                    rubricName: r.name,
                    criterionName: c.name,
                    description: c.description,
                    weightPercent: c.weightPercent,
                    maxPoints: c.maxPoints,
                    orderIndex: c.orderIndex,
                });
            });
        });
        // 10. Data Dictionary
        const dataDictionary = [
            { dataset: '01_student_submissions.csv', variable: 'studentAnonymizedCode', type: 'String', description: 'De-identified student participant code' },
            { dataset: '02_llama_3_1_8b_evaluations.csv', variable: 'rawPercentage', type: 'Float (0-100)', description: 'Raw sum of 5 Attorney Matrix criterion scores' },
            { dataset: '02_llama_3_1_8b_evaluations.csv', variable: 'finalRoundedGrade', type: 'Integer (0-10)', description: 'Final integer grade computed via custom Attorney Rounding' },
            { dataset: '03_mistral_7b_evaluations.csv', variable: 'rawPercentage', type: 'Float (0-100)', description: 'Mistral 7B raw score under identical rubric' },
            { dataset: '04_gemma_2_9b_evaluations.csv', variable: 'rawPercentage', type: 'Float (0-100)', description: 'Gemma 2 9B raw score under identical rubric' },
            { dataset: '05_model_comparative_matrix.csv', variable: 'maxDelta', type: 'Float', description: 'Maximum absolute grade difference across the 3 models for the same response' },
            { dataset: '06_lexical_semantic_analysis.csv', variable: 'legalTermCount', type: 'Integer', description: 'Frequency of validated partnership law terms' },
            { dataset: '07_student_usability_surveys.csv', variable: 'answers', type: 'JSON String', description: 'Student Likert responses (1-5 scale) on usability' },
            { dataset: '08_model_configurations.csv', variable: 'exactModelId', type: 'String', description: 'Exact API model identifier used during evaluation' },
            { dataset: '09_scoring_rubric.csv', variable: 'weightPercent', type: 'Float', description: 'Controlling percentage weight (Form:15, Answer:15, Rule:30, App:30, Concl:10)' },
        ];
        // Format Expert Evaluations / Refinements / PostV3 reviews for backward compatibility
        const formattedExpertEvals = expertEvaluations.map((e) => ({
            id: e.id,
            expertId: e.expertId,
            sessionId: e.sessionId,
            questionId: e.questionId,
            numericalScore: e.numericalScore,
            maxScore: e.maxScore,
            scoringBasis: e.scoringBasis,
            criterionScores: e.criterionScores,
            qualitativeComments: e.qualitativeComments,
            isDemo: e.isDemo,
            createdAt: e.createdAt.toISOString(),
        }));
        const comparisons = [];
        expertEvaluations.forEach((ee) => {
            const matchingAi = evaluations.find((ae) => ae.sessionId === ee.sessionId && ae.questionId === ee.questionId);
            if (matchingAi) {
                const scoreDelta = Math.round((ee.numericalScore - matchingAi.numericalScore) * 10) / 10;
                const absoluteDelta = Math.round(Math.abs(ee.numericalScore - matchingAi.numericalScore) * 10) / 10;
                comparisons.push({
                    aiEvaluationId: matchingAi.id,
                    expertEvaluationId: ee.id,
                    sessionId: ee.sessionId,
                    questionId: ee.questionId,
                    aiScore: matchingAi.numericalScore,
                    expertScore: ee.numericalScore,
                    maxScore: matchingAi.maxScore,
                    scoreDelta,
                    absoluteDelta,
                    percentageDivergence: Math.round((absoluteDelta / (matchingAi.maxScore || 100)) * 100),
                    isDemo: ee.isDemo,
                });
            }
        });
        const formattedRefinements = refinementLogs.map((r) => ({
            id: r.id,
            gapId: r.gapId,
            agentVersionId: r.agentVersionId,
            targetComponent: r.targetComponent,
            gapCategory: r.gapCategory,
            discrepancyDescription: r.discrepancyDescription,
            rootCauseAnalysis: r.rootCauseAnalysis,
            proposedRefinement: r.proposedRefinement,
            status: r.status,
            approvedDecision: r.approvedDecision,
            resultingAgentVersionId: r.resultingAgentVersionId,
            researcherNotes: r.researcherNotes,
            isDemo: r.isDemo,
            createdAt: r.createdAt.toISOString(),
        }));
        const formattedVersions = agentVersions.map((v) => ({
            id: v.id,
            versionTag: v.versionTag,
            label: v.label,
            description: v.description,
            parentVersionId: v.parentVersionId || '',
            isLocked: v.isLocked,
            isActive: v.isActive,
            lockedAt: v.lockedAt?.toISOString() || '',
            createdAt: v.createdAt.toISOString(),
        }));
        const formattedFinalReviews = finalV3Reviews.map((fr) => ({
            id: fr.id,
            expertId: fr.expertId,
            evaluationId: fr.evaluationId,
            sessionId: fr.sessionId,
            questionId: fr.questionId,
            agentVersionId: fr.agentVersionId,
            agreementRating: fr.agreementRating,
            reasoningCorrectnessRating: fr.reasoningCorrectnessRating,
            statutoryGroundingRating: fr.statutoryGroundingRating,
            recommendedScore: fr.recommendedScore,
            aiScore: fr.aiScore,
            scoreDelta: fr.scoreDelta,
            finalVerdict: fr.finalVerdict,
            isDemo: fr.isDemo,
            createdAt: fr.createdAt.toISOString(),
        }));
        const expertSurveys = surveyResponses
            .filter((sr) => sr.respondentRole === 'EXPERT')
            .map((sr) => ({
            responseId: sr.id,
            respondentId: sr.respondentId,
            questionnaireTitle: sr.questionnaire?.title || 'Expert Capability Questionnaire',
            answers: sr.answers,
            qualitativeNotes: sr.qualitativeNotes,
            isDemo: sr.isDemo,
            createdAt: sr.createdAt.toISOString(),
        }));
        return {
            submissions,
            llamaEvaluations: llama31Evaluations,
            phi4Evaluations: mistral7bEvaluations,
            llama31Evaluations,
            mistral7bEvaluations,
            gemma2Evaluations,
            aiEvaluations: allAiEvaluations,
            allAiEvaluations,
            comparativeMatrix,
            lexicalSemanticAnalysis,
            studentSurveys,
            modelConfigs,
            scoringRubrics,
            dataDictionary,
            expertEvaluations: formattedExpertEvals,
            comparisons,
            refinementLogs: formattedRefinements,
            agentVersions: formattedVersions,
            finalV3Reviews: formattedFinalReviews,
            expertSurveys,
        };
    }
    static arrayToCSV(data) {
        if (!data || data.length === 0) {
            return '';
        }
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];
        for (const row of data) {
            const values = headers.map((header) => {
                let val = row[header];
                if (val === null || val === undefined) {
                    return '""';
                }
                if (typeof val === 'object') {
                    val = JSON.stringify(val);
                }
                const strVal = String(val).replace(/"/g, '""');
                return `"${strVal}"`;
            });
            csvRows.push(values.join(','));
        }
        return csvRows.join('\n');
    }
}
exports.ExportService = ExportService;
function safeParseJson(str, fallback) {
    if (!str)
        return fallback;
    if (typeof str === 'object')
        return str;
    try {
        return JSON.parse(str);
    }
    catch {
        return fallback;
    }
}
