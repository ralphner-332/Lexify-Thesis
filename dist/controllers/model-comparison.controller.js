"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModelComparisonController = void 0;
const model_comparison_service_1 = require("../services/model-comparison.service");
class ModelComparisonController {
    static async getFilters(req, res) {
        try {
            const filters = await model_comparison_service_1.ModelComparisonService.getAvailableFilters();
            return res.status(200).json({ success: true, data: filters });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch comparison filters' });
        }
    }
    static async getQuestionLevel(req, res) {
        try {
            const { testSet, questionId, questionCode, agentVersionTag, isDemo, matchedOnly } = req.query;
            const result = await model_comparison_service_1.ModelComparisonService.getQuestionLevelComparison({
                testSet: testSet ? String(testSet) : undefined,
                questionId: questionId ? String(questionId) : undefined,
                questionCode: questionCode ? String(questionCode) : undefined,
                agentVersionTag: agentVersionTag ? String(agentVersionTag) : undefined,
                isDemo: isDemo !== undefined ? isDemo === 'true' : false,
                matchedOnly: matchedOnly === 'true',
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch question-level comparison' });
        }
    }
    static async getSummative(req, res) {
        try {
            const { testSet, agentVersionTag, isDemo, matchedOnly } = req.query;
            const result = await model_comparison_service_1.ModelComparisonService.getSummativeModelComparison({
                testSet: testSet ? String(testSet) : undefined,
                agentVersionTag: agentVersionTag ? String(agentVersionTag) : undefined,
                isDemo: isDemo !== undefined ? isDemo === 'true' : false,
                matchedOnly: matchedOnly === 'true',
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch summative model comparison' });
        }
    }
    static async exportCsv(req, res) {
        try {
            const { type, testSet, agentVersionTag, isDemo } = req.query;
            const exportType = type ? String(type) : 'summative-criteria';
            const csvContent = await model_comparison_service_1.ModelComparisonService.generateCsvExport(exportType, {
                testSet: testSet ? String(testSet) : undefined,
                agentVersionTag: agentVersionTag ? String(agentVersionTag) : undefined,
                isDemo: isDemo !== undefined ? isDemo === 'true' : false,
            });
            const filename = `Lexify_${exportType.toUpperCase().replace(/-/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            return res.status(200).send(csvContent);
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to generate comparison CSV' });
        }
    }
}
exports.ModelComparisonController = ModelComparisonController;
