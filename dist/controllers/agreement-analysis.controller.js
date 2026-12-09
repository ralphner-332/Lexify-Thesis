"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgreementAnalysisController = void 0;
const agreement_analysis_service_1 = require("../services/agreement-analysis.service");
class AgreementAnalysisController {
    static async getAnalysis(req, res) {
        try {
            const { iteration, mode, modelSlot } = req.query;
            const analysis = await agreement_analysis_service_1.AgreementAnalysisService.getAgreementAnalysis({
                iteration,
                mode,
                modelSlot,
            });
            return res.status(200).json({
                success: true,
                data: analysis,
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to generate expert agreement analysis',
            });
        }
    }
}
exports.AgreementAnalysisController = AgreementAnalysisController;
