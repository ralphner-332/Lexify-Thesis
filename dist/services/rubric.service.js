"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RubricService = void 0;
exports.computeRubricConfigHash = computeRubricConfigHash;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../lib/prisma");
const audit_service_1 = require("./audit.service");
const scoring_1 = require("../utils/scoring");
function computeRubricConfigHash(data) {
    const normalized = {
        name: data.name.trim(),
        targetModel: data.targetModel || 'ALL',
        targetIteration: data.targetIteration || 'V1',
        criteria: (data.criteria || []).map((c) => ({
            name: c.name.trim().toLowerCase(),
            weightPercent: Number(c.weightPercent),
            description: (c.description || '').trim(),
            detailedInstructions: (c.detailedInstructions || '').trim(),
            fullCreditReq: (c.fullCreditReq || '').trim(),
            partialCreditReq: (c.partialCreditReq || '').trim(),
            zeroCreditCond: (c.zeroCreditCond || '').trim(),
            acceptableExamples: (c.acceptableExamples || '').trim(),
            incorrectExamples: (c.incorrectExamples || '').trim(),
        })).sort((a, b) => a.name.localeCompare(b.name)),
    };
    return crypto_1.default.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}
class RubricService {
    /**
     * Applies approved display correction for locked baseline configurations
     * while strictly preserving database immutability and historical record hashes.
     */
    static applyApprovedDisplayCorrection(rubric) {
        if (!rubric)
            return null;
        if (rubric.id === 'default-criminal-law-rubric' ||
            rubric.name === 'Criminal Law I & Partnership Law Baseline Rubric' ||
            rubric.name === 'Attorney Controlling Criminal Law I Grading Matrix') {
            return {
                ...rubric,
                name: 'Philippine Partnership Law Baseline Rubric',
                description: 'Official baseline grading rubric for evaluating student responses to Philippine Partnership Law questions under Republic Act No. 386, the Civil Code of the Philippines. Uses five criteria: Form (15%), Answer (15%), Rule (30%), Application (30%), and Conclusion (10%).',
                historicalName: rubric.name,
            };
        }
        return rubric;
    }
    static async listRubrics(filters) {
        const where = {};
        if (filters?.model && filters.model !== 'ALL_MODELS') {
            where.targetModel = filters.model;
        }
        if (filters?.iteration && filters.iteration !== 'ALL_ITERATIONS') {
            where.targetIteration = filters.iteration;
        }
        if (filters?.status && filters.status !== 'ALL_STATUSES') {
            where.status = filters.status;
        }
        if (filters?.comparisonMode) {
            where.comparisonMode = filters.comparisonMode;
        }
        const rubrics = await prisma_1.prisma.rubric.findMany({
            where,
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
            orderBy: [{ targetIteration: 'asc' }, { createdAt: 'desc' }],
        });
        return rubrics.map((r) => this.applyApprovedDisplayCorrection(r));
    }
    static async getRubricById(id) {
        const rubric = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
        });
        if (!rubric) {
            throw new Error(`Rubric with ID "${id}" not found`);
        }
        return this.applyApprovedDisplayCorrection(rubric);
    }
    static async getDefaultRubric() {
        let rubric = await prisma_1.prisma.rubric.findFirst({
            where: { isDefault: true },
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
        });
        if (!rubric) {
            rubric = await prisma_1.prisma.rubric.findUnique({
                where: { id: 'default-criminal-law-rubric' },
                include: {
                    criteria: {
                        orderBy: { orderIndex: 'asc' },
                    },
                    _count: {
                        select: { evaluations: true },
                    },
                },
            });
        }
        if (!rubric) {
            rubric = await prisma_1.prisma.rubric.findFirst({
                where: { isActive: true },
                include: {
                    criteria: {
                        orderBy: { orderIndex: 'asc' },
                    },
                    _count: {
                        select: { evaluations: true },
                    },
                },
            });
        }
        if (!rubric) {
            rubric = await prisma_1.prisma.rubric.findFirst({
                include: {
                    criteria: {
                        orderBy: { orderIndex: 'asc' },
                    },
                    _count: {
                        select: { evaluations: true },
                    },
                },
            });
        }
        return this.applyApprovedDisplayCorrection(rubric);
    }
    static async getActiveRubric() {
        return this.getDefaultRubric();
    }
    /**
     * Resolves the exact rubric assigned for a given AI model and iteration tag.
     * Order of precedence:
     * 1. Active or Approved model-specific rubric (targetModel matches modelSlot/exactModelId and targetIteration matches)
     * 2. Active or Approved shared rubric (targetModel === 'ALL' and targetIteration matches)
     * 3. Fallback to default/baseline ONLY if NOT an official research evaluation.
     * Rejects ambiguous or missing assignments before inference during official evaluations.
     */
    static async getRubricForModelAndIteration(modelSlot, iterationTag = 'V1', options) {
        const slotNorm = (modelSlot || '').toUpperCase().trim();
        const iterNorm = (iterationTag || 'V1').toUpperCase().trim();
        const exactIdNorm = (options?.exactModelId || '').toLowerCase().trim();
        // -1. If an explicit shared rubric ID is provided for the evaluation, resolve it directly
        if (options?.rubricId) {
            const explicitRubric = await prisma_1.prisma.rubric.findUnique({
                where: { id: options.rubricId },
                include: {
                    criteria: { orderBy: { orderIndex: 'asc' } },
                    _count: { select: { evaluations: true } },
                },
            });
            if (!explicitRubric) {
                throw new Error(`Pre-inference validation failure: Selected shared rubric with ID "${options.rubricId}" not found or invalid.`);
            }
            if (options?.isOfficial && explicitRubric.status === 'DRAFT') {
                throw new Error(`Pre-inference validation failure: Selected shared rubric "${explicitRubric.name}" is in DRAFT status. Official evaluations require an APPROVED or LOCKED rubric.`);
            }
            return this.applyApprovedDisplayCorrection(explicitRubric);
        }
        // 0. Check explicit RubricAssignment for (iterNorm, slotNorm)
        const assignment = await prisma_1.prisma.rubricAssignment.findUnique({
            where: {
                iterationTag_modelSlot: {
                    iterationTag: iterNorm,
                    modelSlot: slotNorm,
                },
            },
            include: {
                rubric: {
                    include: {
                        criteria: { orderBy: { orderIndex: 'asc' } },
                        _count: { select: { evaluations: true } },
                    },
                },
            },
        });
        if (assignment?.rubric) {
            if (options?.isOfficial && assignment.rubric.status === 'DRAFT') {
                throw new Error(`Pre-inference validation failure: Assigned rubric "${assignment.rubric.name}" for Model "${slotNorm}" in Iteration "${iterNorm}" is in DRAFT status. Official evaluations require an APPROVED or LOCKED rubric.`);
            }
            return this.applyApprovedDisplayCorrection(assignment.rubric);
        }
        // 1. Check model-specific active/approved rubric
        const modelSpecific = await prisma_1.prisma.rubric.findFirst({
            where: {
                targetIteration: iterNorm,
                status: { in: ['ACTIVE', 'APPROVED', 'LOCKED'] },
                isActive: true,
                OR: [
                    { targetModel: slotNorm },
                    ...(exactIdNorm ? [{ targetModel: exactIdNorm }] : []),
                ],
            },
            include: {
                criteria: { orderBy: { orderIndex: 'asc' } },
                _count: { select: { evaluations: true } },
            },
        });
        if (modelSpecific) {
            return this.applyApprovedDisplayCorrection(modelSpecific);
        }
        // 2. Check approved/active shared rubric for this iteration
        const sharedIterationRubric = await prisma_1.prisma.rubric.findFirst({
            where: {
                targetIteration: iterNorm,
                targetModel: 'ALL',
                status: { in: ['ACTIVE', 'APPROVED', 'LOCKED'] },
                isActive: true,
            },
            include: {
                criteria: { orderBy: { orderIndex: 'asc' } },
                _count: { select: { evaluations: true } },
            },
        });
        if (sharedIterationRubric) {
            return this.applyApprovedDisplayCorrection(sharedIterationRubric);
        }
        // 3. For official research iterations, reject ambiguous or missing assignments
        if (options?.isOfficial) {
            throw new Error(`Pre-inference validation failure: Official evaluation iteration requires an APPROVED, ACTIVE, or LOCKED rubric assignment for Model "${modelSlot}" in Iteration "${iterNorm}". Falling back to default rubrics is strictly prohibited during official research evaluations.`);
        }
        // 4. In preliminary testing mode, check for model-specific draft configuration
        const draftModelSpecific = await prisma_1.prisma.rubric.findFirst({
            where: {
                targetIteration: iterNorm,
                OR: [
                    { targetModel: slotNorm },
                    ...(exactIdNorm ? [{ targetModel: exactIdNorm }] : []),
                ],
            },
            orderBy: { createdAt: 'desc' },
            include: {
                criteria: { orderBy: { orderIndex: 'asc' } },
                _count: { select: { evaluations: true } },
            },
        });
        if (draftModelSpecific) {
            return this.applyApprovedDisplayCorrection(draftModelSpecific);
        }
        // 5. Check shared draft rubric for this iteration
        const draftShared = await prisma_1.prisma.rubric.findFirst({
            where: {
                targetIteration: iterNorm,
                targetModel: 'ALL',
            },
            orderBy: { createdAt: 'desc' },
            include: {
                criteria: { orderBy: { orderIndex: 'asc' } },
                _count: { select: { evaluations: true } },
            },
        });
        if (draftShared) {
            return this.applyApprovedDisplayCorrection(draftShared);
        }
        // 6. Preliminary testing fallback: Active default rubric or baseline
        const fallback = await this.getDefaultRubric();
        if (!fallback) {
            throw new Error(`No rubric configuration available for model ${modelSlot} in iteration ${iterNorm}`);
        }
        return this.applyApprovedDisplayCorrection(fallback);
    }
    static async setActiveRubric(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: true },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        // Validate weights before activation
        const weightMap = {};
        existing.criteria.forEach((c) => {
            weightMap[c.name.toLowerCase()] = c.weightPercent;
        });
        const validation = (0, scoring_1.validateRubricWeights)(weightMap);
        if (!validation.isValid) {
            throw new Error(`Cannot activate rubric: ${validation.errors.join('; ')}`);
        }
        // Deactivate previous active rubric for same targetModel and targetIteration
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.rubric.updateMany({
                where: {
                    targetModel: existing.targetModel,
                    targetIteration: existing.targetIteration,
                    isActive: true,
                },
                data: { isActive: false },
            }),
            prisma_1.prisma.rubric.update({
                where: { id },
                data: {
                    isActive: true,
                    status: existing.status === 'DRAFT' ? 'ACTIVE' : existing.status,
                },
            }),
        ]);
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'SET_ACTIVE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: {
                name: existing.name,
                targetModel: existing.targetModel,
                targetIteration: existing.targetIteration,
            },
            isDemo: existing.isDemo,
        });
        return this.getRubricById(id);
    }
    static async submitForReview(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: true },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        if (existing.isLocked) {
            throw new Error(`Rubric "${existing.name}" is locked and cannot be modified.`);
        }
        const updated = await prisma_1.prisma.rubric.update({
            where: { id },
            data: { status: 'REVIEW' },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'SUBMIT_RUBRIC_FOR_REVIEW',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name, version: existing.version },
            isDemo: existing.isDemo,
        });
        return updated;
    }
    static async setResearchApproval(id, isApproved, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        const updated = await prisma_1.prisma.rubric.update({
            where: { id },
            data: { isResearchApproved: isApproved },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: isApproved ? 'APPROVE_RESEARCH_RUBRIC' : 'REVOKE_RESEARCH_RUBRIC_APPROVAL',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name, isResearchApproved: isApproved },
            isDemo: existing.isDemo,
        });
        return updated;
    }
    static async approveRubric(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: true },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        if (existing.isLocked) {
            throw new Error(`Rubric "${existing.name}" is locked and its approval state cannot be modified.`);
        }
        // Validate weights (must total exactly 100%)
        const validation = (0, scoring_1.validateRubricWeights)(existing.criteria.map((c) => ({ name: c.name, weightPercent: c.weightPercent })), { allowExperimental: true });
        if (!validation.isValid) {
            throw new Error(`Cannot approve rubric: ${validation.errors.join('; ')}`);
        }
        const updated = await prisma_1.prisma.rubric.update({
            where: { id },
            data: {
                status: 'APPROVED',
                isExperimental: Boolean(validation.isExperimental),
            },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'APPROVE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name, version: existing.version },
            isDemo: existing.isDemo,
        });
        return updated;
    }
    static async lockRubric(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: true },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        // Validate configuration before locking
        const weightMap = {};
        existing.criteria.forEach((c) => {
            weightMap[c.name.toLowerCase()] = c.weightPercent;
        });
        const validation = (0, scoring_1.validateRubricWeights)(weightMap);
        if (!validation.isValid) {
            throw new Error(`Cannot lock invalid rubric: ${validation.errors.join('; ')}`);
        }
        const updated = await prisma_1.prisma.rubric.update({
            where: { id },
            data: {
                isLocked: true,
                lockedAt: new Date(),
                status: 'LOCKED',
            },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'LOCK_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name, version: existing.version },
            isDemo: existing.isDemo,
        });
        return updated;
    }
    static async archiveRubric(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        if (existing.targetIteration === 'V1' && existing.isLocked) {
            throw new Error('Cannot archive the locked V1 baseline rubric.');
        }
        const updated = await prisma_1.prisma.rubric.update({
            where: { id },
            data: {
                status: 'ARCHIVED',
                isActive: false,
            },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'ARCHIVE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name },
            isDemo: existing.isDemo,
        });
        return updated;
    }
    static async duplicateRubric(id, options, user) {
        const opts = typeof options === 'string' ? { name: options } : options;
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: { orderBy: { orderIndex: 'asc' } } },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        const correctedExisting = this.applyApprovedDisplayCorrection(existing);
        const targetModel = opts?.targetModel || correctedExisting.targetModel;
        const targetIteration = opts?.targetIteration || correctedExisting.targetIteration;
        const defaultName = `${correctedExisting.name} (Copy for ${targetModel} ${targetIteration})`;
        const name = opts?.name?.trim() || defaultName;
        const version = opts?.version || `v${targetIteration.toLowerCase()}-draft-${Date.now().toString().slice(-4)}`;
        return this.createRubric({
            name,
            description: correctedExisting.description || '',
            scoringInstructions: correctedExisting.scoringInstructions || '',
            version,
            targetModel,
            targetIteration,
            status: 'DRAFT', // Always create new configurations as DRAFT
            parentRubricId: id,
            changeJustification: opts?.changeJustification || `Duplicated from rubric ${correctedExisting.name} (${correctedExisting.version || id})`,
            comparisonMode: opts?.comparisonMode || correctedExisting.comparisonMode || 'MODEL_SPECIFIC',
            isActive: false,
            isDefault: false,
            isDemo: correctedExisting.isDemo,
            criteria: existing.criteria.map((c) => ({
                name: c.name,
                description: c.description,
                weightPercent: c.weightPercent,
                maxPoints: c.maxPoints,
                orderIndex: c.orderIndex,
                detailedInstructions: c.detailedInstructions || '',
                fullCreditReq: c.fullCreditReq || '',
                partialCreditReq: c.partialCreditReq || '',
                zeroCreditCond: c.zeroCreditCond || '',
                acceptableVariations: c.acceptableVariations || '',
                examples: c.examples || '',
            })),
        }, user);
    }
    static async getRubricUsage(id) {
        const count = await prisma_1.prisma.evaluation.count({
            where: { rubricId: id },
        });
        return {
            rubricId: id,
            isUsedInSubmittedEvaluations: count > 0,
            evaluationCount: count,
        };
    }
    static async createRubric(input, user) {
        if (!input.criteria || input.criteria.length === 0) {
            throw new Error('Rubric must contain at least one criterion');
        }
        // Validate weights (all active criteria must total exactly 100%)
        const validation = (0, scoring_1.validateRubricWeights)(input.criteria, { allowExperimental: true, isOfficial: false });
        if (!validation.isValid) {
            throw new Error(`Invalid rubric configuration: ${validation.errors.join('; ')}`);
        }
        const targetModel = input.targetModel || 'ALL';
        const targetIteration = input.targetIteration || 'V1';
        const status = input.status || 'DRAFT'; // Initial status must be DRAFT
        const version = input.version || `v${targetIteration.toLowerCase()}-1.0`;
        const configHash = computeRubricConfigHash({
            name: input.name,
            targetModel,
            targetIteration,
            criteria: input.criteria,
        });
        // If marked active, unset other active rubrics for the same model & iteration
        if (input.isActive) {
            await prisma_1.prisma.rubric.updateMany({
                where: { targetModel, targetIteration, isActive: true },
                data: { isActive: false },
            });
        }
        const created = await prisma_1.prisma.rubric.create({
            data: {
                name: input.name.trim(),
                description: input.description.trim(),
                scoringInstructions: input.scoringInstructions?.trim() || '',
                version,
                targetModel,
                targetIteration,
                status,
                parentRubricId: input.parentRubricId || null,
                changeJustification: input.changeJustification?.trim() || null,
                configHash,
                comparisonMode: input.comparisonMode || (targetModel === 'ALL' ? 'BASELINE' : 'MODEL_SPECIFIC'),
                legalDomain: input.legalDomain?.trim() || 'Philippine Partnership Law',
                creator: input.creator?.trim() || user?.email || 'System Administrator',
                category: input.category || (targetModel === 'ALL' ? 'ADMIN_SHARED' : 'TEST_FIXTURE'),
                isExperimental: Boolean(validation.isExperimental || input.isExperimental),
                isResearchApproved: Boolean(input.isResearchApproved),
                isActive: input.isActive ?? false,
                isDefault: input.isDefault ?? false,
                isDemo: input.isDemo ?? true,
                criteria: {
                    create: input.criteria.map((c, idx) => ({
                        name: c.name.trim(),
                        description: c.description.trim(),
                        weightPercent: c.weightPercent,
                        maxPoints: c.maxPoints ?? c.weightPercent,
                        orderIndex: c.orderIndex ?? idx + 1,
                        detailedInstructions: c.detailedInstructions?.trim() || null,
                        fullCreditReq: c.fullCreditReq?.trim() || null,
                        partialCreditReq: c.partialCreditReq?.trim() || null,
                        zeroCreditCond: c.zeroCreditCond?.trim() || null,
                        acceptableVariations: c.acceptableVariations?.trim() || null,
                        examples: c.examples?.trim() || null,
                        acceptableExamples: c.acceptableExamples?.trim() || null,
                        incorrectExamples: c.incorrectExamples?.trim() || null,
                    })),
                },
            },
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'CREATE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: created.id,
            details: {
                name: created.name,
                targetModel: created.targetModel,
                targetIteration: created.targetIteration,
                isExperimental: created.isExperimental,
            },
            isDemo: created.isDemo,
        });
        // If targeted at a specific model slot and iteration, automatically associate assignment
        if (created.targetModel && created.targetModel !== 'ALL' && created.targetIteration) {
            await prisma_1.prisma.rubricAssignment.upsert({
                where: {
                    iterationTag_modelSlot: {
                        iterationTag: created.targetIteration,
                        modelSlot: created.targetModel,
                    },
                },
                create: {
                    iterationTag: created.targetIteration,
                    modelSlot: created.targetModel,
                    rubricId: created.id,
                    assignedBy: created.creator || 'System Administrator',
                },
                update: {
                    rubricId: created.id,
                    assignedBy: created.creator || 'System Administrator',
                },
            });
        }
        return created;
    }
    static async updateRubric(id, input, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: { criteria: true },
        });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        // IMMUTABILITY GUARD 1: Locked rubrics cannot be modified
        if (existing.isLocked) {
            throw new Error(`Rubric "${existing.name}" is locked (${existing.status}) and cannot be modified or edited. Please duplicate this rubric to create a new revision.`);
        }
        // IMMUTABILITY GUARD 2: V1 baseline cannot be modified
        if (existing.targetIteration === 'V1' && existing.isLocked) {
            throw new Error('The original V1 baseline rubric configuration is permanently locked to preserve empirical research integrity.');
        }
        // IMMUTABILITY GUARD 3: Historical evaluations guard
        const evalCount = await prisma_1.prisma.evaluation.count({ where: { rubricId: id } });
        if (evalCount > 0) {
            throw new Error(`This rubric has already been used in ${evalCount} submitted evaluation(s) and is locked to preserve historical evaluation integrity. Please create a new revision or duplicate this rubric.`);
        }
        // Validate weights if criteria are being updated
        let isExperimental = existing.isExperimental;
        if (input.criteria) {
            const validation = (0, scoring_1.validateRubricWeights)(input.criteria, { allowExperimental: true, isOfficial: false });
            if (!validation.isValid) {
                throw new Error(`Invalid rubric configuration: ${validation.errors.join('; ')}`);
            }
            isExperimental = Boolean(validation.isExperimental);
        }
        const targetModel = input.targetModel ?? existing.targetModel;
        const targetIteration = input.targetIteration ?? existing.targetIteration;
        if (input.isActive) {
            await prisma_1.prisma.rubric.updateMany({
                where: {
                    id: { not: id },
                    targetModel,
                    targetIteration,
                    isActive: true,
                },
                data: { isActive: false },
            });
        }
        // Recompute config hash if criteria or core metadata changed
        const criteriaForHash = input.criteria || existing.criteria;
        const configHash = computeRubricConfigHash({
            name: input.name ?? existing.name,
            targetModel,
            targetIteration,
            criteria: criteriaForHash,
        });
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            await tx.rubric.update({
                where: { id },
                data: {
                    name: input.name !== undefined ? input.name.trim() : undefined,
                    description: input.description !== undefined ? input.description.trim() : undefined,
                    scoringInstructions: input.scoringInstructions !== undefined ? input.scoringInstructions.trim() : undefined,
                    version: input.version !== undefined ? input.version.trim() : undefined,
                    targetModel,
                    targetIteration,
                    status: input.status !== undefined ? input.status : undefined,
                    changeJustification: input.changeJustification !== undefined ? input.changeJustification.trim() : undefined,
                    configHash,
                    comparisonMode: input.comparisonMode !== undefined ? input.comparisonMode : undefined,
                    legalDomain: input.legalDomain !== undefined ? input.legalDomain.trim() : undefined,
                    creator: input.creator !== undefined ? input.creator.trim() : undefined,
                    isExperimental: input.isExperimental !== undefined ? input.isExperimental : isExperimental,
                    isResearchApproved: input.isResearchApproved !== undefined ? input.isResearchApproved : undefined,
                    isActive: input.isActive !== undefined ? input.isActive : undefined,
                    isDefault: input.isDefault !== undefined ? input.isDefault : undefined,
                    isDemo: input.isDemo !== undefined ? input.isDemo : undefined,
                },
            });
            if (input.criteria) {
                await tx.rubricCriterion.deleteMany({ where: { rubricId: id } });
                await tx.rubricCriterion.createMany({
                    data: input.criteria.map((c, idx) => ({
                        rubricId: id,
                        name: c.name.trim(),
                        description: c.description.trim(),
                        weightPercent: c.weightPercent,
                        maxPoints: c.maxPoints ?? c.weightPercent,
                        orderIndex: c.orderIndex ?? idx + 1,
                        detailedInstructions: c.detailedInstructions?.trim() || null,
                        fullCreditReq: c.fullCreditReq?.trim() || null,
                        partialCreditReq: c.partialCreditReq?.trim() || null,
                        zeroCreditCond: c.zeroCreditCond?.trim() || null,
                        acceptableVariations: c.acceptableVariations?.trim() || null,
                        examples: c.examples?.trim() || null,
                        acceptableExamples: c.acceptableExamples?.trim() || null,
                        incorrectExamples: c.incorrectExamples?.trim() || null,
                    })),
                });
            }
            return tx.rubric.findUnique({
                where: { id },
                include: {
                    criteria: { orderBy: { orderIndex: 'asc' } },
                    _count: { select: { evaluations: true } },
                },
            });
        });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'UPDATE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: {
                name: updated?.name,
                targetModel: updated?.targetModel,
                targetIteration: updated?.targetIteration,
                version: updated?.version,
                status: updated?.status,
            },
            isDemo: updated?.isDemo,
        });
        return updated;
    }
    static async deleteRubric(id, user) {
        const existing = await prisma_1.prisma.rubric.findUnique({ where: { id } });
        if (!existing) {
            throw new Error('Rubric not found');
        }
        if (existing.isLocked || existing.targetIteration === 'V1') {
            throw new Error('Cannot delete a locked rubric or the V1 baseline configuration. The locked V1 baseline rubric cannot be deleted.');
        }
        const evalCount = await prisma_1.prisma.evaluation.count({ where: { rubricId: id } });
        if (evalCount > 0) {
            throw new Error(`Cannot delete rubric: It has been used in ${evalCount} historical evaluation(s) and must be preserved as immutable evidence.`);
        }
        await prisma_1.prisma.rubricAssignment.deleteMany({ where: { rubricId: id } });
        await prisma_1.prisma.rubric.delete({ where: { id } });
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'DELETE_RUBRIC',
            entityType: 'RUBRIC',
            entityId: id,
            details: { name: existing.name },
            isDemo: existing.isDemo,
        });
        return { success: true, message: `Rubric "${existing.name}" deleted successfully` };
    }
    /**
     * Compares two rubrics and returns differences in weights, criteria descriptions, and metadata.
     */
    static async compareRubrics(rubricId1, rubricId2) {
        const r1 = await this.getRubricById(rubricId1);
        const r2 = await this.getRubricById(rubricId2);
        const criteriaDiff = [];
        const allCriterionNames = Array.from(new Set([
            ...r1.criteria.map((c) => c.name.toLowerCase()),
            ...r2.criteria.map((c) => c.name.toLowerCase()),
        ]));
        for (const name of allCriterionNames) {
            const c1 = r1.criteria.find((c) => c.name.toLowerCase() === name);
            const c2 = r2.criteria.find((c) => c.name.toLowerCase() === name);
            const r1Weight = c1?.weightPercent ?? 0;
            const r2Weight = c2?.weightPercent ?? 0;
            const r1Desc = c1?.description || '';
            const r2Desc = c2?.description || '';
            const r1Inst = c1?.detailedInstructions || '';
            const r2Inst = c2?.detailedInstructions || '';
            criteriaDiff.push({
                criterion: c1?.name || c2?.name || name,
                r1Weight,
                r2Weight,
                weightDelta: Number((r2Weight - r1Weight).toFixed(2)),
                r1Description: r1Desc,
                r2Description: r2Desc,
                descriptionChanged: r1Desc !== r2Desc,
                r1DetailedInstructions: r1Inst,
                r2DetailedInstructions: r2Inst,
                instructionsChanged: r1Inst !== r2Inst,
            });
        }
        return {
            rubric1: {
                id: r1.id,
                name: r1.name,
                version: r1.version,
                targetModel: r1.targetModel,
                targetIteration: r1.targetIteration,
                status: r1.status,
                comparisonMode: r1.comparisonMode,
                configHash: r1.configHash,
            },
            rubric2: {
                id: r2.id,
                name: r2.name,
                version: r2.version,
                targetModel: r2.targetModel,
                targetIteration: r2.targetIteration,
                status: r2.status,
                comparisonMode: r2.comparisonMode,
                configHash: r2.configHash,
            },
            isIdentical: r1.configHash === r2.configHash,
            criteriaDiff,
        };
    }
    /**
     * Retrieves all rubric assignments grouped by iteration or filtered by iterationTag.
     */
    static async getAssignments(iterationTag) {
        const iterFilter = iterationTag && iterationTag !== 'ALL' ? iterationTag.toUpperCase().trim() : undefined;
        const where = iterFilter ? { iterationTag: iterFilter } : {};
        const assignments = await prisma_1.prisma.rubricAssignment.findMany({
            where,
            include: {
                rubric: {
                    include: {
                        criteria: { orderBy: { orderIndex: 'asc' } },
                        _count: { select: { evaluations: true } },
                    },
                },
            },
            orderBy: [{ iterationTag: 'asc' }, { modelSlot: 'asc' }],
        });
        return assignments.map((a) => ({
            ...a,
            rubric: this.applyApprovedDisplayCorrection(a.rubric),
        }));
    }
    /**
     * Assigns a rubric profile to a target model and iteration.
     * Enforces that only APPROVED, ACTIVE, or LOCKED rubrics can be assigned.
     */
    static async saveAssignment(data, user) {
        const iterNorm = (data.iterationTag || 'V1').toUpperCase().trim();
        const slotNorm = (data.modelSlot || 'MODEL_A').toUpperCase().trim();
        const rubric = await prisma_1.prisma.rubric.findUnique({
            where: { id: data.rubricId },
            include: { criteria: true },
        });
        if (!rubric) {
            throw new Error(`Rubric with ID "${data.rubricId}" not found`);
        }
        if (rubric.status === 'ARCHIVED') {
            throw new Error(`Cannot assign archived rubric "${rubric.name}".`);
        }
        // Task 4: Do not allow assigning unapproved draft rubrics for official iterations
        if (rubric.status === 'DRAFT') {
            throw new Error(`Cannot assign draft rubric "${rubric.name}". Rubrics must be APPROVED or LOCKED before assigning to an evaluation iteration.`);
        }
        // Task 2: Require explicit research approval for experimental rubrics in official iterations
        if (rubric.isExperimental && !rubric.isResearchApproved) {
            throw new Error(`Rubric "${rubric.name}" has experimental criteria/weights. Explicit research approval is required before assigning to official iterations.`);
        }
        const assigned = await prisma_1.prisma.rubricAssignment.upsert({
            where: {
                iterationTag_modelSlot: {
                    iterationTag: iterNorm,
                    modelSlot: slotNorm,
                },
            },
            update: {
                rubricId: data.rubricId,
                comparisonMode: data.comparisonMode || (rubric.targetModel === 'ALL' ? 'COMMON' : 'MODEL_SPECIFIC'),
                assignedBy: data.assignedBy || user?.email || 'System Administrator',
                notes: data.notes || '',
            },
            create: {
                iterationTag: iterNorm,
                modelSlot: slotNorm,
                rubricId: data.rubricId,
                comparisonMode: data.comparisonMode || (rubric.targetModel === 'ALL' ? 'COMMON' : 'MODEL_SPECIFIC'),
                assignedBy: data.assignedBy || user?.email || 'System Administrator',
                notes: data.notes || '',
            },
            include: {
                rubric: {
                    include: {
                        criteria: { orderBy: { orderIndex: 'asc' } },
                        _count: { select: { evaluations: true } },
                    },
                },
            },
        });
        // Update rubric status to ASSIGNED if currently APPROVED
        if (rubric.status === 'APPROVED') {
            await prisma_1.prisma.rubric.update({
                where: { id: rubric.id },
                data: { status: 'ASSIGNED' },
            });
        }
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'ASSIGN_RUBRIC',
            entityType: 'RUBRIC_ASSIGNMENT',
            entityId: assigned.id,
            details: {
                iterationTag: iterNorm,
                modelSlot: slotNorm,
                rubricId: rubric.id,
                rubricName: rubric.name,
                rubricVersion: rubric.version,
            },
            isDemo: rubric.isDemo,
        });
        return {
            ...assigned,
            rubric: this.applyApprovedDisplayCorrection(assigned.rubric),
        };
    }
    /**
     * Pre-inference validator: Verifies that all 3 models have valid, non-draft approved rubrics
     * assigned before an official evaluation run is permitted to execute.
     */
    static async validateEvaluationAssignments(iterationTag) {
        const iterNorm = (iterationTag || 'V1').toUpperCase().trim();
        const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
        const modelNames = {
            MODEL_A: 'Llama 3.2 3B',
            MODEL_B: 'Phi-4-mini 3.8B',
            MODEL_C: 'Gemma 2 2B',
        };
        const assignments = await prisma_1.prisma.rubricAssignment.findMany({
            where: { iterationTag: iterNorm },
            include: {
                rubric: {
                    include: {
                        criteria: { orderBy: { orderIndex: 'asc' } },
                    },
                },
            },
        });
        const assignmentMap = new Map(assignments.map((a) => [a.modelSlot, a]));
        const errors = [];
        const warnings = [];
        const modelStatuses = {};
        const assignedRubricIds = new Set();
        const assignedRubricVersions = new Map();
        for (const slot of models) {
            const assignment = assignmentMap.get(slot);
            if (!assignment) {
                errors.push(`Missing rubric assignment for ${modelNames[slot]} (${slot}) in Iteration ${iterNorm}`);
                modelStatuses[slot] = { slot, modelName: modelNames[slot], assigned: false, status: 'MISSING' };
                continue;
            }
            const r = assignment.rubric;
            assignedRubricIds.add(r.id);
            assignedRubricVersions.set(slot, r.version);
            if (r.status === 'DRAFT') {
                errors.push(`Assigned rubric "${r.name}" for ${modelNames[slot]} is a DRAFT. Official evaluation requires an APPROVED or LOCKED rubric.`);
            }
            if (r.status === 'ARCHIVED') {
                errors.push(`Assigned rubric "${r.name}" for ${modelNames[slot]} is ARCHIVED and cannot be used.`);
            }
            if (r.isExperimental && !r.isResearchApproved) {
                errors.push(`Assigned rubric "${r.name}" for ${modelNames[slot]} is experimental and lacks research approval.`);
            }
            modelStatuses[slot] = {
                slot,
                modelName: modelNames[slot],
                assigned: true,
                rubricId: r.id,
                rubricName: r.name,
                rubricVersion: r.version,
                rubricStatus: r.status,
                isExperimental: r.isExperimental,
                configHash: r.configHash,
            };
        }
        // Comparison Mode Detection (Task 8)
        const isCommonRubric = assignedRubricIds.size === 1;
        const comparisonMode = isCommonRubric ? 'COMMON_RUBRIC_COMPARISON' : 'MODEL_SPECIFIC_RUBRIC_COMPARISON';
        if (!isCommonRubric) {
            warnings.push('Fair Comparison Notice: Models are assigned different rubric profiles/versions. Results represent model-specific rubric evaluations and must not be presented as controlled model-only comparisons.');
        }
        return {
            isValid: errors.length === 0,
            iterationTag: iterNorm,
            comparisonMode,
            isCommonRubric,
            modelStatuses,
            assignedRubricVersions: Object.fromEntries(assignedRubricVersions),
            errors,
            warnings,
        };
    }
    /**
     * Permanent evaluation regrading: Creates a NEW evaluation record linked to original
     * without overwriting or deleting historical data.
     */
    static async regradeSubmission(input, user) {
        const originalEval = await prisma_1.prisma.evaluation.findUnique({
            where: { id: input.evaluationId },
            include: {
                session: true,
            },
        });
        if (!originalEval) {
            throw new Error(`Original evaluation with ID "${input.evaluationId}" not found`);
        }
        const targetRubric = await prisma_1.prisma.rubric.findUnique({
            where: { id: input.targetRubricId },
            include: {
                criteria: { orderBy: { orderIndex: 'asc' } },
            },
        });
        if (!targetRubric) {
            throw new Error(`Target rubric with ID "${input.targetRubricId}" not found`);
        }
        if (targetRubric.status === 'ARCHIVED') {
            throw new Error(`Cannot regrade using archived rubric "${targetRubric.name}".`);
        }
        const questionSnapshot = JSON.parse(originalEval.questionSnapshot);
        const modelConfigSnapshot = JSON.parse(originalEval.modelConfigSnapshot);
        const rubricSnapshot = targetRubric.criteria.map((c) => ({
            name: c.name,
            weightPercent: c.weightPercent,
            maxPoints: c.maxPoints,
            description: c.description,
            detailedInstructions: c.detailedInstructions,
            fullCreditReq: c.fullCreditReq,
            partialCreditReq: c.partialCreditReq,
            zeroCreditCond: c.zeroCreditCond,
            acceptableVariations: c.acceptableVariations,
            examples: c.examples,
            acceptableExamples: c.acceptableExamples,
            incorrectExamples: c.incorrectExamples,
        }));
        const { AiEvaluatorService } = await Promise.resolve().then(() => __importStar(require('./ai-evaluator.service')));
        const isDemoMode = input.isDemo !== undefined ? input.isDemo : originalEval.isDemo;
        const evalResult = await AiEvaluatorService.evaluateAnswer({
            questionSnapshot,
            modelConfigSnapshot,
            rubricSnapshot,
            systemInstructions: modelConfigSnapshot.systemInstructions || '',
            studentAnswer: originalEval.studentAnswer,
            isDemo: isDemoMode,
            accuracyLevel: modelConfigSnapshot.accuracyLevel || 'STANDARD',
        });
        // Create a NEW evaluation record linked to original via regradedFromEvaluationId
        const newEval = await prisma_1.prisma.evaluation.create({
            data: {
                sessionId: originalEval.sessionId,
                studentId: originalEval.studentId,
                questionId: originalEval.questionId,
                agentVersionId: originalEval.agentVersionId,
                rubricId: targetRubric.id,
                rubricVersion: targetRubric.version || 'v-regrade',
                comparisonMode: targetRubric.comparisonMode || 'MODEL_SPECIFIC',
                modelSlot: originalEval.modelSlot,
                modelFamily: originalEval.modelFamily,
                exactModelId: originalEval.exactModelId,
                questionSnapshot: originalEval.questionSnapshot,
                modelConfigSnapshot: originalEval.modelConfigSnapshot,
                rubricSnapshot: JSON.stringify(rubricSnapshot),
                studentAnswer: originalEval.studentAnswer,
                numericalScore: evalResult.numericalScore,
                maxScore: evalResult.maxScore,
                scoringBasis: `[REGRADE: Linked to ${originalEval.id}] ${evalResult.scoringBasis}`,
                criterionScores: JSON.stringify(evalResult.criterionScores),
                strengths: JSON.stringify(evalResult.strengths),
                missingElements: JSON.stringify(evalResult.missingElements),
                areasForImprovement: JSON.stringify(evalResult.areasForImprovement),
                lexicalAnalysis: JSON.stringify(evalResult.lexicalAnalysis || {}),
                semanticAnalysis: JSON.stringify(evalResult.semanticAnalysis || {}),
                confidenceScore: evalResult.confidenceScore,
                reviewFlags: JSON.stringify([...evalResult.reviewFlags, 'REGRADED_EVALUATION']),
                regradedFromEvaluationId: originalEval.id,
                isDemo: isDemoMode,
                testNumber: originalEval.testNumber,
                testSet: originalEval.testSet,
                researchVersion: originalEval.researchVersion,
                datasetType: originalEval.datasetType,
                answerSource: originalEval.answerSource,
            },
        });
        // Lock the target rubric now that it has been used in an evaluation (Task 9)
        if (!targetRubric.isLocked) {
            await prisma_1.prisma.rubric.update({
                where: { id: targetRubric.id },
                data: { isLocked: true, lockedAt: new Date(), status: 'LOCKED' },
            });
        }
        await audit_service_1.AuditService.logAction({
            userId: user?.id,
            userEmail: user?.email,
            action: 'REGRADE_EVALUATION',
            entityType: 'EVALUATION',
            entityId: newEval.id,
            details: {
                originalEvaluationId: originalEval.id,
                originalRubricId: originalEval.rubricId,
                originalScore: originalEval.numericalScore,
                newScore: newEval.numericalScore,
                targetRubricId: targetRubric.id,
                notes: input.notes,
            },
            isDemo: newEval.isDemo,
        });
        return {
            originalEvaluation: originalEval,
            regradedEvaluation: newEval,
        };
    }
    /**
     * Retrieves historical evaluations grouped with rubric snapshot evidence.
     */
    static async getIterationHistory(filters) {
        const where = {};
        if (filters?.modelSlot && filters.modelSlot !== 'ALL') {
            where.modelSlot = filters.modelSlot;
        }
        if (filters?.sessionId) {
            where.sessionId = filters.sessionId;
        }
        const evaluations = await prisma_1.prisma.evaluation.findMany({
            where,
            include: {
                agentVersion: true,
                rubric: {
                    include: {
                        criteria: { orderBy: { orderIndex: 'asc' } },
                    },
                },
                regradedFrom: true,
                regrades: true,
            },
            orderBy: [{ createdAt: 'desc' }],
        });
        const filtered = filters?.iterationTag && filters.iterationTag !== 'ALL'
            ? evaluations.filter((e) => e.agentVersion.versionTag === filters.iterationTag)
            : evaluations;
        return filtered.map((e) => {
            let criterionList = [];
            try {
                criterionList = JSON.parse(e.criterionScores);
            }
            catch {
                criterionList = [];
            }
            let rubricSnapshotCriteria = [];
            try {
                rubricSnapshotCriteria = JSON.parse(e.rubricSnapshot);
            }
            catch {
                rubricSnapshotCriteria = [];
            }
            const rawPercentage = e.numericalScore;
            const convertedOutOfFive = (rawPercentage / 100) * 5;
            const roundedOutOfFive = (0, scoring_1.percentageToCustomFivePoint)(rawPercentage);
            return {
                id: e.id,
                sessionId: e.sessionId,
                questionId: e.questionId,
                iterationTag: e.agentVersion.versionTag,
                modelSlot: e.modelSlot,
                modelFamily: e.modelFamily,
                exactModelId: e.exactModelId,
                rubricId: e.rubricId,
                rubricVersion: e.rubricVersion,
                comparisonMode: e.comparisonMode,
                rawPercentage,
                convertedTotal: Number(convertedOutOfFive.toFixed(2)),
                roundedScore: roundedOutOfFive,
                scoringBasis: e.scoringBasis,
                criterionScores: criterionList,
                rubricSnapshotCriteria,
                regradedFromEvaluationId: e.regradedFromEvaluationId,
                regradeCount: e.regrades?.length || 0,
                createdAt: e.createdAt,
            };
        });
    }
    /**
     * Retrieves the current 5-criterion descriptions for a given model slot and iteration tag.
     */
    static async getModelCriteria(input) {
        const slotNorm = (input.modelSlot || 'MODEL_A').toUpperCase();
        const iterNorm = (input.iterationTag || 'V1').toUpperCase();
        const modelNames = {
            MODEL_A: 'Llama 3.2',
            MODEL_B: 'Phi-4-mini',
            MODEL_C: 'Gemma 2',
        };
        const modelDisplayName = modelNames[slotNorm] || slotNorm;
        // Resolve assigned or active rubric for this model and iteration
        const rubric = await this.getRubricForModelAndIteration(slotNorm, iterNorm);
        // Baseline fallback descriptions
        const defaultDescriptions = {
            Form: 'Four distinct paragraphs following ARAC sequence (Answer, Rule, Application, Conclusion), coherent presentation, and legal-writing quality.',
            Answer: 'Direct affirmative or negative response to the call of the question with accurate preliminary legal position.',
            Rule: 'Accurate citation and statement of governing legal provision under Republic Act No. 386 (Civil Code of the Philippines).',
            Application: 'Thorough analysis applying statutory elements to specific facts without omitting material details.',
            Conclusion: 'Clear, definitive, and legally sound concluding disposition consistent with rule and application.',
        };
        const criteriaObj = { ...defaultDescriptions };
        if (rubric?.criteria && rubric.criteria.length > 0) {
            for (const crit of rubric.criteria) {
                const lower = crit.name.toLowerCase();
                if (lower.includes('form'))
                    criteriaObj.Form = crit.description;
                else if (lower.includes('answer'))
                    criteriaObj.Answer = crit.description;
                else if (lower.includes('rule') || lower.includes('doctrine'))
                    criteriaObj.Rule = crit.description;
                else if (lower.includes('app') || lower.includes('fact'))
                    criteriaObj.Application = crit.description;
                else if (lower.includes('concl') || lower.includes('disposition'))
                    criteriaObj.Conclusion = crit.description;
            }
        }
        const isLocked = Boolean(rubric.isLocked ||
            (rubric.targetIteration === 'V1' && rubric.id === 'default-criminal-law-rubric'));
        const isV1Baseline = rubric.id === 'default-criminal-law-rubric' ||
            rubric.id === 'attorney-approved-partnership-rubric' ||
            (rubric.targetIteration === 'V1' && rubric.isLocked);
        return {
            modelSlot: slotNorm,
            modelDisplayName,
            iterationTag: iterNorm,
            rubricId: rubric.id,
            rubricName: rubric.name,
            version: rubric.version || 'v1.0',
            status: rubric.status,
            isLocked,
            isV1Baseline,
            updatedAt: rubric.updatedAt,
            criteria: criteriaObj,
            weights: {
                Form: 15,
                Answer: 15,
                Rule: 30,
                Application: 30,
                Conclusion: 10,
            },
        };
    }
    /**
     * Saves custom 5-criterion descriptions for a given model slot and iteration tag.
     * Enforces fixed 15/15/30/30/10 weighting and immutability guards for locked/evaluated rubrics.
     */
    static async saveModelCriteria(input, user) {
        const slotNorm = (input.modelSlot || 'MODEL_A').toUpperCase();
        const iterNorm = (input.iterationTag || 'V1').toUpperCase();
        const modelNames = {
            MODEL_A: 'Llama 3.2',
            MODEL_B: 'Phi-4-mini',
            MODEL_C: 'Gemma 2',
        };
        const modelDisplayName = modelNames[slotNorm] || slotNorm;
        // Validate 5 criteria strings
        const requiredKeys = ['Form', 'Answer', 'Rule', 'Application', 'Conclusion'];
        for (const key of requiredKeys) {
            if (!input.criteria?.[key] || typeof input.criteria[key] !== 'string' || input.criteria[key].trim().length === 0) {
                throw new Error(`Criterion "${key}" description cannot be empty.`);
            }
        }
        const criteriaData = [
            {
                name: 'Form',
                description: input.criteria.Form.trim(),
                weightPercent: 15.0,
                maxPoints: 15.0,
                orderIndex: 1,
            },
            {
                name: 'Answer',
                description: input.criteria.Answer.trim(),
                weightPercent: 15.0,
                maxPoints: 15.0,
                orderIndex: 2,
            },
            {
                name: 'Rule',
                description: input.criteria.Rule.trim(),
                weightPercent: 30.0,
                maxPoints: 30.0,
                orderIndex: 3,
            },
            {
                name: 'Application',
                description: input.criteria.Application.trim(),
                weightPercent: 30.0,
                maxPoints: 30.0,
                orderIndex: 4,
            },
            {
                name: 'Conclusion',
                description: input.criteria.Conclusion.trim(),
                weightPercent: 10.0,
                maxPoints: 10.0,
                orderIndex: 5,
            },
        ];
        // Check existing assigned rubric
        const assignment = await prisma_1.prisma.rubricAssignment.findUnique({
            where: {
                iterationTag_modelSlot: {
                    iterationTag: iterNorm,
                    modelSlot: slotNorm,
                },
            },
            include: {
                rubric: {
                    include: {
                        criteria: true,
                        _count: { select: { evaluations: true } },
                    },
                },
            },
        });
        let targetRubric = assignment?.rubric || null;
        if (!targetRubric) {
            targetRubric = await prisma_1.prisma.rubric.findFirst({
                where: {
                    targetModel: slotNorm,
                    targetIteration: iterNorm,
                    status: { not: 'ARCHIVED' },
                },
                include: {
                    criteria: true,
                    _count: { select: { evaluations: true } },
                },
                orderBy: { updatedAt: 'desc' },
            });
        }
        // Safety handling for Iteration 1
        if (iterNorm === 'V1') {
            const isLockedBaseline = !targetRubric ||
                targetRubric.id === 'default-criminal-law-rubric' ||
                targetRubric.id === 'attorney-approved-partnership-rubric' ||
                targetRubric.isLocked;
            if (isLockedBaseline && !input.createDraftForV1) {
                throw new Error('Iteration 1 baseline configuration is locked to preserve empirical research integrity. Click "Create Iteration 1 Draft" to create an editable draft without modifying the locked baseline.');
            }
            if (isLockedBaseline && input.createDraftForV1) {
                // Create an isolated editable draft for V1
                const draft = await this.createRubric({
                    name: `${modelDisplayName} Iteration 1 Custom Draft Rubric`,
                    description: `Editable custom grading criteria for ${modelDisplayName} in Iteration 1.`,
                    targetModel: slotNorm,
                    targetIteration: 'V1',
                    status: 'DRAFT',
                    version: `v1.0-${slotNorm.toLowerCase()}-draft`,
                    parentRubricId: targetRubric?.id || 'default-criminal-law-rubric',
                    changeJustification: `User created custom Iteration 1 draft for ${modelDisplayName}`,
                    criteria: criteriaData,
                }, user);
                // Update assignment to point to this draft
                await prisma_1.prisma.rubricAssignment.upsert({
                    where: {
                        iterationTag_modelSlot: {
                            iterationTag: 'V1',
                            modelSlot: slotNorm,
                        },
                    },
                    create: {
                        iterationTag: 'V1',
                        modelSlot: slotNorm,
                        rubricId: draft.id,
                        assignedBy: user?.email || 'System Administrator',
                    },
                    update: {
                        rubricId: draft.id,
                        assignedBy: user?.email || 'System Administrator',
                    },
                });
                return this.getModelCriteria({ modelSlot: slotNorm, iterationTag: 'V1' });
            }
        }
        // For Iterations 2 & 3 or mutable V1 draft:
        const isImmutable = Boolean(targetRubric &&
            (targetRubric.isLocked || (targetRubric._count && targetRubric._count.evaluations > 0)));
        if (!targetRubric || isImmutable) {
            // Create a NEW rubric version to strictly preserve previous evaluation results & exact snapshots
            const revTag = Date.now().toString().slice(-4);
            const newVersion = `v${iterNorm.toLowerCase()}-${slotNorm.toLowerCase()}-${revTag}`;
            const newRubric = await this.createRubric({
                name: `${modelDisplayName} ${iterNorm} Rubric`,
                description: `Custom ${iterNorm} grading criteria for ${modelDisplayName} under RA 386.`,
                targetModel: slotNorm,
                targetIteration: iterNorm,
                version: newVersion,
                status: 'APPROVED',
                isActive: true,
                comparisonMode: 'MODEL_SPECIFIC',
                parentRubricId: targetRubric?.id,
                changeJustification: `Updated grading criteria descriptions for ${modelDisplayName} in ${iterNorm}`,
                criteria: criteriaData,
            }, user);
            // Upsert RubricAssignment
            await this.saveAssignment({
                iterationTag: iterNorm,
                modelSlot: slotNorm,
                rubricId: newRubric.id,
                assignedBy: user?.email || 'System Administrator',
            });
            return this.getModelCriteria({ modelSlot: slotNorm, iterationTag: iterNorm });
        }
        else {
            // Existing rubric is mutable (draft or approved with 0 evaluations)
            const updated = await this.updateRubric(targetRubric.id, {
                name: `${modelDisplayName} ${iterNorm} Rubric`,
                criteria: criteriaData,
            }, user);
            // Ensure assignment points to this updated rubric
            await this.saveAssignment({
                iterationTag: iterNorm,
                modelSlot: slotNorm,
                rubricId: updated.id,
                assignedBy: user?.email || 'System Administrator',
            });
            return this.getModelCriteria({ modelSlot: slotNorm, iterationTag: iterNorm });
        }
    }
    /**
     * Lists all saved shared rubrics for the simplified shared rubric dropdown.
     * By default, returns ONLY the original official locked baseline and administrator-created shared rubrics.
     * Legacy model-specific rubrics, test fixtures, and attorney references are hidden unless options.includeAll is true.
     */
    static async listSharedRubrics(options) {
        const whereClause = options?.includeAll
            ? { status: { not: 'ARCHIVED' } }
            : {
                OR: [
                    { id: 'default-criminal-law-rubric' },
                    { id: { in: ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'] } },
                    {
                        AND: [
                            { category: 'ADMIN_SHARED' },
                            { targetModel: 'ALL' },
                            { status: { not: 'ARCHIVED' } },
                        ],
                    },
                ],
            };
        const rubrics = await prisma_1.prisma.rubric.findMany({
            where: whereClause,
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'desc' },
            ],
        });
        return rubrics.map((r) => {
            const corrected = this.applyApprovedDisplayCorrection(r);
            const isBaseline = r.id === 'default-criminal-law-rubric';
            const isOfficialIteration = ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'].includes(r.id);
            const isHistoricalResearch = ['attorney-arac-v1-official', 'attorney-arac-v2-official'].includes(r.id);
            const customLabel = r.id === 'default-criminal-law-rubric'
                ? 'Original Baseline (Philippine Partnership Law)'
                : r.customLabel && r.customLabel.trim().length > 0
                    ? r.customLabel
                    : corrected.name;
            return {
                ...corrected,
                category: r.category || (isBaseline ? 'ORIGINAL_BASELINE' : isOfficialIteration ? 'HISTORICAL_RESEARCH' : 'ADMIN_SHARED'),
                customLabel,
                isBaseline,
                isOfficialIteration,
                isHistoricalResearch,
                isLocked: r.isLocked || isBaseline || isHistoricalResearch,
                evaluationCount: r._count?.evaluations || 0,
            };
        });
    }
    /**
     * Retrieves a single shared rubric by its unique permanent ID.
     */
    static async getSharedRubric(id) {
        const rubric = await prisma_1.prisma.rubric.findUnique({
            where: { id },
            include: {
                criteria: {
                    orderBy: { orderIndex: 'asc' },
                },
                _count: {
                    select: { evaluations: true },
                },
            },
        });
        if (!rubric) {
            throw new Error(`Rubric with ID "${id}" not found.`);
        }
        const corrected = this.applyApprovedDisplayCorrection(rubric);
        const isBaseline = rubric.id === 'default-criminal-law-rubric';
        const isOfficialIteration = ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'].includes(rubric.id);
        const isHistoricalResearch = ['attorney-arac-v1-official', 'attorney-arac-v2-official'].includes(rubric.id);
        const customLabel = rubric.customLabel && rubric.customLabel.trim().length > 0
            ? rubric.customLabel
            : rubric.id === 'default-criminal-law-rubric'
                ? 'Original Baseline (Philippine Partnership Law)'
                : corrected.name;
        return {
            ...corrected,
            category: rubric.category || (isBaseline ? 'ORIGINAL_BASELINE' : isOfficialIteration ? 'HISTORICAL_RESEARCH' : 'ADMIN_SHARED'),
            customLabel,
            isBaseline,
            isOfficialIteration,
            isHistoricalResearch,
            isLocked: rubric.isLocked || isBaseline || isHistoricalResearch,
            evaluationCount: rubric._count?.evaluations || 0,
        };
    }
    /**
     * Saves or creates an administrator shared rubric.
     * Enforces 100% total weight and non-negative weights, preserving historical records.
     * Saving a draft does NOT automatically activate it or replace existing evaluation assignments.
     */
    static async saveSharedRubric(input, user) {
        const label = (input.label || '').trim();
        if (!label) {
            throw new Error('Rubric label cannot be empty.');
        }
        if (!input.criteria || !Array.isArray(input.criteria) || input.criteria.length === 0) {
            throw new Error('At least one criterion is required.');
        }
        // Validate criterion names, descriptions, and weights
        for (const c of input.criteria) {
            if (!c.name || c.name.trim().length === 0) {
                throw new Error('All criteria must have a valid name.');
            }
            if (!c.description || c.description.trim().length === 0) {
                throw new Error(`Criterion "${c.name}" must have a description.`);
            }
            if (typeof c.weightPercent !== 'number' || c.weightPercent < 0) {
                throw new Error(`Criterion "${c.name}" weight must be non-negative.`);
            }
        }
        // Validate total weight sums to 100%
        const totalWeight = input.criteria.reduce((sum, c) => sum + Number(c.weightPercent), 0);
        if (Math.abs(totalWeight - 100.0) > 0.01) {
            throw new Error(`Invalid criterion weights: Total must equal exactly 100% (currently ${totalWeight.toFixed(1)}%).`);
        }
        // Detect if this is an experimental configuration (differs from standard 5 ARAC 15/15/30/30/10)
        const isStandardFive = input.criteria.length === 5 &&
            input.criteria.some((c) => c.name.toLowerCase().includes('form') && Math.abs(c.weightPercent - 15) < 0.01) &&
            input.criteria.some((c) => c.name.toLowerCase().includes('answer') && Math.abs(c.weightPercent - 15) < 0.01) &&
            input.criteria.some((c) => c.name.toLowerCase().includes('rule') && Math.abs(c.weightPercent - 30) < 0.01) &&
            input.criteria.some((c) => c.name.toLowerCase().includes('app') && Math.abs(c.weightPercent - 30) < 0.01) &&
            input.criteria.some((c) => c.name.toLowerCase().includes('concl') && Math.abs(c.weightPercent - 10) < 0.01);
        const isExperimental = !isStandardFive;
        // Check existing rubric
        let existingRubric = null;
        if (input.id) {
            existingRubric = await prisma_1.prisma.rubric.findUnique({
                where: { id: input.id },
                include: { _count: { select: { evaluations: true } } },
            });
        }
        const isLockedOrEvaluated = Boolean(existingRubric &&
            (existingRubric.isLocked ||
                existingRubric.id === 'default-criminal-law-rubric' ||
                existingRubric.id === 'attorney-approved-partnership-rubric' ||
                existingRubric.id === 'attorney-arac-v1-official' ||
                existingRubric.id === 'attorney-arac-v2-official' ||
                existingRubric.id === 'attorney-arac-v3-official' ||
                (existingRubric._count && existingRubric._count.evaluations > 0)));
        const shouldCreateNewVersion = Boolean(input.isNewVersion || !input.id || isLockedOrEvaluated);
        const criteriaData = input.criteria.map((c, idx) => ({
            name: c.name.trim(),
            description: c.description.trim(),
            detailedInstructions: (c.detailedInstructions || '').trim(),
            weightPercent: Number(c.weightPercent),
            maxPoints: c.maxPoints !== undefined && c.maxPoints !== null
                ? Number(c.maxPoints)
                : label.toLowerCase().includes('decimal') || label.toLowerCase().includes('attorney')
                    ? Number(((Number(c.weightPercent) / 100) * 5).toFixed(2))
                    : Number(c.weightPercent),
            orderIndex: idx + 1,
        }));
        if (shouldCreateNewVersion) {
            // Calculate version number: e.g. "1.1", "1.2", or use provided
            let versionTag = input.version || '1.0';
            if (!input.version && existingRubric?.version) {
                const parts = existingRubric.version.replace(/[^0-9.]/g, '').split('.');
                if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
                    versionTag = `${parts[0]}.${Number(parts[1]) + 1}`;
                }
                else if (parts.length === 1 && !isNaN(Number(parts[0]))) {
                    versionTag = `${parts[0]}.1`;
                }
                else {
                    versionTag = `v${Date.now().toString().slice(-4)}`;
                }
            }
            const created = await this.createRubric({
                name: label,
                description: input.description || `Shared rubric configuration: ${label}`,
                targetModel: 'ALL',
                targetIteration: existingRubric?.targetIteration || 'V1',
                version: versionTag,
                status: input.status || 'DRAFT',
                isActive: false,
                comparisonMode: 'COMMON',
                parentRubricId: input.parentRubricId || existingRubric?.id || null,
                changeJustification: input.description || `Created ${label}`,
                criteria: criteriaData,
            }, user);
            // Set customLabel, category and targetModel in DB
            await prisma_1.prisma.rubric.update({
                where: { id: created.id },
                data: {
                    customLabel: label,
                    category: 'ADMIN_SHARED',
                    isExperimental,
                    targetModel: 'ALL',
                    isActive: false,
                },
            });
            return this.getSharedRubric(created.id);
        }
        else {
            // Direct update of mutable draft rubric
            const updated = await this.updateRubric(existingRubric.id, {
                name: label,
                description: input.description || existingRubric.description,
                criteria: criteriaData,
            }, user);
            await prisma_1.prisma.rubric.update({
                where: { id: updated.id },
                data: {
                    customLabel: label,
                    category: 'ADMIN_SHARED',
                    isExperimental,
                    targetModel: 'ALL',
                    isActive: false,
                },
            });
            return this.getSharedRubric(updated.id);
        }
    }
    /**
     * Explicitly assigns a shared rubric to all three AI models for an evaluation iteration.
     */
    static async assignSharedRubric(rubricId, iterationTag = 'V1', user) {
        const rubric = await this.getSharedRubric(rubricId);
        const iterNorm = (iterationTag || 'V1').toUpperCase().trim();
        for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
            await prisma_1.prisma.rubricAssignment.upsert({
                where: {
                    iterationTag_modelSlot: {
                        iterationTag: iterNorm,
                        modelSlot: slot,
                    },
                },
                create: {
                    iterationTag: iterNorm,
                    modelSlot: slot,
                    rubricId: rubric.id,
                    comparisonMode: 'COMMON',
                    assignedBy: user?.email || 'System Administrator',
                },
                update: {
                    rubricId: rubric.id,
                    comparisonMode: 'COMMON',
                    assignedBy: user?.email || 'System Administrator',
                },
            });
        }
        return {
            success: true,
            message: `Rubric "${rubric.customLabel}" successfully assigned to Llama, Phi-4-mini, and Gemma for ${iterNorm}.`,
        };
    }
    /**
     * Duplicates an existing rubric into an editable draft with parent lineage tracking.
     */
    static async duplicateSharedRubric(sourceId, newLabel, user) {
        const source = await this.getSharedRubric(sourceId);
        // Compute derived label and version:
        let suggestedLabel = newLabel?.trim();
        if (!suggestedLabel) {
            if (source.customLabel.includes('Iteration 1.1')) {
                suggestedLabel = 'Iteration 1.2';
            }
            else if (source.customLabel.includes('Iteration 1')) {
                suggestedLabel = 'Iteration 1.1';
            }
            else if (source.customLabel.includes('Iteration 2')) {
                suggestedLabel = 'Iteration 2.1';
            }
            else {
                suggestedLabel = `${source.customLabel} (Copy)`;
            }
        }
        let nextVersion = '1.1';
        const parts = (source.version || '1.0').replace(/[^0-9.]/g, '').split('.');
        if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
            nextVersion = `${parts[0]}.${Number(parts[1]) + 1}`;
        }
        else if (parts.length === 1 && !isNaN(Number(parts[0]))) {
            nextVersion = `${parts[0]}.1`;
        }
        const criteriaData = source.criteria.map((c, idx) => ({
            name: c.name,
            description: c.description,
            detailedInstructions: c.detailedInstructions || '',
            weightPercent: c.weightPercent,
            maxPoints: c.maxPoints,
            orderIndex: idx + 1,
        }));
        const created = await this.createRubric({
            name: suggestedLabel,
            description: `Duplicated from ${source.customLabel} (${source.version})`,
            targetModel: 'ALL',
            targetIteration: source.targetIteration || 'V1',
            version: nextVersion,
            status: 'DRAFT',
            isActive: false,
            comparisonMode: 'COMMON',
            parentRubricId: source.id,
            changeJustification: `Duplicated from ${source.customLabel}`,
            criteria: criteriaData,
        }, user);
        await prisma_1.prisma.rubric.update({
            where: { id: created.id },
            data: {
                customLabel: suggestedLabel,
                category: 'ADMIN_SHARED',
                isExperimental: source.isExperimental,
                targetModel: 'ALL',
                isActive: false,
            },
        });
        return this.getSharedRubric(created.id);
    }
    /**
     * Safely archives an accidentally created, unused rubric draft.
     * Strictly enforces safety preconditions:
     * - Cannot archive the original baseline or attorney reference matrix.
     * - Cannot archive locked rubrics.
     * - Cannot archive rubrics with status other than DRAFT.
     * - Cannot archive rubrics with evaluations, model assignments, or child versions.
     */
    static async archiveDraftRubric(rubricId, user) {
        if (!rubricId) {
            throw new Error('Rubric ID is required.');
        }
        if (rubricId === 'default-criminal-law-rubric' || rubricId === 'attorney-approved-partnership-rubric') {
            throw new Error('The original baseline and reference matrices are locked and cannot be archived.');
        }
        const rubric = await prisma_1.prisma.rubric.findUnique({
            where: { id: rubricId },
            include: {
                _count: {
                    select: {
                        evaluations: true,
                        assignments: true,
                    },
                },
            },
        });
        if (!rubric) {
            throw new Error(`Rubric with ID "${rubricId}" not found.`);
        }
        if (rubric.isLocked) {
            throw new Error(`Cannot archive rubric "${rubric.name}" because it is locked.`);
        }
        if (rubric.status !== 'DRAFT') {
            throw new Error(`Only DRAFT rubrics can be archived. Current status is "${rubric.status}".`);
        }
        if (rubric._count.evaluations > 0) {
            throw new Error(`Cannot archive rubric "${rubric.name}" because it is referenced by ${rubric._count.evaluations} historical evaluation(s).`);
        }
        if (rubric._count.assignments > 0) {
            throw new Error(`Cannot archive rubric "${rubric.name}" because it is currently assigned to one or more model iterations.`);
        }
        const childCount = await prisma_1.prisma.rubric.count({
            where: { parentRubricId: rubricId },
        });
        if (childCount > 0) {
            throw new Error(`Cannot archive rubric "${rubric.name}" because ${childCount} child rubric revision(s) derive from it.`);
        }
        // Safely update status to ARCHIVED and category to ARCHIVED_DRAFT
        const updated = await prisma_1.prisma.rubric.update({
            where: { id: rubricId },
            data: {
                status: 'ARCHIVED',
                category: 'ARCHIVED_DRAFT',
                isActive: false,
            },
        });
        console.log(`[Audit] Rubric draft "${rubric.customLabel || rubric.name}" (${rubric.id}) safely archived by ${user?.email || 'Administrator'}.`);
        return {
            success: true,
            message: `Rubric draft "${rubric.customLabel || rubric.name}" (ID: ${rubric.id}) has been safely archived.`,
            archivedRubric: {
                id: updated.id,
                name: updated.name,
                customLabel: updated.customLabel,
                version: updated.version,
                status: updated.status,
                category: updated.category,
            },
        };
    }
    /**
     * Returns a complete audit breakdown of all rubric records in the database.
     */
    static async getRubricsAuditBreakdown() {
        const allRubrics = await prisma_1.prisma.rubric.findMany({
            include: {
                _count: { select: { evaluations: true } },
            },
            orderBy: [{ createdAt: 'asc' }],
        });
        const baseline = allRubrics.filter((r) => r.category === 'ORIGINAL_BASELINE' || r.id === 'default-criminal-law-rubric');
        const adminShared = allRubrics.filter((r) => r.category === 'ADMIN_SHARED' &&
            r.id !== 'default-criminal-law-rubric' &&
            r.status !== 'ARCHIVED');
        const attorneyRef = allRubrics.filter((r) => r.category === 'ATTORNEY_REFERENCE');
        const archivedDrafts = allRubrics.filter((r) => (r.category === 'ARCHIVED_DRAFT' || r.status === 'ARCHIVED') &&
            r.category !== 'LEGACY_MODEL_SPECIFIC');
        const legacyModelSpecific = allRubrics.filter((r) => r.category === 'LEGACY_MODEL_SPECIFIC');
        const testFixtures = allRubrics.filter((r) => r.category === 'TEST_FIXTURE');
        return {
            totalCount: allRubrics.length,
            baselineCount: baseline.length,
            adminSharedCount: adminShared.length,
            attorneyRefCount: attorneyRef.length,
            archivedDraftCount: archivedDrafts.length,
            legacyCount: legacyModelSpecific.length,
            testFixtureCount: testFixtures.length,
            activeDropdownCount: baseline.length + adminShared.length + attorneyRef.filter(r => r.id === 'attorney-arac-v2-official').length,
            records: allRubrics.map((r) => ({
                id: r.id,
                name: r.name,
                customLabel: r.customLabel || r.name,
                category: r.category === 'ORIGINAL_BASELINE' || r.id === 'default-criminal-law-rubric'
                    ? 'ORIGINAL_BASELINE'
                    : r.status === 'ARCHIVED' && r.category !== 'LEGACY_MODEL_SPECIFIC'
                        ? 'ARCHIVED_DRAFT'
                        : r.category || 'TEST_FIXTURE',
                targetModel: r.targetModel,
                targetIteration: r.targetIteration,
                version: r.version,
                status: r.status,
                isLocked: r.isLocked,
                isDefault: r.isDefault,
                evaluationCount: r._count?.evaluations || 0,
                createdAt: r.createdAt,
            })),
        };
    }
}
exports.RubricService = RubricService;
