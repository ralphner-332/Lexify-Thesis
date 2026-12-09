"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgreementAnalysisService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../lib/prisma");
const scoring_1 = require("../utils/scoring");
const rubric_service_1 = require("./rubric.service");
class AgreementAnalysisService {
    /**
     * Loads the authoritative 45-sample reference attorney baseline dataset.
     */
    static loadReferenceAttorneyBaseline() {
        const filePath = path_1.default.join(process.cwd(), 'exports', 'reference-attorney-baseline.json');
        if (fs_1.default.existsSync(filePath)) {
            try {
                const raw = fs_1.default.readFileSync(filePath, 'utf8');
                return JSON.parse(raw);
            }
            catch (err) {
                console.error('Failed to read reference attorney baseline file:', err);
            }
        }
        return [];
    }
    /**
     * Retrieves expert agreement analysis for a specific model and iteration or across all models.
     */
    static async getAgreementAnalysis(params) {
        const iteration = (params?.iteration || 'V1').toUpperCase();
        const mode = params?.mode || 'BASELINE';
        const targetSlot = params?.modelSlot ? params.modelSlot.toUpperCase() : null;
        // Load expert baseline reference dataset
        const attorneyBaseline = this.loadReferenceAttorneyBaseline();
        // Model configurations
        const modelConfigs = [
            {
                modelSlot: 'MODEL_A',
                modelName: 'Meta Llama 3.2 3B',
                exactModelId: 'llama3.2:3b',
            },
            {
                modelSlot: 'MODEL_B',
                modelName: 'Microsoft Phi-4-mini',
                exactModelId: 'phi4-mini:3.8b',
            },
            {
                modelSlot: 'MODEL_C',
                modelName: 'Google Gemma 2 2B',
                exactModelId: 'gemma2:2b',
            },
        ];
        const modelsToAnalyze = targetSlot
            ? modelConfigs.filter((m) => m.modelSlot === targetSlot)
            : modelConfigs;
        const results = [];
        for (const model of modelsToAnalyze) {
            // 1. Resolve active assigned rubric for this model and iteration
            let assignedRubric;
            if (mode === 'BASELINE') {
                // Common baseline comparison uses baseline rubric
                assignedRubric = await prisma_1.prisma.rubric.findFirst({
                    where: { targetIteration: 'V1', targetModel: 'ALL' },
                    include: { criteria: true },
                }) || await rubric_service_1.RubricService.getDefaultRubric();
            }
            else {
                // Model-specific refinement comparison resolves model's rubric
                assignedRubric = await rubric_service_1.RubricService.getRubricForModelAndIteration(model.modelSlot, iteration, { isOfficial: false, exactModelId: model.exactModelId });
            }
            const rubricWeights = (0, scoring_1.extractCriterionWeights)(assignedRubric?.criteria);
            // 2. Query evaluations for this model in the database
            const dbEvaluations = await prisma_1.prisma.evaluation.findMany({
                where: {
                    modelSlot: model.modelSlot,
                    isDemo: true, // Preliminary testing evaluations
                },
                orderBy: { createdAt: 'desc' },
            });
            // Map question code to evaluations
            const evalByQuestionCode = {};
            for (const ev of dbEvaluations) {
                let code = '';
                if (ev.questionSnapshot) {
                    try {
                        const snap = typeof ev.questionSnapshot === 'string' ? JSON.parse(ev.questionSnapshot) : ev.questionSnapshot;
                        code = snap.code || snap.questionCode || '';
                    }
                    catch {
                        code = '';
                    }
                }
                if (code && !evalByQuestionCode[code]) {
                    evalByQuestionCode[code] = ev;
                }
            }
            // 3. Build comparison items across the 15 Test 1 questions
            const comparisonItems = [];
            for (let qNum = 1; qNum <= 15; qNum++) {
                const qCode = `TEST1-Q${String(qNum).padStart(2, '0')}`;
                // Find reference attorney score for this question (prioritizing CORRECT archetype as primary answer benchmark)
                const expertSamples = attorneyBaseline.filter((b) => b.questionCode === qCode);
                const correctSample = expertSamples.find((s) => s.notes?.includes('CORRECT')) || expertSamples[0];
                const expertScore = correctSample?.finalScore ?? 4.0;
                const expertRounded = (0, scoring_1.roundToCustomFivePoint)(expertScore);
                const expertCriteria = {
                    form: correctSample?.formScore ?? 12,
                    answer: correctSample?.answerScore ?? 14,
                    rule: correctSample?.ruleScore ?? 25,
                    application: correctSample?.applicationScore ?? 25,
                    conclusion: correctSample?.conclusionScore ?? 8,
                };
                // Find LLM evaluation
                const llmEval = evalByQuestionCode[qCode];
                let llmScore = 0;
                let llmCriteria = { form: 0, answer: 0, rule: 0, application: 0, conclusion: 0 };
                if (llmEval) {
                    if (llmEval.criterionScores) {
                        try {
                            const parsedCrit = typeof llmEval.criterionScores === 'string'
                                ? JSON.parse(llmEval.criterionScores)
                                : llmEval.criterionScores;
                            if (Array.isArray(parsedCrit)) {
                                parsedCrit.forEach((c) => {
                                    const name = (c.criterionName || '').toLowerCase();
                                    if (name.includes('form'))
                                        llmCriteria.form = Number(c.score || 0);
                                    if (name.includes('answer'))
                                        llmCriteria.answer = Number(c.score || 0);
                                    if (name.includes('rule'))
                                        llmCriteria.rule = Number(c.score || 0);
                                    if (name.includes('application'))
                                        llmCriteria.application = Number(c.score || 0);
                                    if (name.includes('conclusion'))
                                        llmCriteria.conclusion = Number(c.score || 0);
                                });
                            }
                        }
                        catch {
                            // Ignore parse error
                        }
                    }
                    const rawPct = llmEval.numericalScore ?? (llmCriteria.form + llmCriteria.answer + llmCriteria.rule + llmCriteria.application + llmCriteria.conclusion);
                    llmScore = (0, scoring_1.percentageToFivePoint)(rawPct);
                }
                else {
                    // Fallback if question was not yet evaluated
                    llmScore = 0;
                }
                const llmRounded = (0, scoring_1.roundToCustomFivePoint)(llmScore);
                const absoluteDifference = Math.round(Math.abs(llmScore - expertScore) * 100) / 100;
                const signedDelta = Math.round((llmScore - expertScore) * 100) / 100;
                comparisonItems.push({
                    questionCode: qCode,
                    sampleType: 'CORRECT',
                    expertScore,
                    expertRounded,
                    llmScore,
                    llmRounded,
                    absoluteDifference,
                    signedDelta,
                    isExactAgreement: llmRounded === expertRounded,
                    isWithinHalfPoint: absoluteDifference <= 0.50,
                    isWithinOnePoint: absoluteDifference <= 1.00,
                    expertCriteria,
                    llmCriteria,
                    criterionDeltas: {
                        form: Math.round((llmCriteria.form - expertCriteria.form) * 100) / 100,
                        answer: Math.round((llmCriteria.answer - expertCriteria.answer) * 100) / 100,
                        rule: Math.round((llmCriteria.rule - expertCriteria.rule) * 100) / 100,
                        application: Math.round((llmCriteria.application - expertCriteria.application) * 100) / 100,
                        conclusion: Math.round((llmCriteria.conclusion - expertCriteria.conclusion) * 100) / 100,
                    },
                });
            }
            // 4. Compute aggregate metrics
            const sampleCount = comparisonItems.length;
            const sumAbsDiff = comparisonItems.reduce((acc, c) => acc + c.absoluteDifference, 0);
            const sumBias = comparisonItems.reduce((acc, c) => acc + c.signedDelta, 0);
            const exactCount = comparisonItems.filter((c) => c.isExactAgreement).length;
            const halfPtCount = comparisonItems.filter((c) => c.isWithinHalfPoint).length;
            const onePtCount = comparisonItems.filter((c) => c.isWithinOnePoint).length;
            const totalExpertWeightedScore = comparisonItems.reduce((acc, c) => acc + c.expertRounded, 0);
            const totalLlmWeightedScore = comparisonItems.reduce((acc, c) => acc + c.llmRounded, 0);
            const criterionMAE = {
                form: Math.round((comparisonItems.reduce((acc, c) => acc + Math.abs(c.criterionDeltas.form), 0) / sampleCount) * 100) / 100,
                answer: Math.round((comparisonItems.reduce((acc, c) => acc + Math.abs(c.criterionDeltas.answer), 0) / sampleCount) * 100) / 100,
                rule: Math.round((comparisonItems.reduce((acc, c) => acc + Math.abs(c.criterionDeltas.rule), 0) / sampleCount) * 100) / 100,
                application: Math.round((comparisonItems.reduce((acc, c) => acc + Math.abs(c.criterionDeltas.application), 0) / sampleCount) * 100) / 100,
                conclusion: Math.round((comparisonItems.reduce((acc, c) => acc + Math.abs(c.criterionDeltas.conclusion), 0) / sampleCount) * 100) / 100,
            };
            results.push({
                modelSlot: model.modelSlot,
                modelName: model.modelName,
                exactModelId: model.exactModelId,
                iteration,
                comparisonMode: mode,
                rubricVersion: assignedRubric?.version || 'v1.0',
                rubricName: assignedRubric?.name || 'Default Rubric',
                rubricWeights,
                sampleCount,
                meanAbsoluteError: Math.round((sumAbsDiff / sampleCount) * 1000) / 1000,
                meanBias: Math.round((sumBias / sampleCount) * 1000) / 1000,
                exactAgreementRate: Math.round((exactCount / sampleCount) * 1000) / 10,
                toleranceHalfPointRate: Math.round((halfPtCount / sampleCount) * 1000) / 10,
                toleranceOnePointRate: Math.round((onePtCount / sampleCount) * 1000) / 10,
                totalExpertWeightedScore,
                totalLlmWeightedScore,
                criterionMAE,
                comparisonItems,
            });
        }
        return {
            iteration,
            comparisonMode: mode,
            description: mode === 'BASELINE'
                ? 'Common Baseline Comparison: Controlled evaluation where all models are graded under identical baseline rubric weights (15/15/30/30/10).'
                : 'Model-Specific Refinement Comparison: Evaluates the combined performance of each model paired with its iteratively tailored rubric instructions and weights.',
            models: results,
            attorneyValidationDataset: {
                totalArchetypes: attorneyBaseline.length,
                archetypesDescription: '45 attorney-graded reference benchmarks across 15 questions covering Excellent (Correct), Partial, and Incorrect answers.',
            },
        };
    }
}
exports.AgreementAnalysisService = AgreementAnalysisService;
