import { Request, Response } from 'express';
import { AgreementAnalysisService } from '../services/agreement-analysis.service';

export class AgreementAnalysisController {
  static async getAnalysis(req: Request, res: Response) {
    try {
      const { iteration, mode, modelSlot } = req.query as {
        iteration?: string;
        mode?: 'BASELINE' | 'MODEL_SPECIFIC';
        modelSlot?: string;
      };

      const analysis = await AgreementAnalysisService.getAgreementAnalysis({
        iteration,
        mode,
        modelSlot,
      });

      return res.status(200).json({
        success: true,
        data: analysis,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate expert agreement analysis',
      });
    }
  }
}
