import { Router } from 'express';
import { AgreementAnalysisController } from '../controllers/agreement-analysis.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, AgreementAnalysisController.getAnalysis);

export default router;
