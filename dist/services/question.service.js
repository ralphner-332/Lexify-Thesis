"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuestionService = void 0;
const prisma_1 = require("../lib/prisma");
const question_dto_1 = require("../dto/question.dto");
const audit_service_1 = require("./audit.service");
class QuestionService {
    static async listQuestions(roleOrOptions, includeInactive = true, testSet) {
        let options = {};
        if (typeof roleOrOptions === 'string') {
            options = {
                role: roleOrOptions,
                includeInactive,
                testSet,
            };
        }
        else if (roleOrOptions) {
            options = roleOrOptions;
        }
        const where = {};
        if (!options.includeInactive || options.role === 'STUDENT') {
            where.isActive = true;
            where.isArchived = false;
        }
        if (!options.includeArchived && options.role !== 'ADMIN') {
            where.isArchived = false;
        }
        if (options.testSet) {
            if (options.testSet === 'UNASSIGNED') {
                where.testSet = null;
            }
            else if (options.testSet !== 'ALL') {
                where.testSet = options.testSet;
            }
        }
        if (options.approvalStatus && options.approvalStatus !== 'ALL') {
            where.approvalStatus = options.approvalStatus;
        }
        if (options.searchQuery && options.searchQuery.trim().length > 0) {
            const q = options.searchQuery.trim();
            where.OR = [
                { code: { contains: q } },
                { title: { contains: q } },
                { scenario: { contains: q } },
                { topic: { contains: q } },
                { subject: { contains: q } },
            ];
        }
        const questions = await prisma_1.prisma.question.findMany({
            where,
            orderBy: [
                { testSet: 'asc' },
                { orderIndex: 'asc' },
                { createdAt: 'desc' },
            ],
        });
        // If admin, attach evaluation usage counts
        if (options.role === 'ADMIN') {
            const questionIds = questions.map((q) => q.id);
            // Total evaluation records in DB (including preliminary calibration, demo, and superseded)
            const evalCounts = await prisma_1.prisma.evaluation.groupBy({
                by: ['questionId'],
                where: { questionId: { in: questionIds } },
                _count: true,
            });
            const countMap = new Map();
            evalCounts.forEach((c) => countMap.set(c.questionId, c._count));
            // Active official research evaluations (V1, V2, V3: 7 students x 3 models x 3 iterations = 63)
            const officialCounts = await prisma_1.prisma.evaluation.groupBy({
                by: ['questionId'],
                where: {
                    questionId: { in: questionIds },
                    isDemo: false,
                    regrades: { none: {} },
                    sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
                    OR: [
                        { datasetType: 'OFFICIAL_STUDENT_RETEST' },
                        { researchVersion: 'V2', datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] } },
                        { researchVersion: 'V3', datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] } },
                    ],
                },
                _count: true,
            });
            const officialCountMap = new Map();
            officialCounts.forEach((c) => officialCountMap.set(c.questionId, c._count));
            return questions.map((q) => question_dto_1.QuestionDTO.toAdminDTO({
                ...q,
                usageCount: countMap.get(q.id) || 0,
                officialCount: officialCountMap.get(q.id) || 0,
            }));
        }
        return questions.map((q) => question_dto_1.QuestionDTO.serializeByRole(q, options.role));
    }
    static async getQuestionById(id, role) {
        const question = await prisma_1.prisma.question.findUnique({
            where: { id },
        });
        if (!question) {
            throw new Error('Question not found');
        }
        if (role === 'ADMIN') {
            const usageCount = await prisma_1.prisma.evaluation.count({
                where: { questionId: id },
            });
            const officialCount = await prisma_1.prisma.evaluation.count({
                where: {
                    questionId: id,
                    isDemo: false,
                    regrades: { none: {} },
                    sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
                    OR: [
                        { datasetType: 'OFFICIAL_STUDENT_RETEST' },
                        { researchVersion: 'V2', datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] } },
                        { researchVersion: 'V3', datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] } },
                    ],
                },
            });
            return question_dto_1.QuestionDTO.toAdminDTO({
                ...question,
                usageCount,
                officialCount,
            });
        }
        return question_dto_1.QuestionDTO.serializeByRole(question, role);
    }
    static async createQuestion(input, user) {
        const existing = await prisma_1.prisma.question.findUnique({
            where: { code: input.code.trim().toUpperCase() },
        });
        if (existing) {
            throw new Error(`Question with code ${input.code} already exists`);
        }
        // Auto-assemble modelAnswer from ARAC components if needed
        let modelAnswer = (input.modelAnswer || '').trim();
        if (!modelAnswer && (input.answerComponent || input.ruleComponent || input.applicationComponent || input.conclusionComponent)) {
            modelAnswer = [
                input.answerComponent ? `ANSWER: ${input.answerComponent.trim()}` : '',
                input.ruleComponent ? `RULE: ${input.ruleComponent.trim()}` : '',
                input.applicationComponent ? `APPLICATION: ${input.applicationComponent.trim()}` : '',
                input.conclusionComponent ? `CONCLUSION: ${input.conclusionComponent.trim()}` : '',
            ]
                .filter(Boolean)
                .join('\n\n');
        }
        // Allow testSet to be null or an active test
        const cleanTestSet = input.testSet && input.testSet !== 'UNASSIGNED' ? input.testSet : null;
        const created = await prisma_1.prisma.question.create({
            data: {
                code: input.code.trim().toUpperCase(),
                title: input.title.trim(),
                scenario: input.scenario.trim(),
                modelAnswer,
                subject: input.subject?.trim() || 'Philippine Partnership Law',
                topic: input.topic?.trim() || 'Partnership',
                answerComponent: input.answerComponent?.trim() || '',
                ruleComponent: input.ruleComponent?.trim() || '',
                applicationComponent: input.applicationComponent?.trim() || '',
                conclusionComponent: input.conclusionComponent?.trim() || '',
                caseCitations: JSON.stringify(input.caseCitations || []),
                statutoryElements: JSON.stringify(input.statutoryElements || []),
                relevantProvisions: JSON.stringify(input.relevantProvisions || []),
                conceptVariations: JSON.stringify(input.conceptVariations || []),
                approvalStatus: input.approvalStatus || 'APPROVED',
                testSet: cleanTestSet,
                orderIndex: input.orderIndex ?? 0,
                isActive: input.isActive ?? true,
                isArchived: input.isArchived ?? false,
                isDemo: input.isDemo ?? false,
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'CREATE_QUESTION',
            entityType: 'QUESTION',
            entityId: created.id,
            details: { code: created.code, title: created.title, testSet: created.testSet },
            isDemo: created.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO({ ...created, usageCount: 0 });
    }
    static async updateQuestion(id, input, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Question not found');
        }
        // Immutability Protection: Check if question is used in submitted evaluations
        const usageCount = await prisma_1.prisma.evaluation.count({
            where: { questionId: id },
        });
        // If used, forbid core substantive edits (scenario, elements, model answer) without creating a revision
        const isSubstantiveChange = (input.scenario !== undefined && input.scenario.trim() !== existing.scenario.trim()) ||
            (input.modelAnswer !== undefined && input.modelAnswer.trim() !== existing.modelAnswer.trim());
        if (usageCount > 0 && isSubstantiveChange) {
            throw new Error(`Question ${existing.code} has ${usageCount} historical evaluations attached and cannot be modified in-place to protect academic research data integrity. Please duplicate this question to create a new revision instead.`);
        }
        const data = {};
        if (input.code !== undefined)
            data.code = input.code.trim().toUpperCase();
        if (input.title !== undefined)
            data.title = input.title.trim();
        if (input.scenario !== undefined)
            data.scenario = input.scenario.trim();
        if (input.modelAnswer !== undefined)
            data.modelAnswer = input.modelAnswer.trim();
        if (input.subject !== undefined)
            data.subject = input.subject.trim();
        if (input.topic !== undefined)
            data.topic = input.topic.trim();
        if (input.answerComponent !== undefined)
            data.answerComponent = input.answerComponent.trim();
        if (input.ruleComponent !== undefined)
            data.ruleComponent = input.ruleComponent.trim();
        if (input.applicationComponent !== undefined)
            data.applicationComponent = input.applicationComponent.trim();
        if (input.conclusionComponent !== undefined)
            data.conclusionComponent = input.conclusionComponent.trim();
        if (input.caseCitations !== undefined)
            data.caseCitations = JSON.stringify(input.caseCitations);
        if (input.statutoryElements !== undefined)
            data.statutoryElements = JSON.stringify(input.statutoryElements);
        if (input.relevantProvisions !== undefined)
            data.relevantProvisions = JSON.stringify(input.relevantProvisions);
        if (input.conceptVariations !== undefined)
            data.conceptVariations = JSON.stringify(input.conceptVariations);
        if (input.approvalStatus !== undefined)
            data.approvalStatus = input.approvalStatus;
        if (input.testSet !== undefined) {
            data.testSet = input.testSet === 'UNASSIGNED' ? null : input.testSet;
        }
        if (input.orderIndex !== undefined)
            data.orderIndex = input.orderIndex;
        if (input.isActive !== undefined)
            data.isActive = input.isActive;
        if (input.isArchived !== undefined)
            data.isArchived = input.isArchived;
        if (input.isDemo !== undefined)
            data.isDemo = input.isDemo;
        const updated = await prisma_1.prisma.question.update({
            where: { id },
            data,
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'UPDATE_QUESTION',
            entityType: 'QUESTION',
            entityId: updated.id,
            details: { code: updated.code, changes: Object.keys(data) },
            isDemo: updated.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO({ ...updated, usageCount });
    }
    static async duplicateQuestion(id, customCode, customTitle, targetTestSet, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Original question not found');
        }
        // Generate unique code if not provided
        let newCode = customCode?.trim().toUpperCase();
        if (!newCode) {
            let suffix = 1;
            let candidate = `${existing.code}-REV`;
            while (await prisma_1.prisma.question.findUnique({ where: { code: candidate } })) {
                suffix++;
                candidate = `${existing.code}-REV${suffix}`;
            }
            newCode = candidate;
        }
        const newTitle = customTitle?.trim() || `${existing.title} (Revision)`;
        const newTestSet = targetTestSet !== undefined ? (targetTestSet === 'UNASSIGNED' ? null : targetTestSet) : null;
        const duplicated = await prisma_1.prisma.question.create({
            data: {
                code: newCode,
                title: newTitle,
                scenario: existing.scenario,
                modelAnswer: existing.modelAnswer,
                subject: existing.subject,
                topic: existing.topic,
                answerComponent: existing.answerComponent,
                ruleComponent: existing.ruleComponent,
                applicationComponent: existing.applicationComponent,
                conclusionComponent: existing.conclusionComponent,
                caseCitations: existing.caseCitations,
                statutoryElements: existing.statutoryElements,
                relevantProvisions: existing.relevantProvisions,
                conceptVariations: existing.conceptVariations,
                approvalStatus: 'DRAFT',
                testSet: newTestSet,
                orderIndex: 0,
                isActive: true,
                isArchived: false,
                isDemo: existing.isDemo,
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'DUPLICATE_QUESTION',
            entityType: 'QUESTION',
            entityId: duplicated.id,
            details: { originalId: id, originalCode: existing.code, newCode: duplicated.code },
            isDemo: duplicated.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO({ ...duplicated, usageCount: 0 });
    }
    static async assignToTest(id, testSet, orderIndex, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Question not found');
        }
        if (!['TEST_1', 'TEST_2', 'TEST_3'].includes(testSet)) {
            throw new Error(`Invalid test set: ${testSet}. Active test sets are TEST_1, TEST_2, and TEST_3.`);
        }
        // Determine orderIndex if not given: max orderIndex in that testSet + 1
        let assignedOrder = orderIndex;
        if (assignedOrder === undefined) {
            const maxOrder = await prisma_1.prisma.question.aggregate({
                where: { testSet },
                _max: { orderIndex: true },
            });
            assignedOrder = (maxOrder._max.orderIndex || 0) + 1;
        }
        const updated = await prisma_1.prisma.question.update({
            where: { id },
            data: {
                testSet,
                orderIndex: assignedOrder,
                isActive: true,
                isArchived: false,
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'ASSIGN_QUESTION_TO_TEST',
            entityType: 'QUESTION',
            entityId: id,
            details: { code: existing.code, testSet, orderIndex: assignedOrder },
            isDemo: existing.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO(updated);
    }
    static async removeFromTest(id, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Question not found');
        }
        const updated = await prisma_1.prisma.question.update({
            where: { id },
            data: {
                testSet: null,
                orderIndex: 0,
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'REMOVE_QUESTION_FROM_TEST',
            entityType: 'QUESTION',
            entityId: id,
            details: { code: existing.code, previousTestSet: existing.testSet },
            isDemo: existing.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO(updated);
    }
    static async archiveQuestion(id, isArchived = true, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Question not found');
        }
        const updated = await prisma_1.prisma.question.update({
            where: { id },
            data: {
                isArchived,
                isActive: !isArchived,
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: isArchived ? 'ARCHIVE_QUESTION' : 'UNARCHIVE_QUESTION',
            entityType: 'QUESTION',
            entityId: id,
            details: { code: existing.code, isArchived },
            isDemo: existing.isDemo,
        });
        return question_dto_1.QuestionDTO.toAdminDTO(updated);
    }
    static async deleteQuestion(id, user) {
        const existing = await prisma_1.prisma.question.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Question not found');
        }
        // Immutability Protection: Cannot delete if attached to historical evaluations
        const usageCount = await prisma_1.prisma.evaluation.count({
            where: { questionId: id },
        });
        if (usageCount > 0) {
            throw new Error(`Question ${existing.code} cannot be deleted because it is referenced by ${usageCount} historical evaluations. You may archive it instead to preserve academic research audit trails.`);
        }
        await prisma_1.prisma.question.delete({ where: { id } });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'DELETE_QUESTION',
            entityType: 'QUESTION',
            entityId: id,
            details: { code: existing.code, title: existing.title },
            isDemo: existing.isDemo,
        });
        return { success: true, message: `Question ${existing.code} deleted successfully` };
    }
}
exports.QuestionService = QuestionService;
