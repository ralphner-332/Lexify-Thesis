"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportController = void 0;
const export_service_1 = require("../services/export.service");
const student_mapping_1 = require("../utils/student-mapping");
class ExportController {
    static async getBundleJSON(req, res) {
        try {
            // Default: isDemo = false on server
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : false;
            const bundle = await export_service_1.ExportService.exportResearchBundleJSON({ isDemo });
            return res.status(200).json({ success: true, data: bundle });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export research bundle' });
        }
    }
    static async getDatasetsCSV(req, res) {
        try {
            // Default: isDemo = false on server
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : false;
            const csvDatasets = await export_service_1.ExportService.exportResearchDatasetsCSV({ isDemo });
            return res.status(200).json({ success: true, data: csvDatasets });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export CSV datasets' });
        }
    }
    static async getAcademicReport(req, res) {
        try {
            // Default: isDemo = false on server
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : false;
            const report = await export_service_1.ExportService.generateAcademicReportData({ isDemo });
            return res.status(200).json({ success: true, data: report });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to generate academic report' });
        }
    }
    static async getClassRecordExcel(req, res) {
        try {
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const testSet = req.query.testSet || 'TEST_1';
            const dataset = req.query.dataset || undefined;
            const calibrationRun = req.query.calibrationRun || undefined;
            const iteration = req.query.iteration || req.query.researchVersion || 'V1';
            const buffer = await export_service_1.ExportService.exportClassRecordExcel({ isDemo, testSet, dataset, calibrationRun, iteration });
            const dateStr = new Date().toISOString().slice(0, 10);
            const datasetPrefix = dataset === 'PRELIMINARY' ? 'PRELIMINARY_' : '';
            const runSuffix = calibrationRun ? `_${calibrationRun.toUpperCase()}` : '';
            const iterSuffix = iteration ? `_${iteration.toUpperCase()}` : '';
            const filename = testSet.toUpperCase() === 'TEST_0'
                ? `Lexify_CLASS_RECORD_TEST_0_CALIBRATION${runSuffix}_${dateStr}.xlsx`
                : testSet.toUpperCase() === 'ALL'
                    ? `Lexify_CLASS_RECORD_ALL_TESTS_${datasetPrefix}${iterSuffix}_${dateStr}.xlsx`
                    : `Lexify_CLASS_RECORD_${testSet.toUpperCase()}_${datasetPrefix}${iterSuffix}_${dateStr}.xlsx`;
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(buffer);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export class record Excel' });
        }
    }
    static async getClassRecordCSV(req, res) {
        try {
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const dataset = req.query.dataset || undefined;
            const testSet = req.query.testSet || undefined;
            const calibrationRun = req.query.calibrationRun || undefined;
            const iteration = req.query.iteration || req.query.researchVersion || 'V1';
            const csv = await export_service_1.ExportService.exportClassRecordCSV({ isDemo, dataset, testSet, calibrationRun, iteration });
            const dateStr = new Date().toISOString().slice(0, 10);
            const iterSuffix = iteration ? `_${iteration.toUpperCase()}` : '';
            const filename = testSet?.toUpperCase() === 'TEST_0'
                ? `Lexify_CLASS_RECORD_TEST_0_CALIBRATION_${dateStr}.csv`
                : testSet?.toUpperCase() === 'ALL'
                    ? `Lexify_CLASS_RECORD_ALL_TESTS_${iterSuffix}_${dateStr}.csv`
                    : testSet
                        ? `Lexify_CLASS_RECORD_${testSet.toUpperCase()}_${iterSuffix}_${dateStr}.csv`
                        : `Lexify_CLASS_RECORD_${iterSuffix}_${dateStr}.csv`;
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(csv);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export class record CSV' });
        }
    }
    static async getStudentQnAPDF(req, res) {
        try {
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const testSet = req.query.testSet || 'TEST_1';
            const pdfBuffer = await export_service_1.ExportService.exportStudentQnAPDF({ isDemo, testSet });
            const dateStr = new Date().toISOString().slice(0, 10);
            const filename = testSet.toUpperCase() === 'TEST_0'
                ? `Lexify_ATTORNEY_CALIBRATION_PACKET_TEST_0_${dateStr}.pdf`
                : testSet.toUpperCase() === 'ALL'
                    ? `Lexify_STUDENT_QUESTIONS_AND_ANSWERS_ALL_TESTS_${dateStr}.pdf`
                    : `Lexify_STUDENT_QUESTIONS_AND_ANSWERS_${testSet.toUpperCase()}_${dateStr}.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(pdfBuffer);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export student Q&A PDF' });
        }
    }
    static async getStudentQnAExport(req, res) {
        try {
            if (req.query.format === 'pdf') {
                return await ExportController.getStudentQnAPDF(req, res);
            }
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const testSet = req.query.testSet || 'TEST_1';
            const text = await export_service_1.ExportService.exportStudentQnAResponses({ isDemo, testSet });
            const dateStr = new Date().toISOString().slice(0, 10);
            const filename = testSet.toUpperCase() === 'TEST_0'
                ? `Lexify_ATTORNEY_CALIBRATION_PACKET_TEST_0_${dateStr}.txt`
                : testSet.toUpperCase() === 'ALL'
                    ? `Lexify_STUDENT_QUESTIONS_AND_ANSWERS_ALL_TESTS_${dateStr}.txt`
                    : `Lexify_STUDENT_QUESTIONS_AND_ANSWERS_${testSet.toUpperCase()}_${dateStr}.txt`;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(text);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export student Q&A responses' });
        }
    }
    static async getExpertGradingCSV(req, res) {
        try {
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const testSet = req.query.testSet || 'TEST_1';
            // Serve the student Q&A responses format requested
            const text = await export_service_1.ExportService.exportStudentQnAResponses({ isDemo, testSet });
            const dateStr = new Date().toISOString().slice(0, 10);
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="Lexify_STUDENT_QUESTIONS_AND_ANSWERS_${testSet.toUpperCase()}_${dateStr}.txt"`);
            return res.status(200).send(text);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export expert grading responses' });
        }
    }
    static async getExpertGradingJSON(req, res) {
        try {
            const isDemo = req.query.isDemo !== undefined ? req.query.isDemo === 'true' : undefined;
            const data = await export_service_1.ExportService.exportExpertGradingJSON(isDemo !== undefined ? { isDemo } : undefined);
            return res.status(200).json({ success: true, data });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to export expert grading JSON' });
        }
    }
    static async getStudentAnswersPDF(req, res) {
        try {
            const testSet = (req.query.testSet || 'TEST_1').toUpperCase();
            const studentId = req.query.studentId;
            const sessionId = req.query.sessionId;
            const pdfBuffer = await export_service_1.ExportService.exportStudentAnswersPDF({
                testSet,
                studentId,
                sessionId,
            });
            const dateStr = new Date().toISOString().slice(0, 10);
            const studentCode = (0, student_mapping_1.getCanonicalStudentCode)(studentId || sessionId);
            const studentSuffix = studentCode ? `_${studentCode}` : (studentId ? `_STUDENT_${studentId.slice(0, 8)}` : (sessionId ? `_SESSION_${sessionId.slice(0, 8)}` : '_ALL_STUDENTS'));
            const filename = `Lexify_STUDENT_ANSWERS_${testSet}${studentSuffix}_${dateStr}.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(pdfBuffer);
        }
        catch (error) {
            const isExpectedEmpty = error.message?.includes('No official student submissions');
            return res.status(isExpectedEmpty ? 400 : 500).json({
                success: false,
                error: error.message || 'Failed to export student answers PDF'
            });
        }
    }
}
exports.ExportController = ExportController;
