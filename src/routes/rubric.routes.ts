import { Router } from 'express';
import { RubricController } from '../controllers/rubric.controller';
import { authenticateToken } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

const router = Router();

router.get('/', authenticateToken, RubricController.list);
router.get('/default', authenticateToken, RubricController.getDefault);
router.get('/active', authenticateToken, RubricController.getActive);
router.get('/assignment', authenticateToken, RubricController.getAssignment);
router.get('/assignments', authenticateToken, RubricController.listAssignments);
router.get('/assignments/validate', authenticateToken, RubricController.validateAssignments);
router.get('/model-criteria', authenticateToken, RubricController.getModelCriteria);
router.get('/shared', authenticateToken, RubricController.listShared);
router.get('/shared/audit-breakdown', authenticateToken, RubricController.getAuditBreakdown);
router.get('/shared/:id', authenticateToken, RubricController.getShared);
router.get('/history', authenticateToken, RubricController.getHistory);
router.get('/compare', authenticateToken, RubricController.compare);
router.get('/:id/usage', authenticateToken, RubricController.getUsage);
router.get('/:id', authenticateToken, RubricController.getById);

// Admin-only mutations
router.post('/shared', authenticateToken, requireRole('ADMIN'), RubricController.saveShared);
router.post('/shared/:id/duplicate', authenticateToken, requireRole('ADMIN'), RubricController.duplicateShared);
router.post('/shared/:id/assign', authenticateToken, requireRole('ADMIN'), RubricController.assignShared);
router.post('/shared/:id/archive', authenticateToken, requireRole('ADMIN'), RubricController.archiveDraft);
router.post('/model-criteria', authenticateToken, requireRole('ADMIN'), RubricController.saveModelCriteria);
router.post('/validate', authenticateToken, requireRole('ADMIN'), RubricController.validateWeights);
router.post('/assignments', authenticateToken, requireRole('ADMIN'), RubricController.saveAssignment);
router.post('/regrade', authenticateToken, requireRole('ADMIN'), RubricController.regrade);
router.post('/', authenticateToken, requireRole('ADMIN'), RubricController.create);
router.post('/:id/submit-review', authenticateToken, requireRole('ADMIN'), RubricController.submitReview);
router.post('/:id/research-approval', authenticateToken, requireRole('ADMIN'), RubricController.setResearchApproval);
router.post('/:id/set-active', authenticateToken, requireRole('ADMIN'), RubricController.setActive);
router.post('/:id/approve', authenticateToken, requireRole('ADMIN'), RubricController.approve);
router.post('/:id/lock', authenticateToken, requireRole('ADMIN'), RubricController.lock);
router.post('/:id/archive', authenticateToken, requireRole('ADMIN'), RubricController.archive);
router.post('/:id/duplicate', authenticateToken, requireRole('ADMIN'), RubricController.duplicate);
router.put('/:id', authenticateToken, requireRole('ADMIN'), RubricController.update);
router.delete('/:id', authenticateToken, requireRole('ADMIN'), RubricController.delete);

export default router;

