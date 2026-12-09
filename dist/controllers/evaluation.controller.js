"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EvaluationController = void 0;
const evaluation_service_1 = require("../services/evaluation.service");
class EvaluationController {
    static async getStudentSessionEvaluations(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ success: false, error: 'Not authenticated' });
            }
            const version = req.query.version ? String(req.query.version) : undefined;
            const modelSlot = (req.query.modelSlot || req.query.slot) ? String(req.query.modelSlot || req.query.slot) : undefined;
            const evaluations = await evaluation_service_1.EvaluationService.getStudentSessionEvaluations(req.params.sessionId, req.user.id, req.user.role, { version, modelSlot });
            return res.status(200).json({ success: true, data: evaluations });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to fetch evaluations' });
        }
    }
    static async getAdminEvaluations(req, res) {
        try {
            const { agentVersionId, sessionId, questionId, isDemo, hasReviewFlags, limit, offset, dataset, testSet, testNumber, researchVersion, datasetType, answerSource, calibrationRun, } = req.query;
            const result = await evaluation_service_1.EvaluationService.getAdminEvaluations({
                agentVersionId: agentVersionId ? String(agentVersionId) : undefined,
                sessionId: sessionId ? String(sessionId) : undefined,
                questionId: questionId ? String(questionId) : undefined,
                isDemo: isDemo !== undefined ? isDemo === 'true' : undefined,
                dataset: dataset ? String(dataset) : undefined,
                testSet: testSet ? String(testSet) : undefined,
                testNumber: testNumber !== undefined ? parseInt(String(testNumber), 10) : undefined,
                researchVersion: researchVersion ? String(researchVersion) : undefined,
                datasetType: datasetType ? String(datasetType) : undefined,
                answerSource: answerSource ? String(answerSource) : undefined,
                calibrationRun: calibrationRun ? String(calibrationRun) : undefined,
                hasReviewFlags: hasReviewFlags === 'true',
                limit: limit ? parseInt(String(limit), 10) : 2000,
                offset: offset ? parseInt(String(offset), 10) : 0,
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch admin evaluations' });
        }
    }
    static async getCalibrationRuns(req, res) {
        try {
            const runs = await evaluation_service_1.EvaluationService.getCalibrationRuns();
            return res.status(200).json({ success: true, data: runs });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch calibration runs' });
        }
    }
}
exports.EvaluationController = EvaluationController;
