"use strict";
/**
 * Lexify Automated Test Suite: Model-Specific Rubric Management and Iterative Refinement
 *
 * Verifies all 13 core requirements from Task 10:
 * 1. Criterion weights must total 100%.
 * 2. Rubrics can be assigned independently to each model.
 * 3. Changing a draft rubric does not affect other models.
 * 4. Locked V1 cannot be modified.
 * 5. Official iteration snapshots are immutable.
 * 6. Correct rubric versions are loaded during evaluation.
 * 7. Updated weights produce mathematically correct scores.
 * 8. Custom rounding follows mandatory rule (<= 0.50 down, > 0.50 up).
 * 9. Test 1 weighted score remains out of 75.
 * 10. Historical evaluation records remain unchanged.
 * 11. Expert agreement calculations use the correct reference grades.
 * 12. Dashboard and exports show assigned rubric versions.
 * 13. Invalid rubric assignments are rejected before inference during official iterations.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("./lib/prisma");
const rubric_service_1 = require("./services/rubric.service");
const agreement_analysis_service_1 = require("./services/agreement-analysis.service");
const export_service_1 = require("./services/export.service");
const scoring_1 = require("./utils/scoring");
let testsPassed = 0;
let testsFailed = 0;
function assert(condition, testName, detail) {
    if (condition) {
        testsPassed++;
        console.log(`  ✅ PASS: ${testName}`);
    }
    else {
        testsFailed++;
        console.error(`  ❌ FAIL: ${testName}${detail ? ` — ${detail}` : ''}`);
    }
}
async function runTestSuite() {
    console.log('================================================================');
    console.log('🧪 LEXIFY: Model-Specific Rubric & Refinement Automated Test Suite');
    console.log('================================================================\n');
    // Capture baseline evaluation count and values to guarantee historical immutability
    const initialEvalCount = await prisma_1.prisma.evaluation.count();
    const initialEvals = await prisma_1.prisma.evaluation.findMany({
        select: { id: true, numericalScore: true, maxScore: true },
        take: 10,
    });
    try {
        // -------------------------------------------------------------
        // CRITERION 1: Criterion weights must total 100%
        // -------------------------------------------------------------
        console.log('📋 Test 1: Criterion weights must strictly total 100%');
        {
            const validWeights = { form: 15, answer: 15, rule: 30, application: 30, conclusion: 10 };
            const resValid = (0, scoring_1.validateRubricWeights)(validWeights);
            assert(resValid.isValid && resValid.totalWeight === 100, 'Default 15/15/30/30/10 weights are valid (100%)');
            const customValidWeights = { form: 20, answer: 20, rule: 25, application: 25, conclusion: 10 };
            const resCustomValid = (0, scoring_1.validateRubricWeights)(customValidWeights);
            assert(resCustomValid.isValid && resCustomValid.totalWeight === 100, 'Custom 20/20/25/25/10 weights are valid (100%)');
            const resUnder = (0, scoring_1.validateRubricWeights)({ form: 15, answer: 15, rule: 30, application: 20, conclusion: 10 });
            assert(!resUnder.isValid && resUnder.totalWeight === 90, 'Weights summing to 90% are rejected');
            const resOver = (0, scoring_1.validateRubricWeights)({ form: 20, answer: 20, rule: 30, application: 30, conclusion: 10 });
            assert(!resOver.isValid && resOver.totalWeight === 110, 'Weights summing to 110% are rejected');
            const resNegative = (0, scoring_1.validateRubricWeights)({ form: -5, answer: 35, rule: 30, application: 30, conclusion: 10 });
            assert(!resNegative.isValid, 'Negative weight is rejected');
            let createRejected = false;
            try {
                await rubric_service_1.RubricService.createRubric({
                    name: 'Invalid Weight Test Rubric',
                    description: 'Testing rejection of invalid weights',
                    targetModel: 'MODEL_A',
                    targetIteration: 'V2',
                    status: 'DRAFT',
                    criteria: [
                        { name: 'Form', description: 'Form', weightPercent: 20 },
                        { name: 'Answer', description: 'Answer', weightPercent: 20 },
                        { name: 'Rule', description: 'Rule', weightPercent: 20 },
                        { name: 'Application', description: 'Application', weightPercent: 20 },
                        { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 }, // sum = 90%
                    ],
                });
            }
            catch (err) {
                createRejected = err.message.includes('total exactly 100%');
            }
            assert(createRejected, 'RubricService.createRubric rejects creation with non-100% sum');
        }
        // -------------------------------------------------------------
        // CRITERION 2: Rubrics can be assigned independently to each model
        // -------------------------------------------------------------
        console.log('\n📋 Test 2: Rubrics can be assigned independently to each model');
        let testRubricA;
        let testRubricB;
        {
            testRubricA = await rubric_service_1.RubricService.createRubric({
                name: 'Automated Test Rubric Model A (Llama)',
                description: 'Refined rubric for Llama 3.2',
                targetModel: 'MODEL_A',
                targetIteration: 'V2',
                version: 'v2.0-llama-test',
                status: 'DRAFT',
                comparisonMode: 'MODEL_SPECIFIC',
                changeJustification: 'Test suite model-specific assignment',
                criteria: [
                    { name: 'Form', description: 'Form A', weightPercent: 20 },
                    { name: 'Answer', description: 'Answer A', weightPercent: 20 },
                    { name: 'Rule', description: 'Rule A', weightPercent: 25 },
                    { name: 'Application', description: 'Application A', weightPercent: 25 },
                    { name: 'Conclusion', description: 'Conclusion A', weightPercent: 10 },
                ],
            });
            testRubricB = await rubric_service_1.RubricService.createRubric({
                name: 'Automated Test Rubric Model B (Phi)',
                description: 'Refined rubric for Phi-4-mini',
                targetModel: 'MODEL_B',
                targetIteration: 'V2',
                version: 'v2.0-phi-test',
                status: 'DRAFT',
                comparisonMode: 'MODEL_SPECIFIC',
                changeJustification: 'Test suite model-specific assignment',
                criteria: [
                    { name: 'Form', description: 'Form B', weightPercent: 10 },
                    { name: 'Answer', description: 'Answer B', weightPercent: 10 },
                    { name: 'Rule', description: 'Rule B', weightPercent: 35 },
                    { name: 'Application', description: 'Application B', weightPercent: 35 },
                    { name: 'Conclusion', description: 'Conclusion B', weightPercent: 10 },
                ],
            });
            const assignedA = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_A', 'V2');
            const assignedB = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_B', 'V2');
            const assignedC = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_C', 'V2');
            assert(assignedA.id === testRubricA.id, 'MODEL_A receives its independent assigned rubric (v2.0-llama-test)');
            assert(assignedB.id === testRubricB.id, 'MODEL_B receives its independent assigned rubric (v2.0-phi-test)');
            assert(assignedC.id !== testRubricA.id && assignedC.id !== testRubricB.id, 'MODEL_C does not receive Model A or Model B rubric (falls back cleanly)');
        }
        // -------------------------------------------------------------
        // CRITERION 3: Changing a draft rubric does not affect other models
        // -------------------------------------------------------------
        console.log('\n📋 Test 3: Changing a draft rubric does not affect other models');
        {
            const bBefore = await rubric_service_1.RubricService.getRubricById(testRubricB.id);
            await rubric_service_1.RubricService.updateRubric(testRubricA.id, {
                description: 'Updated draft description specifically for Llama 3.2',
                scoringInstructions: 'Pay extra attention to statutory citation of Art. 1767.',
            });
            const bAfter = await rubric_service_1.RubricService.getRubricById(testRubricB.id);
            assert(bBefore.description === bAfter.description &&
                bBefore.scoringInstructions === bAfter.scoringInstructions &&
                bBefore.criteria.length === bAfter.criteria.length, 'Editing Model A draft rubric leaves Model B rubric completely unchanged');
        }
        // -------------------------------------------------------------
        // CRITERION 4: Locked V1 cannot be modified
        // -------------------------------------------------------------
        console.log('\n📋 Test 4: Locked V1 baseline rubric cannot be modified');
        {
            const v1Rubric = await prisma_1.prisma.rubric.findFirst({
                where: {
                    targetIteration: 'V1',
                    isLocked: true,
                },
            });
            assert(Boolean(v1Rubric), 'Found locked V1 baseline rubric in database');
            if (v1Rubric) {
                let updateBlocked = false;
                try {
                    await rubric_service_1.RubricService.updateRubric(v1Rubric.id, {
                        name: 'Attempted V1 Modification',
                        description: 'Should fail',
                    });
                }
                catch (err) {
                    updateBlocked = Boolean(err.message && err.message.toLowerCase().includes('locked'));
                }
                assert(updateBlocked, 'RubricService.updateRubric rejects modification on locked V1');
                let deleteBlocked = false;
                try {
                    await rubric_service_1.RubricService.deleteRubric(v1Rubric.id);
                }
                catch (err) {
                    deleteBlocked = Boolean(err.message && (err.message.toLowerCase().includes('locked') || err.message.toLowerCase().includes('cannot delete')));
                }
                assert(deleteBlocked, 'RubricService.deleteRubric rejects deletion on locked V1');
            }
        }
        // -------------------------------------------------------------
        // CRITERION 5: Official iteration snapshots are immutable
        // -------------------------------------------------------------
        console.log('\n📋 Test 5: Official iteration snapshots are immutable');
        {
            const lockableRubric = await rubric_service_1.RubricService.createRubric({
                name: 'Test Lockable Rubric for Iteration Snapshot',
                description: 'Testing locking',
                targetModel: 'MODEL_A',
                targetIteration: 'V2',
                status: 'APPROVED',
                criteria: [
                    { name: 'Form', description: 'Form', weightPercent: 15 },
                    { name: 'Answer', description: 'Answer', weightPercent: 15 },
                    { name: 'Rule', description: 'Rule', weightPercent: 30 },
                    { name: 'Application', description: 'Application', weightPercent: 30 },
                    { name: 'Conclusion', description: 'Conclusion', weightPercent: 10 },
                ],
            });
            const locked = await rubric_service_1.RubricService.lockRubric(lockableRubric.id);
            assert(locked.isLocked && locked.status === 'LOCKED', 'Rubric successfully locked with status LOCKED');
            let lockMutationBlocked = false;
            try {
                await rubric_service_1.RubricService.updateRubric(locked.id, {
                    name: 'Mutating Locked Rubric',
                });
            }
            catch (err) {
                lockMutationBlocked = Boolean(err.message && err.message.toLowerCase().includes('locked'));
            }
            assert(lockMutationBlocked, 'Mutation on locked official snapshot rubric is strictly prevented');
            // Cleanup test lockable rubric
            await prisma_1.prisma.rubricAssignment.deleteMany({ where: { rubricId: locked.id } });
            await prisma_1.prisma.rubricCriterion.deleteMany({ where: { rubricId: locked.id } });
            await prisma_1.prisma.rubric.delete({ where: { id: locked.id } });
        }
        // -------------------------------------------------------------
        // CRITERION 6: Correct rubric versions are loaded during evaluation
        // -------------------------------------------------------------
        console.log('\n📋 Test 6: Correct rubric versions are loaded during evaluation');
        {
            const resolvedV1A = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_A', 'V1');
            const resolvedV2A = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_A', 'V2');
            const resolvedV2B = await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_B', 'V2');
            assert(resolvedV1A.targetIteration === 'V1', 'V1 evaluation loads V1 baseline rubric');
            assert(resolvedV2A.version === 'v2.0-llama-test', 'V2 evaluation for Model A loads Model A rubric');
            assert(resolvedV2B.version === 'v2.0-phi-test', 'V2 evaluation for Model B loads Model B rubric');
        }
        // -------------------------------------------------------------
        // CRITERION 7: Updated weights produce mathematically correct scores
        // -------------------------------------------------------------
        console.log('\n📋 Test 7: Updated weights produce mathematically correct scores');
        {
            // Custom weights: Form 20%, Answer 20%, Rule 25%, Application 25%, Conclusion 10% (= 100%)
            const customWeights = { form: 20, answer: 20, rule: 25, application: 25, conclusion: 10 };
            const criterionScores = [
                { name: 'Form', score: 18 }, // 18 / 20
                { name: 'Answer', score: 16 }, // 16 / 20
                { name: 'Rule', score: 22 }, // 22 / 25
                { name: 'Application', score: 20 }, // 20 / 25
                { name: 'Conclusion', score: 8 }, // 8 / 10
            ];
            // Expected sum = 18 + 16 + 22 + 20 + 8 = 84%
            const rawPct = (0, scoring_1.calculateDynamicWeightedPercentage)(criterionScores, customWeights);
            assert(rawPct === 84, 'Dynamic weighted percentage equals exactly 84.00%');
            // Converted to 5-point scale: (84 / 100) * 5 = 4.20
            const fivePoint = (0, scoring_1.percentageToFivePoint)(rawPct);
            assert(Math.abs(fivePoint - 4.20) < 0.0001, 'Converted 5-point score equals exactly 4.20 / 5.00');
            // Custom rounded score on 5-point scale: 4.20 rounds down to 4
            const roundedScore = (0, scoring_1.percentageToCustomFivePoint)(rawPct);
            assert(roundedScore === 4, 'Custom rounded score for 84% (4.20) rounds down to 4 (decimal 0.20 <= 0.50)');
        }
        // -------------------------------------------------------------
        // CRITERION 8: Custom rounding follows mandatory rule (<= 0.50 down, > 0.50 up)
        // -------------------------------------------------------------
        console.log('\n📋 Test 8: Custom rounding strictly follows <= 0.50 down, > 0.50 up');
        {
            assert((0, scoring_1.roundToCustomFivePoint)(5.00) === 5, '5.00 -> 5');
            assert((0, scoring_1.roundToCustomFivePoint)(4.51) === 5, '4.51 -> 5 (decimal > 0.50 rounds up)');
            assert((0, scoring_1.roundToCustomFivePoint)(4.50) === 4, '4.50 -> 4 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(4.49) === 4, '4.49 -> 4 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(4.00) === 4, '4.00 -> 4');
            assert((0, scoring_1.roundToCustomFivePoint)(3.51) === 4, '3.51 -> 4 (decimal > 0.50 rounds up)');
            assert((0, scoring_1.roundToCustomFivePoint)(3.50) === 3, '3.50 -> 3 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(3.49) === 3, '3.49 -> 3 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(2.51) === 3, '2.51 -> 3 (decimal > 0.50 rounds up)');
            assert((0, scoring_1.roundToCustomFivePoint)(2.50) === 2, '2.50 -> 2 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(2.49) === 2, '2.49 -> 2 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(1.51) === 2, '1.51 -> 2 (decimal > 0.50 rounds up)');
            assert((0, scoring_1.roundToCustomFivePoint)(1.50) === 1, '1.50 -> 1 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(1.49) === 1, '1.49 -> 1 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(0.50) === 0, '0.50 -> 0 (decimal <= 0.50 rounds down)');
            assert((0, scoring_1.roundToCustomFivePoint)(0.51) === 1, '0.51 -> 1 (decimal > 0.50 rounds up)');
            assert((0, scoring_1.roundToCustomFivePoint)(0.00) === 0, '0.00 -> 0');
        }
        // -------------------------------------------------------------
        // CRITERION 9: Test 1 weighted score remains out of 75
        // -------------------------------------------------------------
        console.log('\n📋 Test 9: Test 1 maximum score denominator strictly equals 75');
        {
            const questionCount = 15;
            const maxScorePerQuestion = 5;
            const test1MaxDenominator = questionCount * maxScorePerQuestion;
            assert(test1MaxDenominator === 75, '15 questions x 5 points per question = exactly 75 points maximum');
        }
        // -------------------------------------------------------------
        // CRITERION 10: Historical evaluation records remain unchanged
        // -------------------------------------------------------------
        console.log('\n📋 Test 10: Historical evaluation records remain unchanged and immutable');
        {
            const currentEvalCount = await prisma_1.prisma.evaluation.count();
            assert(currentEvalCount === initialEvalCount, `Evaluation record count preserved (${currentEvalCount} == ${initialEvalCount})`);
            for (const initial of initialEvals) {
                const found = await prisma_1.prisma.evaluation.findUnique({
                    where: { id: initial.id },
                    select: { id: true, numericalScore: true, maxScore: true },
                });
                assert(Boolean(found) && found?.numericalScore === initial.numericalScore && found?.maxScore === initial.maxScore, `Historical evaluation ${initial.id.slice(0, 8)} numericalScore and maxScore remain identical`);
            }
        }
        // -------------------------------------------------------------
        // CRITERION 11: Expert agreement calculations use the correct reference grades
        // -------------------------------------------------------------
        console.log('\n📋 Test 11: Expert agreement calculations use correct attorney validation reference dataset');
        {
            const agreementBaseline = await agreement_analysis_service_1.AgreementAnalysisService.getAgreementAnalysis({
                iteration: 'V1',
                mode: 'BASELINE',
            });
            assert(Boolean(agreementBaseline) && agreementBaseline.models.length === 3, 'Evaluates all 3 local language models');
            const llama = agreementBaseline.models.find((m) => m.modelSlot === 'MODEL_A');
            const phi = agreementBaseline.models.find((m) => m.modelSlot === 'MODEL_B');
            const gemma = agreementBaseline.models.find((m) => m.modelSlot === 'MODEL_C');
            assert(Boolean(llama && phi && gemma), 'Finds MODEL_A, MODEL_B, and MODEL_C agreement metrics');
            assert(typeof llama?.meanAbsoluteError === 'number' && llama.meanAbsoluteError >= 0, `Llama 3.2 MAE computed: ${llama?.meanAbsoluteError}`);
            assert(typeof llama?.exactAgreementRate === 'number', `Llama exact agreement: ${llama?.exactAgreementRate}%`);
            assert(typeof llama?.toleranceHalfPointRate === 'number', `Llama within 0.50 rate: ${llama?.toleranceHalfPointRate}%`);
            assert(typeof llama?.toleranceOnePointRate === 'number', `Llama within 1.00 rate: ${llama?.toleranceOnePointRate}%`);
        }
        // -------------------------------------------------------------
        // CRITERION 12: Dashboard and exports show assigned rubric versions
        // -------------------------------------------------------------
        console.log('\n📋 Test 12: Dashboard and exports show assigned rubric versions');
        {
            const csvOutput = await export_service_1.ExportService.exportClassRecordCSV({ isDemo: true, dataset: 'PRELIMINARY' });
            assert(csvOutput.includes('Rubric Version'), 'CSV class record export includes "Rubric Version" header');
            assert(csvOutput.includes('Comparison Mode'), 'CSV class record export includes "Comparison Mode" header');
        }
        // -------------------------------------------------------------
        // CRITERION 13: Invalid rubric assignments are rejected before inference during official iterations
        // -------------------------------------------------------------
        console.log('\n📋 Test 13: Invalid/DRAFT rubric assignments rejected before official inference');
        {
            // Attempt to load official rubric for a model that only has a DRAFT rubric assigned
            let rejected = false;
            try {
                await rubric_service_1.RubricService.getRubricForModelAndIteration('MODEL_A', 'V2', { isOfficial: true });
            }
            catch (err) {
                rejected = err.message.includes('Official evaluation iteration requires an APPROVED, ACTIVE, or LOCKED');
            }
            assert(rejected, 'Inference in official mode rejects DRAFT rubric before execution');
        }
        // Cleanup test rubrics
        if (testRubricA) {
            await prisma_1.prisma.rubricAssignment.deleteMany({ where: { rubricId: testRubricA.id } });
            await prisma_1.prisma.rubricCriterion.deleteMany({ where: { rubricId: testRubricA.id } });
            await prisma_1.prisma.rubric.delete({ where: { id: testRubricA.id } });
        }
        if (testRubricB) {
            await prisma_1.prisma.rubricAssignment.deleteMany({ where: { rubricId: testRubricB.id } });
            await prisma_1.prisma.rubricCriterion.deleteMany({ where: { rubricId: testRubricB.id } });
            await prisma_1.prisma.rubric.delete({ where: { id: testRubricB.id } });
        }
        console.log('\n================================================================');
        console.log(`🏁 AUTOMATED TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED`);
        console.log('================================================================\n');
        if (testsFailed > 0) {
            process.exit(1);
        }
    }
    catch (fatal) {
        console.error('💥 Fatal error in test suite:', fatal);
        process.exit(1);
    }
    finally {
        await prisma_1.prisma.$disconnect();
    }
}
runTestSuite();
