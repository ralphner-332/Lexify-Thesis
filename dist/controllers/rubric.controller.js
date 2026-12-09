"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RubricController = void 0;
const rubric_service_1 = require("../services/rubric.service");
const scoring_1 = require("../utils/scoring");
class RubricController {
    static async list(req, res) {
        try {
            const { model, iteration, status, comparisonMode } = req.query;
            const rubrics = await rubric_service_1.RubricService.listRubrics({
                model,
                iteration,
                status,
                comparisonMode,
            });
            return res.status(200).json({ success: true, data: rubrics });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to list rubrics' });
        }
    }
    static async getById(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.getRubricById(req.params.id);
            return res.status(200).json({ success: true, data: rubric });
        }
        catch (error) {
            return res.status(404).json({ success: false, error: error.message || 'Rubric not found' });
        }
    }
    static async getDefault(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.getDefaultRubric();
            return res.status(200).json({ success: true, data: rubric });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch default rubric' });
        }
    }
    static async getActive(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.getActiveRubric();
            return res.status(200).json({ success: true, data: rubric });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch active rubric' });
        }
    }
    static async getAssignment(req, res) {
        try {
            const { modelSlot, iterationTag, isOfficial, exactModelId } = req.query;
            if (!modelSlot) {
                return res.status(400).json({ success: false, error: 'modelSlot is required' });
            }
            const assignedRubric = await rubric_service_1.RubricService.getRubricForModelAndIteration(modelSlot, iterationTag || 'V1', {
                isOfficial: isOfficial === 'true',
                exactModelId,
            });
            return res.status(200).json({
                success: true,
                data: assignedRubric,
                modelSlot,
                iterationTag: iterationTag || 'V1',
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to resolve rubric assignment' });
        }
    }
    static async setActive(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.setActiveRubric(req.params.id, req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" is now the active rubric for future evaluations.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to set active rubric' });
        }
    }
    static async approve(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.approveRubric(req.params.id, req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" has been approved.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to approve rubric' });
        }
    }
    static async lock(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.lockRubric(req.params.id, req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" is now locked and immutable for official iteration evidence.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to lock rubric' });
        }
    }
    static async archive(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.archiveRubric(req.params.id, req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" has been archived.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to archive rubric' });
        }
    }
    static async compare(req, res) {
        try {
            const { id1, id2 } = req.query;
            if (!id1 || !id2) {
                return res.status(400).json({ success: false, error: 'Both id1 and id2 query parameters are required for comparison' });
            }
            const diff = await rubric_service_1.RubricService.compareRubrics(id1, id2);
            return res.status(200).json({ success: true, data: diff });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to compare rubrics' });
        }
    }
    static async validateWeights(req, res) {
        try {
            const { weights } = req.body;
            if (!weights) {
                return res.status(400).json({ success: false, error: 'weights object is required' });
            }
            const result = (0, scoring_1.validateRubricWeights)(weights);
            return res.status(200).json({ success: true, data: result });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Validation failed' });
        }
    }
    static async duplicate(req, res) {
        try {
            const duplicated = await rubric_service_1.RubricService.duplicateRubric(req.params.id, {
                name: req.body?.name,
                version: req.body?.version,
                targetModel: req.body?.targetModel,
                targetIteration: req.body?.targetIteration,
                changeJustification: req.body?.changeJustification,
                comparisonMode: req.body?.comparisonMode,
            }, req.user);
            return res.status(201).json({
                success: true,
                message: `Created duplicate/revision: "${duplicated.name}"`,
                data: duplicated,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to duplicate rubric' });
        }
    }
    static async getUsage(req, res) {
        try {
            const usage = await rubric_service_1.RubricService.getRubricUsage(req.params.id);
            return res.status(200).json({ success: true, data: usage });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to get rubric usage' });
        }
    }
    static async create(req, res) {
        try {
            const { name, description, scoringInstructions, version, targetModel, targetIteration, status, parentRubricId, changeJustification, comparisonMode, isActive, isDefault, isDemo, criteria, } = req.body;
            if (!name || !description || !criteria) {
                return res.status(400).json({
                    success: false,
                    error: 'Name, description, and criteria array are required',
                });
            }
            const created = await rubric_service_1.RubricService.createRubric({
                name,
                description,
                scoringInstructions,
                version,
                targetModel,
                targetIteration,
                status,
                parentRubricId,
                changeJustification,
                comparisonMode,
                isActive,
                isDefault,
                isDemo,
                criteria,
            }, req.user);
            return res.status(201).json({ success: true, data: created });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to create rubric' });
        }
    }
    static async update(req, res) {
        try {
            const updated = await rubric_service_1.RubricService.updateRubric(req.params.id, req.body, req.user);
            return res.status(200).json({ success: true, data: updated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to update rubric' });
        }
    }
    static async delete(req, res) {
        try {
            const result = await rubric_service_1.RubricService.deleteRubric(req.params.id, req.user);
            return res.status(200).json(result);
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to delete rubric' });
        }
    }
    static async listAssignments(req, res) {
        try {
            const { iteration } = req.query;
            const assignments = await rubric_service_1.RubricService.getAssignments(iteration);
            return res.status(200).json({ success: true, data: assignments });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to list rubric assignments' });
        }
    }
    static async saveAssignment(req, res) {
        try {
            const { iterationTag, modelSlot, rubricId, comparisonMode, notes } = req.body;
            if (!iterationTag || !modelSlot || !rubricId) {
                return res.status(400).json({
                    success: false,
                    error: 'iterationTag, modelSlot, and rubricId are required',
                });
            }
            const assigned = await rubric_service_1.RubricService.saveAssignment({
                iterationTag,
                modelSlot,
                rubricId,
                comparisonMode,
                notes,
            }, req.user);
            return res.status(200).json({
                success: true,
                message: `Assigned rubric "${assigned.rubric?.name}" to ${modelSlot} for Iteration ${iterationTag}.`,
                data: assigned,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to save rubric assignment' });
        }
    }
    static async validateAssignments(req, res) {
        try {
            const { iteration } = req.query;
            const validation = await rubric_service_1.RubricService.validateEvaluationAssignments(iteration || 'V1');
            return res.status(200).json({ success: true, data: validation });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to validate rubric assignments' });
        }
    }
    static async submitReview(req, res) {
        try {
            const rubric = await rubric_service_1.RubricService.submitForReview(req.params.id, req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" submitted for expert review.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to submit rubric for review' });
        }
    }
    static async setResearchApproval(req, res) {
        try {
            const { isApproved } = req.body;
            const rubric = await rubric_service_1.RubricService.setResearchApproval(req.params.id, Boolean(isApproved), req.user);
            return res.status(200).json({
                success: true,
                message: `Rubric "${rubric.name}" research approval status updated to ${Boolean(isApproved)}.`,
                data: rubric,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to update research approval' });
        }
    }
    static async regrade(req, res) {
        try {
            const { evaluationId, targetRubricId, notes } = req.body;
            if (!evaluationId || !targetRubricId) {
                return res.status(400).json({
                    success: false,
                    error: 'evaluationId and targetRubricId are required for regrading',
                });
            }
            const result = await rubric_service_1.RubricService.regradeSubmission({
                evaluationId,
                targetRubricId,
                notes,
            }, req.user);
            return res.status(201).json({
                success: true,
                message: 'Successfully generated new regraded evaluation record linked to original historical evidence.',
                data: result,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to regrade evaluation' });
        }
    }
    static async getHistory(req, res) {
        try {
            const { iterationTag, modelSlot, sessionId } = req.query;
            const history = await rubric_service_1.RubricService.getIterationHistory({
                iterationTag,
                modelSlot,
                sessionId,
            });
            return res.status(200).json({ success: true, data: history });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch evaluation history' });
        }
    }
    static async getModelCriteria(req, res) {
        try {
            const { modelSlot, iterationTag } = req.query;
            if (!modelSlot) {
                return res.status(400).json({ success: false, error: 'modelSlot query parameter is required' });
            }
            const data = await rubric_service_1.RubricService.getModelCriteria({
                modelSlot,
                iterationTag: iterationTag || 'V1',
            });
            return res.status(200).json({ success: true, data });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to fetch model criteria' });
        }
    }
    static async saveModelCriteria(req, res) {
        try {
            const { modelSlot, iterationTag, criteria, createDraftForV1 } = req.body;
            if (!modelSlot || !iterationTag || !criteria) {
                return res.status(400).json({ success: false, error: 'modelSlot, iterationTag, and criteria are required' });
            }
            const data = await rubric_service_1.RubricService.saveModelCriteria({
                modelSlot,
                iterationTag,
                criteria,
                createDraftForV1: Boolean(createDraftForV1),
            }, req.user);
            return res.status(200).json({
                success: true,
                message: `Successfully saved grading criteria for ${data.modelDisplayName} in ${data.iterationTag}.`,
                data,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to save model criteria' });
        }
    }
    static async listShared(req, res) {
        try {
            const includeAll = req.query.includeAll === 'true';
            const data = await rubric_service_1.RubricService.listSharedRubrics({ includeAll });
            return res.status(200).json({ success: true, data });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to list shared rubrics' });
        }
    }
    static async getAuditBreakdown(req, res) {
        try {
            const data = await rubric_service_1.RubricService.getRubricsAuditBreakdown();
            return res.status(200).json({ success: true, data });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to get rubrics audit breakdown' });
        }
    }
    static async assignShared(req, res) {
        try {
            const { id } = req.params;
            const { iteration } = req.body;
            const result = await rubric_service_1.RubricService.assignSharedRubric(id, iteration, req.user);
            return res.status(200).json(result);
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to assign shared rubric' });
        }
    }
    static async getShared(req, res) {
        try {
            const { id } = req.params;
            const data = await rubric_service_1.RubricService.getSharedRubric(id);
            return res.status(200).json({ success: true, data });
        }
        catch (error) {
            return res.status(404).json({ success: false, error: error.message || 'Rubric not found' });
        }
    }
    static async saveShared(req, res) {
        try {
            const { id, label, description, version, status, criteria, isNewVersion, parentRubricId } = req.body;
            const data = await rubric_service_1.RubricService.saveSharedRubric({
                id,
                label,
                description,
                version,
                status,
                criteria,
                isNewVersion: Boolean(isNewVersion),
                parentRubricId,
            }, req.user);
            return res.status(200).json({
                success: true,
                message: `Successfully saved rubric "${data.customLabel}" (${data.version}).`,
                data,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to save shared rubric' });
        }
    }
    static async duplicateShared(req, res) {
        try {
            const { id } = req.params;
            const { newLabel } = req.body;
            const data = await rubric_service_1.RubricService.duplicateSharedRubric(id, newLabel, req.user);
            return res.status(201).json({
                success: true,
                message: `Successfully duplicated rubric into "${data.customLabel}".`,
                data,
            });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to duplicate rubric' });
        }
    }
    static async archiveDraft(req, res) {
        try {
            const { id } = req.params;
            const result = await rubric_service_1.RubricService.archiveDraftRubric(id, req.user);
            return res.status(200).json(result);
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to archive rubric draft' });
        }
    }
}
exports.RubricController = RubricController;
