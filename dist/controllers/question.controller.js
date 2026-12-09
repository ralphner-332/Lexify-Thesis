"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuestionController = void 0;
const question_service_1 = require("../services/question.service");
class QuestionController {
    static async list(req, res) {
        try {
            const role = req.user?.role || 'STUDENT';
            const includeInactive = role === 'ADMIN' && req.query.activeOnly !== 'true';
            const includeArchived = role === 'ADMIN' && req.query.includeArchived === 'true';
            const testSet = typeof req.query.testSet === 'string' ? req.query.testSet : undefined;
            const searchQuery = typeof req.query.search === 'string' ? req.query.search : undefined;
            const approvalStatus = typeof req.query.status === 'string' ? req.query.status : undefined;
            const questions = await question_service_1.QuestionService.listQuestions({
                role,
                includeInactive,
                includeArchived,
                testSet,
                searchQuery,
                approvalStatus,
            });
            return res.status(200).json({ success: true, data: questions });
        }
        catch (error) {
            return res.status(500).json({ success: false, error: error.message || 'Failed to list questions' });
        }
    }
    static async getById(req, res) {
        try {
            const role = req.user?.role || 'STUDENT';
            const question = await question_service_1.QuestionService.getQuestionById(req.params.id, role);
            return res.status(200).json({ success: true, data: question });
        }
        catch (error) {
            return res.status(404).json({ success: false, error: error.message || 'Question not found' });
        }
    }
    static async create(req, res) {
        try {
            const { code, title, scenario, modelAnswer, subject, topic, answerComponent, ruleComponent, applicationComponent, conclusionComponent, caseCitations, statutoryElements, relevantProvisions, conceptVariations, approvalStatus, testSet, orderIndex, isActive, isArchived, isDemo, } = req.body;
            if (!code || !title || !scenario) {
                return res.status(400).json({
                    success: false,
                    error: 'Code, title, and scenario are required',
                });
            }
            const created = await question_service_1.QuestionService.createQuestion({
                code,
                title,
                scenario,
                modelAnswer,
                subject,
                topic,
                answerComponent,
                ruleComponent,
                applicationComponent,
                conclusionComponent,
                caseCitations: caseCitations || [],
                statutoryElements: statutoryElements || [],
                relevantProvisions: relevantProvisions || [],
                conceptVariations: conceptVariations || [],
                approvalStatus: approvalStatus || 'APPROVED',
                testSet: testSet === 'UNASSIGNED' ? null : testSet,
                orderIndex,
                isActive,
                isArchived,
                isDemo,
            }, req.user);
            return res.status(201).json({ success: true, data: created });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to create question' });
        }
    }
    static async update(req, res) {
        try {
            const updated = await question_service_1.QuestionService.updateQuestion(req.params.id, req.body, req.user);
            return res.status(200).json({ success: true, data: updated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to update question' });
        }
    }
    static async duplicate(req, res) {
        try {
            const { customCode, customTitle, targetTestSet } = req.body;
            const duplicated = await question_service_1.QuestionService.duplicateQuestion(req.params.id, customCode, customTitle, targetTestSet, req.user);
            return res.status(201).json({ success: true, data: duplicated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to duplicate question' });
        }
    }
    static async assignToTest(req, res) {
        try {
            const { testSet, orderIndex } = req.body;
            if (!testSet) {
                return res.status(400).json({ success: false, error: 'Target testSet is required (TEST_1, TEST_2, or TEST_3)' });
            }
            const updated = await question_service_1.QuestionService.assignToTest(req.params.id, testSet, orderIndex, req.user);
            return res.status(200).json({ success: true, data: updated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to assign question to test' });
        }
    }
    static async removeFromTest(req, res) {
        try {
            const updated = await question_service_1.QuestionService.removeFromTest(req.params.id, req.user);
            return res.status(200).json({ success: true, data: updated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to remove question from test' });
        }
    }
    static async archive(req, res) {
        try {
            const isArchived = req.body.isArchived !== false;
            const updated = await question_service_1.QuestionService.archiveQuestion(req.params.id, isArchived, req.user);
            return res.status(200).json({ success: true, data: updated });
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to archive question' });
        }
    }
    static async delete(req, res) {
        try {
            const result = await question_service_1.QuestionService.deleteQuestion(req.params.id, req.user);
            return res.status(200).json(result);
        }
        catch (error) {
            return res.status(400).json({ success: false, error: error.message || 'Failed to delete question' });
        }
    }
}
exports.QuestionController = QuestionController;
