import { Request, Response } from 'express';
import { QuestionService } from '../services/question.service';

export class QuestionController {
  static async list(req: Request, res: Response) {
    try {
      const role = req.user?.role || 'STUDENT';
      const includeInactive = role === 'ADMIN' && req.query.activeOnly !== 'true';
      const includeArchived = role === 'ADMIN' && req.query.includeArchived === 'true';
      const testSet = typeof req.query.testSet === 'string' ? req.query.testSet : undefined;
      const searchQuery = typeof req.query.search === 'string' ? req.query.search : undefined;
      const approvalStatus = typeof req.query.status === 'string' ? req.query.status : undefined;

      const questions = await QuestionService.listQuestions({
        role,
        includeInactive,
        includeArchived,
        testSet,
        searchQuery,
        approvalStatus,
      });
      return res.status(200).json({ success: true, data: questions });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message || 'Failed to list questions' });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const role = req.user?.role || 'STUDENT';
      const question = await QuestionService.getQuestionById(req.params.id, role);
      return res.status(200).json({ success: true, data: question });
    } catch (error: any) {
      return res.status(404).json({ success: false, error: error.message || 'Question not found' });
    }
  }

  static async create(req: Request, res: Response) {
    try {
      const {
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
        caseCitations,
        statutoryElements,
        relevantProvisions,
        conceptVariations,
        approvalStatus,
        testSet,
        orderIndex,
        isActive,
        isArchived,
        isDemo,
      } = req.body;

      if (!code || !title || !scenario) {
        return res.status(400).json({
          success: false,
          error: 'Code, title, and scenario are required',
        });
      }

      const created = await QuestionService.createQuestion(
        {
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
        },
        req.user
      );

      return res.status(201).json({ success: true, data: created });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to create question' });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const updated = await QuestionService.updateQuestion(req.params.id, req.body, req.user);
      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to update question' });
    }
  }

  static async duplicate(req: Request, res: Response) {
    try {
      const { customCode, customTitle, targetTestSet } = req.body;
      const duplicated = await QuestionService.duplicateQuestion(
        req.params.id,
        customCode,
        customTitle,
        targetTestSet,
        req.user
      );
      return res.status(201).json({ success: true, data: duplicated });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to duplicate question' });
    }
  }

  static async assignToTest(req: Request, res: Response) {
    try {
      const { testSet, orderIndex } = req.body;
      if (!testSet) {
        return res.status(400).json({ success: false, error: 'Target testSet is required (TEST_1, TEST_2, or TEST_3)' });
      }
      const updated = await QuestionService.assignToTest(req.params.id, testSet, orderIndex, req.user);
      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to assign question to test' });
    }
  }

  static async removeFromTest(req: Request, res: Response) {
    try {
      const updated = await QuestionService.removeFromTest(req.params.id, req.user);
      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to remove question from test' });
    }
  }

  static async archive(req: Request, res: Response) {
    try {
      const isArchived = req.body.isArchived !== false;
      const updated = await QuestionService.archiveQuestion(req.params.id, isArchived, req.user);
      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to archive question' });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const result = await QuestionService.deleteQuestion(req.params.id, req.user);
      return res.status(200).json(result);
    } catch (error: any) {
      return res.status(400).json({ success: false, error: error.message || 'Failed to delete question' });
    }
  }
}
