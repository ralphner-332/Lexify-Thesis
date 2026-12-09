"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EvaluationService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../lib/prisma");
const ai_evaluator_service_1 = require("./ai-evaluator.service");
const rubric_service_1 = require("./rubric.service");
const agent_version_service_1 = require("./agent-version.service");
const model_config_service_1 = require("./model-config.service");
const audit_service_1 = require("./audit.service");
const evaluation_dto_1 = require("../dto/evaluation.dto");
const openai_compatible_provider_1 = require("../providers/openai-compatible.provider");
class EvaluationService {
    /**
     * Evaluates all submitted answers in a session sequentially across the 3 locked experimental models:
     * 1. MODEL_A: Meta Llama 3.2 3B (llama3.2:3b)
     * 2. MODEL_B: Microsoft Phi-4-mini (phi4-mini:3.8b)
     * 3. MODEL_C: Google Gemma 2 2B (gemma2:2b)
     *
     * Sequential execution pipeline:
     * MODEL_A -> evaluate -> persist -> unload
     * MODEL_B -> evaluate -> persist -> unload
     * MODEL_C -> evaluate -> persist -> unload
     */
    static async evaluateSessionSubmissions(session, onProgress) {
        const fullQuestions = safeParseJson(session.questionsSnapshot, []);
        const drafts = session.drafts || [];
        // Fetch active Rubric, baseline AgentVersion, all 3 locked Model Configurations, and System Settings
        const [activeRubric, activeAgentVersion, modelConfigs, systemSettings] = await Promise.all([
            rubric_service_1.RubricService.getActiveRubric(),
            agent_version_service_1.AgentVersionService.getActiveVersion(),
            model_config_service_1.ModelConfigService.getAllModelConfigs(),
            model_config_service_1.ModelConfigService.getSystemSettings(),
        ]);
        if (!activeRubric) {
            throw new Error('No active Rubric found for evaluation.');
        }
        if (!activeAgentVersion) {
            throw new Error('No active Agent Version found for evaluation baseline.');
        }
        // MANDATORY GROUND-TRUTH INVARIANT GATE (REQUIREMENT 10)
        for (const q of fullQuestions) {
            const validation = ai_evaluator_service_1.AiEvaluatorService.validateApprovedGroundTruth(q, activeRubric.criteria);
            if (!validation.isValid) {
                throw new Error(`Grading blocked for question ${q.code || 'UNKNOWN'}: required approved ground truth is missing or unverified. Missing items: ${validation.errors.join('; ')}`);
            }
        }
        // Default fallback configurations if not seeded in DB
        const modelsToEvaluate = modelConfigs.length >= 3
            ? modelConfigs
            : [
                {
                    id: 'model-a',
                    modelSlot: 'MODEL_A',
                    researchName: 'Meta Llama 3.2 3B',
                    modelFamily: 'Llama 3.2',
                    parameterClass: '3.2B',
                    provider: 'ollama',
                    exactModelId: 'llama3.2:3b',
                    endpointUrl: 'http://localhost:11434/v1/chat/completions',
                    apiKeyEnvVar: 'LOCAL_INFERENCE',
                    temperature: 0.2,
                    topP: 0.95,
                    maxTokens: 2048,
                    systemInstructions: activeAgentVersion.systemInstructions,
                    isLocked: false,
                    isDemo: true,
                    hasApiKeyConfigured: true,
                },
                {
                    id: 'model-b',
                    modelSlot: 'MODEL_B',
                    researchName: 'Microsoft Phi-4-mini',
                    modelFamily: 'Phi-4',
                    parameterClass: '3.8B',
                    provider: 'ollama',
                    exactModelId: 'phi4-mini:3.8b',
                    endpointUrl: 'http://localhost:11434/v1/chat/completions',
                    apiKeyEnvVar: 'LOCAL_INFERENCE',
                    temperature: 0.2,
                    topP: 0.95,
                    maxTokens: 2048,
                    systemInstructions: activeAgentVersion.systemInstructions,
                    isLocked: false,
                    isDemo: true,
                    hasApiKeyConfigured: true,
                },
                {
                    id: 'model-c',
                    modelSlot: 'MODEL_C',
                    researchName: 'Google Gemma 2 2B',
                    modelFamily: 'Gemma 2',
                    parameterClass: '2.6B',
                    provider: 'ollama',
                    exactModelId: 'gemma2:2b',
                    endpointUrl: 'http://localhost:11434/v1/chat/completions',
                    apiKeyEnvVar: 'LOCAL_INFERENCE',
                    temperature: 0.2,
                    topP: 0.95,
                    maxTokens: 2048,
                    systemInstructions: activeAgentVersion.systemInstructions,
                    isLocked: false,
                    isDemo: true,
                    hasApiKeyConfigured: true,
                },
            ];
        const rubricSnapshot = activeRubric.criteria;
        const createdEvaluations = [];
        const totalEvaluations = modelsToEvaluate.length * fullQuestions.length;
        let completedEvaluations = 0;
        // Model-Sequential Execution Pipeline:
        // MODEL_A -> evaluate all questions -> unload
        // MODEL_B -> evaluate all questions -> unload
        // MODEL_C -> evaluate all questions -> unload
        for (const modelConfig of modelsToEvaluate) {
            console.log(`[MODEL PIPELINE] Starting batch evaluation for ${modelConfig.modelSlot} (${modelConfig.researchName})...`);
            // Resolve the exact assigned rubric for this model and iteration
            const currentIterationTag = activeAgentVersion.versionTag || activeAgentVersion.iterationTag || 'V1';
            const assignedRubric = await rubric_service_1.RubricService.getRubricForModelAndIteration(modelConfig.modelSlot, currentIterationTag, {
                isOfficial: !session.isDemo,
                exactModelId: modelConfig.exactModelId,
            });
            const rubricSnapshot = assignedRubric.criteria;
            for (const questionSnapshot of fullQuestions) {
                const draft = drafts.find((d) => d.questionId === questionSnapshot.id);
                const answerText = draft?.answerText || '';
                // Check if this model evaluation already exists for this session + question + agent version iteration
                const existingEval = await prisma_1.prisma.evaluation.findFirst({
                    where: {
                        sessionId: session.id,
                        questionId: questionSnapshot.id,
                        modelSlot: modelConfig.modelSlot,
                        agentVersionId: activeAgentVersion.id,
                        regrades: { none: {} }, // Match active (non-superseded) evaluation for this version
                    },
                });
                if (existingEval) {
                    createdEvaluations.push(existingEval);
                    completedEvaluations++;
                    if (onProgress) {
                        await onProgress({
                            completed: completedEvaluations,
                            total: totalEvaluations,
                            modelSlot: modelConfig.modelSlot,
                            modelName: modelConfig.researchName,
                            questionCode: questionSnapshot.code,
                            status: completedEvaluations >= totalEvaluations ? 'COMPLETED' : 'PROCESSING',
                        });
                    }
                    continue;
                }
                // Notify that this question evaluation is starting
                if (onProgress) {
                    await onProgress({
                        completed: completedEvaluations,
                        total: totalEvaluations,
                        modelSlot: modelConfig.modelSlot,
                        modelName: modelConfig.researchName,
                        questionCode: questionSnapshot.code,
                        status: 'PROCESSING',
                    });
                }
                const modelConfigSnapshot = {
                    modelSlot: modelConfig.modelSlot,
                    researchName: modelConfig.researchName,
                    modelFamily: modelConfig.modelFamily,
                    parameterClass: modelConfig.parameterClass,
                    provider: modelConfig.provider,
                    modelId: modelConfig.exactModelId,
                    exactModelId: modelConfig.exactModelId,
                    quantization: 'Q4_K_M',
                    runtime: modelConfig.provider === 'ollama' ? 'ollama-local' : `${modelConfig.provider}-api`,
                    endpointUrl: modelConfig.endpointUrl || 'http://localhost:11434/v1/chat/completions',
                    temperature: modelConfig.temperature,
                    topP: modelConfig.topP,
                    maxTokens: modelConfig.maxTokens,
                    apiKeyEnvVar: modelConfig.apiKeyEnvVar,
                    accuracyLevel: systemSettings.accuracyLevel,
                };
                try {
                    const evalResult = await ai_evaluator_service_1.AiEvaluatorService.evaluateAnswer({
                        questionSnapshot,
                        modelConfigSnapshot,
                        rubricSnapshot,
                        systemInstructions: modelConfig.systemInstructions || activeAgentVersion.systemInstructions,
                        studentAnswer: answerText,
                        isDemo: session.isDemo,
                        accuracyLevel: systemSettings.accuracyLevel,
                    });
                    const createdEval = await prisma_1.prisma.evaluation.create({
                        data: {
                            sessionId: session.id,
                            studentId: session.studentId,
                            questionId: questionSnapshot.id,
                            agentVersionId: activeAgentVersion.id,
                            rubricId: assignedRubric.id,
                            rubricVersion: assignedRubric.version || 'v1.0',
                            comparisonMode: assignedRubric.comparisonMode || (assignedRubric.targetModel === 'ALL' ? 'BASELINE' : 'MODEL_SPECIFIC'),
                            modelSlot: modelConfig.modelSlot,
                            modelFamily: modelConfig.modelFamily,
                            exactModelId: modelConfig.exactModelId,
                            questionSnapshot: JSON.stringify(questionSnapshot),
                            modelConfigSnapshot: JSON.stringify(modelConfigSnapshot),
                            rubricSnapshot: JSON.stringify(rubricSnapshot),
                            studentAnswer: answerText,
                            numericalScore: evalResult.numericalScore,
                            maxScore: evalResult.maxScore,
                            scoringBasis: evalResult.scoringBasis,
                            criterionScores: JSON.stringify(evalResult.criterionScores),
                            strengths: JSON.stringify(evalResult.strengths),
                            missingElements: JSON.stringify(evalResult.missingElements),
                            areasForImprovement: JSON.stringify(evalResult.areasForImprovement),
                            lexicalAnalysis: JSON.stringify(evalResult.lexicalAnalysis || {}),
                            semanticAnalysis: JSON.stringify(evalResult.semanticAnalysis || {}),
                            confidenceScore: evalResult.confidenceScore,
                            reviewFlags: JSON.stringify(evalResult.reviewFlags),
                            isDemo: session.isDemo,
                            testNumber: session.testNumber && session.testNumber > 0
                                ? session.testNumber
                                : (questionSnapshot.testSet === 'TEST_2' ? 2 : questionSnapshot.testSet === 'TEST_3' ? 3 : 1),
                            testSet: session.testSet && session.testSet !== 'TEST_0'
                                ? session.testSet
                                : (questionSnapshot.testSet || 'TEST_1'),
                            researchVersion: currentIterationTag,
                            datasetType: session.datasetType === 'OFFICIAL_STUDENT_EVALUATION'
                                ? 'OFFICIAL_STUDENT_EVALUATION'
                                : session.datasetType === 'OFFICIAL_STUDENT_RETEST'
                                    ? 'OFFICIAL_STUDENT_RETEST'
                                    : session.isDemo
                                        ? 'DEMO_TESTING'
                                        : (!session.isDemo &&
                                            ['TEST_1', 'TEST_2', 'TEST_3'].includes(session.testSet || 'TEST_1') &&
                                            systemSettings.testSetStatuses?.[session.testSet || 'TEST_1'] === 'ACTIVE' &&
                                            session.studentId !== '9126578c-0d0e-478d-a1ce-c2efcf02481c' &&
                                            session.id !== '04dfe4e4-0dc9-42f1-b97b-b412378ae243')
                                            ? 'OFFICIAL_STUDENT_EVALUATION'
                                            : session.datasetType || 'PRELIMINARY_TESTING',
                            answerSource: session.answerSource === 'STUDENT_SUBMISSION'
                                ? 'STUDENT_SUBMISSION'
                                : session.isDemo
                                    ? 'DEMO_STUDENT'
                                    : (!session.isDemo &&
                                        ['TEST_1', 'TEST_2', 'TEST_3'].includes(session.testSet || 'TEST_1') &&
                                        systemSettings.testSetStatuses?.[session.testSet || 'TEST_1'] === 'ACTIVE' &&
                                        session.studentId !== '9126578c-0d0e-478d-a1ce-c2efcf02481c' &&
                                        session.id !== '04dfe4e4-0dc9-42f1-b97b-b412378ae243')
                                        ? 'STUDENT_SUBMISSION'
                                        : session.answerSource || 'TESTING_PARTICIPANT',
                        },
                    });
                    await audit_service_1.AuditService.logAction({
                        userId: session.studentId,
                        action: 'CREATE_AI_EVALUATION',
                        entityType: 'EVALUATION',
                        entityId: createdEval.id,
                        details: {
                            sessionId: session.id,
                            questionCode: questionSnapshot.code,
                            modelSlot: modelConfig.modelSlot,
                            researchName: modelConfig.researchName,
                            exactModelId: modelConfig.exactModelId,
                            score: createdEval.numericalScore,
                            maxScore: createdEval.maxScore,
                            accuracyLevel: systemSettings.accuracyLevel,
                        },
                        isDemo: session.isDemo,
                    });
                    console.log(`[EVALUATION PROVENANCE] ${questionSnapshot.code} -> ${modelConfig.modelSlot} (${modelConfig.researchName}) -> ${modelConfig.exactModelId} -> ${createdEval.id} -> Raw Score: ${createdEval.numericalScore} (Accuracy: ${systemSettings.accuracyLevel})`);
                    createdEvaluations.push(createdEval);
                    completedEvaluations++;
                    if (onProgress) {
                        await onProgress({
                            completed: completedEvaluations,
                            total: totalEvaluations,
                            modelSlot: modelConfig.modelSlot,
                            modelName: modelConfig.researchName,
                            questionCode: questionSnapshot.code,
                            status: completedEvaluations >= totalEvaluations ? 'COMPLETED' : 'PROCESSING',
                        });
                    }
                }
                catch (evalErr) {
                    console.error(`⚠️ Error evaluating ${questionSnapshot.code} with ${modelConfig.modelSlot}:`, evalErr.message);
                }
            }
            // Model Unload: Release VRAM/RAM after completing all questions for this model
            if (modelConfig.provider === 'ollama') {
                await openai_compatible_provider_1.OpenAICompatibleProvider.unloadOllamaModel(modelConfig.exactModelId, modelConfig.endpointUrl || undefined);
                console.log(`[MODEL PIPELINE] Unloaded ${modelConfig.exactModelId} from VRAM.`);
            }
        }
        return createdEvaluations;
    }
    /**
     * Retrieves student diagnostic feedback for a submitted session.
     * Filters by the Admin-configured Student Display Model (MODEL_A, MODEL_B, or MODEL_C)
     * while keeping all three model evaluations stored in the research database.
     */
    static async getStudentSessionEvaluations(sessionId, studentId, userRole, options) {
        const session = await prisma_1.prisma.assessmentSession.findUnique({
            where: { id: sessionId },
        });
        if (!session) {
            throw new Error('Session not found');
        }
        const isAdmin = userRole === 'ADMIN' || userRole === 'RESEARCHER';
        if (!isAdmin && session.studentId !== studentId) {
            throw new Error('Unauthorized');
        }
        if (session.status !== 'SUBMITTED' && !isAdmin) {
            throw new Error('Evaluation feedback is only available after submitting the assessment.');
        }
        if (session.datasetType === 'PRELIMINARY_CALIBRATION' ||
            session.answerSource === 'ATTORNEY_REFERENCE' ||
            session.testSet === 'TEST_0' ||
            session.testNumber === 0 ||
            session.researchVersion === 'V0' ||
            session.id === '04dfe4e4-0dc9-42f1-b97b-b412378ae243') {
            throw new Error('Preliminary calibration results cannot be viewed as student evaluation feedback.');
        }
        // Retrieve system settings for Admin-controlled student display model & iteration
        const systemSettings = await model_config_service_1.ModelConfigService.getSystemSettings();
        // STRICT BACKEND AUTHORIZATION:
        // For students (!isAdmin), the model slot and research iteration are strictly controlled by Admin settings.
        // Query parameters passed by students are completely ignored to prevent tampering.
        const targetVersion = isAdmin
            ? (options?.version || systemSettings.studentDisplayIteration || 'V3')
            : (systemSettings.studentDisplayIteration || 'V3');
        const displaySlot = isAdmin
            ? (options?.modelSlot || systemSettings.studentDisplayModel || 'MODEL_A')
            : (systemSettings.studentDisplayModel || 'MODEL_A');
        // Query evaluations strictly scoped to target research version and official dataset
        const whereClause = {
            sessionId,
            isDemo: false,
            regrades: { none: {} },
        };
        if (targetVersion === 'V1') {
            whereClause.OR = [
                { researchVersion: 'V1.0_RETEST', datasetType: 'OFFICIAL_STUDENT_RETEST' },
                { researchVersion: 'V1', datasetType: 'OFFICIAL_STUDENT_EVALUATION' },
            ];
        }
        else if (targetVersion === 'V2') {
            whereClause.researchVersion = 'V2';
            whereClause.datasetType = 'OFFICIAL_STUDENT_EVALUATION';
        }
        else {
            whereClause.researchVersion = 'V3';
            whereClause.datasetType = 'OFFICIAL_STUDENT_EVALUATION';
        }
        let evaluations = await prisma_1.prisma.evaluation.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
        });
        // Fallback if target version has no records (e.g. historical sessions evaluated under V2 or V1 only)
        if (evaluations.length === 0) {
            const fallbackVersions = ['V3', 'V2', 'V1.0_RETEST', 'V1'];
            for (const ver of fallbackVersions) {
                if (ver === targetVersion)
                    continue;
                evaluations = await prisma_1.prisma.evaluation.findMany({
                    where: {
                        sessionId,
                        researchVersion: ver,
                        datasetType: { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] },
                        isDemo: false,
                        regrades: { none: {} },
                    },
                    orderBy: { createdAt: 'desc' },
                });
                if (evaluations.length > 0)
                    break;
            }
        }
        const questionsSnapshot = safeParseJson(session.questionsSnapshot, []);
        const selectedEvaluations = [];
        if (isAdmin && options?.modelSlot === 'ALL') {
            // Return all evaluations for the session across all models (Admin only)
            return evaluations.map((e) => evaluation_dto_1.EvaluationDTO.toStudentDTO(e));
        }
        for (const q of questionsSnapshot) {
            const qCode = q.code;
            const qEvals = evaluations.filter((e) => e.questionId === q.id ||
                (e.questionSnapshot && safeParseJson(e.questionSnapshot, {}).code === qCode));
            // Select evaluation for the configured student display model slot, or fallback to MODEL_A / first available
            const chosen = qEvals.find((e) => e.modelSlot === displaySlot) ||
                qEvals.find((e) => e.modelSlot === 'MODEL_A') ||
                qEvals[0];
            if (chosen) {
                selectedEvaluations.push(chosen);
            }
        }
        // Return sanitized evaluation objects (model identities and internal prompts stripped)
        return selectedEvaluations.map((e) => evaluation_dto_1.EvaluationDTO.toStudentDTO(e));
    }
    /**
     * Returns metadata for all available preliminary calibration benchmark runs.
     */
    static async getCalibrationRuns() {
        return [
            {
                id: 'v2',
                label: 'Post-Fix Calibration V2 (Latest Verified)',
                date: '2026-10-24',
                source: 'Verified Benchmark Export (exports/preliminary-test-post-fix-v2.json)',
                rubricVersion: 'v1.0 (ARAC Calibrated)',
                isDefault: true,
                scores: {
                    llama: '60/75',
                    phi: '62/75',
                    gemma: '59/75',
                },
                evaluationCount: 45,
            },
            {
                id: 'historical',
                label: 'Historical Baseline Run',
                date: '2026-10-21',
                source: 'SQLite Database (prisma/dev.db Session 04dfe4e4-0dc9-42f1-b97b-b412378ae243)',
                rubricVersion: '1.0 (Initial Baseline)',
                isDefault: false,
                scores: {
                    llama: '47/75',
                    phi: '71/75',
                    gemma: '72/75',
                },
                evaluationCount: 45,
            },
        ];
    }
    /**
     * In-memory loader for the latest verified post-fix V2 attorney calibration benchmark.
     * Reads directly from exports/preliminary-test-post-fix-v2.json without mutating SQLite.
     */
    static loadV2CalibrationEvaluations() {
        const v2Path = path_1.default.join(process.cwd(), 'exports', 'preliminary-test-post-fix-v2.json');
        if (!fs_1.default.existsSync(v2Path))
            return [];
        try {
            const rawData = JSON.parse(fs_1.default.readFileSync(v2Path, 'utf8'));
            return rawData.map((item) => {
                const qNum = parseInt(item.questionCode?.replace(/[^0-9]/g, '') || '1', 10);
                return {
                    id: `calib-v2-${item.questionCode}-${item.modelSlot}`,
                    sessionId: 'preliminary-calibration-run-v2',
                    studentId: 'attorney-ground-truth-calibration',
                    studentName: 'Attorney Ground Truth Calibration',
                    studentEmail: 'attorney.calibration@lexify.local',
                    questionId: `calib-${item.questionCode}`,
                    agentVersionId: 'v0-preliminary-evaluator',
                    agentVersionTag: 'V0',
                    modelSlot: item.modelSlot,
                    modelFamily: item.modelSlot === 'MODEL_A' ? 'Llama 3.2' : item.modelSlot === 'MODEL_B' ? 'Phi-4' : 'Gemma 2',
                    exactModelId: item.exactModelId,
                    questionSnapshot: {
                        code: item.questionCode,
                        title: item.questionTitle,
                        orderIndex: qNum,
                        testSet: 'TEST_0',
                    },
                    modelConfigSnapshot: {
                        exactModelId: item.exactModelId,
                        modelSlot: item.modelSlot,
                        researchName: item.modelName,
                    },
                    rubricSnapshot: {
                        version: 'v1.0',
                    },
                    studentAnswer: item.evaluatedAnswer || '',
                    numericalScore: item.rawPercentage,
                    weightedPercentage: item.rawPercentage,
                    finalScore: Number(((item.rawPercentage / 100) * 5).toFixed(2)),
                    roundedScore: item.normalizedScore,
                    maxScore: 100,
                    scoringBasis: item.scoringBasis || '',
                    criterionScores: [
                        { criterionName: 'Form', score: item.formScore, maxPoints: 15, reasoning: 'Form criterion' },
                        { criterionName: 'Answer', score: item.answerScore, maxPoints: 15, reasoning: 'Answer criterion' },
                        { criterionName: 'Rule', score: item.ruleScore, maxPoints: 30, reasoning: 'Rule criterion' },
                        { criterionName: 'Application', score: item.applicationScore, maxPoints: 30, reasoning: 'Application criterion' },
                        { criterionName: 'Conclusion', score: item.conclusionScore, maxPoints: 10, reasoning: 'Conclusion criterion' },
                    ],
                    formScore: item.formScore,
                    answerScore: item.answerScore,
                    ruleScore: item.ruleScore,
                    applicationScore: item.applicationScore,
                    conclusionScore: item.conclusionScore,
                    rawPercentage: item.rawPercentage,
                    confidenceScore: 0.95,
                    reviewFlags: [],
                    strengths: [],
                    missingElements: [],
                    areasForImprovement: [],
                    isDemo: false,
                    createdAt: new Date(item.evaluatedAt || '2026-10-24T00:00:00.000Z'),
                    testNumber: 0,
                    testSet: 'TEST_0',
                    researchVersion: 'V0',
                    datasetType: 'PRELIMINARY_CALIBRATION',
                    answerSource: 'ATTORNEY_REFERENCE',
                };
            });
        }
        catch (e) {
            console.error('Failed to parse V2 calibration export JSON:', e);
            return [];
        }
    }
    /**
     * Researcher Admin query to inspect evaluation records with snapshots and filters.
     * Supports 'PRELIMINARY' dataset option and 'calibrationRun' selector ('v2' | 'historical')
     * to load either the verified benchmark export or the historical baseline database records.
     */
    static async getAdminEvaluations(filter) {
        // Check if the requested query is for the V2 Calibration Run (the latest verified calibration benchmark)
        const isV2Calibration = filter?.calibrationRun === 'v2' ||
            ((filter?.dataset === 'PRELIMINARY' || filter?.testSet === 'TEST_0') &&
                filter?.calibrationRun !== 'historical' &&
                filter?.sessionId !== '04dfe4e4-0dc9-42f1-b97b-b412378ae243');
        if (isV2Calibration) {
            let evals = this.loadV2CalibrationEvaluations();
            if (filter?.modelSlot) {
                evals = evals.filter((e) => e.modelSlot === filter.modelSlot);
            }
            if (filter?.questionId) {
                evals = evals.filter((e) => e.questionId === filter.questionId || e.questionSnapshot?.code === filter.questionId);
            }
            const total = evals.length;
            const offset = filter?.offset ?? 0;
            const limit = filter?.limit ?? 2000;
            const sliced = evals.slice(offset, offset + limit);
            return {
                total,
                evaluations: sliced,
            };
        }
        const where = {};
        if (filter?.modelSlot)
            where.modelSlot = filter.modelSlot;
        if (filter?.agentVersionId)
            where.agentVersionId = filter.agentVersionId;
        if (filter?.questionId)
            where.questionId = filter.questionId;
        if (filter?.sessionId)
            where.sessionId = filter.sessionId;
        if (filter?.testNumber !== undefined)
            where.testNumber = filter.testNumber;
        if (filter?.testSet)
            where.testSet = filter.testSet;
        if (filter?.researchVersion)
            where.researchVersion = filter.researchVersion;
        if (filter?.datasetType)
            where.datasetType = filter.datasetType;
        if (filter?.answerSource)
            where.answerSource = filter.answerSource;
        if (filter?.calibrationRun === 'historical' || filter?.dataset === 'PRELIMINARY' || filter?.testSet === 'TEST_0') {
            where.OR = [
                { datasetType: 'PRELIMINARY_CALIBRATION' },
                { testNumber: 0 },
                { testSet: 'TEST_0' },
                { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
            ];
        }
        else if (filter?.dataset === 'DEMO') {
            where.datasetType = 'DEMO_TESTING';
            where.isDemo = true;
        }
        else if (filter?.dataset === 'RESEARCH') {
            if (filter?.datasetType) {
                where.datasetType = filter.datasetType;
            }
            else if (filter?.researchVersion === 'V1') {
                where.datasetType = 'OFFICIAL_STUDENT_RETEST';
            }
            else {
                where.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
            }
            where.answerSource = 'STUDENT_SUBMISSION';
            where.isDemo = false;
            where.testNumber = { gt: 0 };
            if (filter?.researchVersion) {
                if (filter.researchVersion === 'V1') {
                    where.researchVersion = { in: ['V1', 'V1.0_RETEST'] };
                }
                else {
                    where.researchVersion = filter.researchVersion;
                }
            }
            else {
                where.researchVersion = { not: 'V0' };
            }
            where.sessionId = { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' };
        }
        else if (filter?.isDemo !== undefined) {
            where.isDemo = filter.isDemo;
            if (filter.isDemo === false && !filter.sessionId) {
                where.sessionId = { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' };
            }
        }
        else if (!filter?.sessionId && !filter?.testSet && !filter?.datasetType) {
            // Generic query: exclude historical calibration audit session
            where.sessionId = { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' };
        }
        const [total, evaluations] = await Promise.all([
            prisma_1.prisma.evaluation.count({ where }),
            prisma_1.prisma.evaluation.findMany({
                where,
                include: {
                    student: true,
                    agentVersion: true,
                    regrades: { select: { id: true } },
                },
                orderBy: { createdAt: 'desc' },
                take: filter?.limit ?? 2000,
                skip: filter?.offset ?? 0,
            }),
        ]);
        return {
            total,
            evaluations: evaluations.map((e) => evaluation_dto_1.EvaluationDTO.toAdminDTO(e)),
        };
    }
}
exports.EvaluationService = EvaluationService;
function safeParseJson(str, fallback) {
    if (!str)
        return fallback;
    if (typeof str === 'object')
        return str;
    try {
        return JSON.parse(str);
    }
    catch {
        return fallback;
    }
}
