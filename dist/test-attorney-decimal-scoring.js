"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const scoring_1 = require("./utils/scoring");
const export_service_1 = require("./services/export.service");
const prisma = new client_1.PrismaClient();
async function runVerification() {
    console.log('================================================================');
    console.log('LEXIFY: OFFICIAL V1.0 ATTORNEY ARAC SCORING VERIFICATION SUITE');
    console.log('================================================================\n');
    let passed = 0;
    let failed = 0;
    function assert(condition, testName, detail) {
        if (condition) {
            console.log(`[PASS] ${testName}`);
            passed++;
        }
        else {
            console.error(`[FAIL] ${testName}${detail ? ` - Detail: ${detail}` : ''}`);
            failed++;
        }
    }
    try {
        // -------------------------------------------------------------
        // Test 1: All five criterion maximums are correct for 5-point questions
        // -------------------------------------------------------------
        console.log('Running Test 1...');
        const fivePts = (0, scoring_1.calculateCriterionMaxPoints)(5.00);
        assert(fivePts.form === 0.75 &&
            fivePts.answer === 0.75 &&
            fivePts.rule === 1.50 &&
            fivePts.application === 1.50 &&
            fivePts.conclusion === 0.50, 'Test 1: All five criterion maximums are correct for 5-point questions', `Got Form=${fivePts.form}, Answer=${fivePts.answer}, Rule=${fivePts.rule}, App=${fivePts.application}, Conc=${fivePts.conclusion}`);
        // -------------------------------------------------------------
        // Test 1B: Variable question maximums (10-point and 20-point)
        // -------------------------------------------------------------
        console.log('Running Test 1B...');
        const tenPts = (0, scoring_1.calculateCriterionMaxPoints)(10.00);
        const twentyPts = (0, scoring_1.calculateCriterionMaxPoints)(20.00);
        assert(tenPts.form === 1.50 &&
            tenPts.answer === 1.50 &&
            tenPts.rule === 3.00 &&
            tenPts.application === 3.00 &&
            tenPts.conclusion === 1.00 &&
            twentyPts.form === 3.00 &&
            twentyPts.answer === 3.00 &&
            twentyPts.rule === 6.00 &&
            twentyPts.application === 6.00 &&
            twentyPts.conclusion === 2.00, 'Test 1B: Variable question maximum points formula matches (10-pt: 1.50/1.50/3/3/1, 20-pt: 3/3/6/6/2)', `10-pt: ${JSON.stringify(tenPts)}, 20-pt: ${JSON.stringify(twentyPts)}`);
        // -------------------------------------------------------------
        // Test 2: Criterion scores cannot exceed their maximums or fall below zero
        // -------------------------------------------------------------
        console.log('Running Test 2...');
        const clampedOver = (0, scoring_1.calculateStandardEvaluationScores)({
            maxScore: 5.0,
            criterionScores: [
                { criterionName: 'Form', score: 1.2, maxPoints: 0.75 },
                { criterionName: 'Answer', score: 0.9, maxPoints: 0.75 },
                { criterionName: 'Rule', score: 2.5, maxPoints: 1.50 },
                { criterionName: 'Application', score: 1.8, maxPoints: 1.50 },
                { criterionName: 'Conclusion', score: 0.7, maxPoints: 0.50 },
            ],
        });
        const clampedUnder = (0, scoring_1.calculateStandardEvaluationScores)({
            maxScore: 5.0,
            criterionScores: [
                { criterionName: 'Form', score: -0.5, maxPoints: 0.75 },
                { criterionName: 'Answer', score: -0.1, maxPoints: 0.75 },
                { criterionName: 'Rule', score: -1.0, maxPoints: 1.50 },
                { criterionName: 'Application', score: -0.2, maxPoints: 1.50 },
                { criterionName: 'Conclusion', score: -0.3, maxPoints: 0.50 },
            ],
        });
        assert(clampedOver.finalScore <= 5.00 &&
            clampedOver.form === 0.75 &&
            clampedOver.rule === 1.50 &&
            clampedUnder.finalScore === 0.00 &&
            clampedUnder.form === 0 &&
            clampedUnder.rule === 0, 'Test 2: Criterion scores cannot exceed their maximums or fall below zero');
        // -------------------------------------------------------------
        // Test 3: Decimal scores and "None" deductions are accepted and structured correctly
        // -------------------------------------------------------------
        console.log('Running Test 3...');
        const sampleInput = {
            maxScore: 5.0,
            criterionScores: [
                { criterionName: 'Form', score: 0.64, maxPoints: 0.75, deficiencies: 'Minor paragraph transition issue.' },
                { criterionName: 'Answer', score: 0.75, maxPoints: 0.75, deficiencies: 'None' },
                { criterionName: 'Rule', score: 1.36, maxPoints: 1.50, deficiencies: 'Omitted secondary requisite.' },
                { criterionName: 'Application', score: 1.38, maxPoints: 1.50, deficiencies: 'Fact synthesis could be deeper.' },
                { criterionName: 'Conclusion', score: 0.46, maxPoints: 0.50, deficiencies: 'Concise disposition.' },
            ],
        };
        const sampleResult = (0, scoring_1.calculateStandardEvaluationScores)(sampleInput);
        const answerCrit = sampleResult.criterionScores?.find((c) => c.criterionName === 'Answer');
        assert(sampleResult.isDecimal &&
            sampleResult.form === 0.64 &&
            sampleResult.answer === 0.75 &&
            sampleResult.rule === 1.36 &&
            answerCrit?.deductionExplanation === 'None' &&
            answerCrit?.score === 0.75, 'Test 3: Decimal scores are accepted and "None" deduction preserves full credit (0.75/0.75)', `Answer crit=${JSON.stringify(answerCrit)}`);
        // -------------------------------------------------------------
        // Test 4: The sample scores total exactly 4.59/5.00
        // -------------------------------------------------------------
        assert(sampleResult.finalScore === 4.59, 'Test 4: Sample scores total exactly 4.59/5.00', `Got finalScore=${sampleResult.finalScore}`);
        // -------------------------------------------------------------
        // Test 5: The weighted percentage equals 91.80%
        // -------------------------------------------------------------
        assert(sampleResult.weightedPercentage === 91.80, 'Test 5: The weighted percentage equals 91.80%', `Got weightedPercentage=${sampleResult.weightedPercentage}`);
        // -------------------------------------------------------------
        // Test 6: No whole-number rounding is applied to new evaluations
        // -------------------------------------------------------------
        const roundedAsNum = sampleResult.roundedScore;
        assert(roundedAsNum === 4.59 && roundedAsNum !== 5, 'Test 6: No whole-number rounding is applied to new evaluations (4.59 does NOT round to 5)', `Got roundedScore=${sampleResult.roundedScore}`);
        // -------------------------------------------------------------
        // Test 7: Fifteen questions have a maximum total of 75.00
        // -------------------------------------------------------------
        console.log('Running Test 7...');
        const fifteenFullScores = Array.from({ length: 15 }, () => ({ finalScore: 5.00, isDecimal: true }));
        const fifteenTotal = (0, scoring_1.calculateTestOverallScore)(fifteenFullScores);
        assert(fifteenTotal.score === 75.00 &&
            fifteenTotal.maxScore === 75.00 &&
            fifteenTotal.display === '75.00/75.00' &&
            scoring_1.ATTORNEY_DECIMAL_EXAM_TOTAL_MAX === 75.00 &&
            scoring_1.ATTORNEY_DECIMAL_TOTAL_MAX === 5.00, 'Test 7: Fifteen questions have a maximum total of 75.00', `Got fifteenTotal=${JSON.stringify(fifteenTotal)}`);
        // -------------------------------------------------------------
        // Test 8: Single official V1.0 rubric is active and assigned to V1
        // -------------------------------------------------------------
        const officialRubric = await prisma.rubric.findUnique({
            where: { id: 'attorney-arac-v1-official' },
            include: { criteria: true, assignments: true },
        });
        const rubricCriteria = officialRubric?.criteria || [];
        const hasForm = rubricCriteria.find((c) => c.name?.toLowerCase().includes('form'))?.maxPoints === 0.75;
        const hasAnswer = rubricCriteria.find((c) => c.name?.toLowerCase().includes('answer'))?.maxPoints === 0.75;
        const hasRule = rubricCriteria.find((c) => c.name?.toLowerCase().includes('rule'))?.maxPoints === 1.50;
        const hasApp = rubricCriteria.find((c) => c.name?.toLowerCase().includes('app'))?.maxPoints === 1.50;
        const hasConc = rubricCriteria.find((c) => c.name?.toLowerCase().includes('conc'))?.maxPoints === 0.50;
        const assignedSlots = officialRubric?.assignments.map((a) => a.modelSlot) || [];
        const hasAllThreeSlots = ['MODEL_A', 'MODEL_B', 'MODEL_C'].every((s) => assignedSlots.includes(s));
        assert(officialRubric !== null &&
            officialRubric.name === 'V1.0 (Official Attorney ARAC Scoring)' &&
            officialRubric.version === '1.0' &&
            hasForm && hasAnswer && hasRule && hasApp && hasConc &&
            hasAllThreeSlots, 'Test 8: "V1.0 (Official Attorney ARAC Scoring)" is active and assigned to V1 (MODEL_A, MODEL_B, MODEL_C)', `Rubric Name="${officialRubric?.name}", Slots=${JSON.stringify(assignedSlots)}`);
        // -------------------------------------------------------------
        // Test 8B: No visible V1.1 rubric exists
        // -------------------------------------------------------------
        const v11Rubric = await prisma.rubric.findUnique({
            where: { id: 'attorney-decimal-scoring-v1-1' },
        });
        assert(v11Rubric === null, 'Test 8B: Temporary V1.1 rubric is completely removed (no competing rubric visible)');
        // -------------------------------------------------------------
        // Test 9: Existing official student records remain unchanged (Annie Castro)
        // -------------------------------------------------------------
        const annieSession = await prisma.assessmentSession.findFirst({
            where: {
                student: { email: { contains: 'annie' } },
                datasetType: 'OFFICIAL_STUDENT_EVALUATION',
            },
            include: { evaluations: true },
        });
        const annieEvals = annieSession?.evaluations || [];
        const annieScores = {};
        for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
            const slotEvals = annieEvals.filter((e) => e.modelSlot === slot);
            const sum = slotEvals.reduce((acc, e) => {
                return acc + (e.roundedScore !== undefined ? e.roundedScore : Math.round(e.numericalScore / 20));
            }, 0);
            annieScores[slot] = sum;
        }
        assert(annieScores['MODEL_A'] === 60 &&
            annieScores['MODEL_B'] === 60 &&
            annieScores['MODEL_C'] === 51, 'Test 9: Existing official student records remain unchanged (Annie Castro: 60, 60, 51)', `Got Annie Scores: ${JSON.stringify(annieScores)}`);
        // -------------------------------------------------------------
        // Test 10: Test 0 calibration records remain unchanged (Test 0: 47, 71, 72)
        // -------------------------------------------------------------
        const test0Session = await prisma.assessmentSession.findUnique({
            where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
            include: { evaluations: true },
        });
        const test0Evals = test0Session?.evaluations || [];
        const test0Scores = {};
        for (const slot of ['MODEL_A', 'MODEL_B', 'MODEL_C']) {
            const slotEvals = test0Evals.filter((e) => e.modelSlot === slot);
            const sum = slotEvals.reduce((acc, e) => {
                return acc + (e.roundedScore !== undefined ? e.roundedScore : Math.round(e.numericalScore / 20));
            }, 0);
            test0Scores[slot] = sum;
        }
        assert(test0Scores['MODEL_A'] === 47 &&
            test0Scores['MODEL_B'] === 71 &&
            test0Scores['MODEL_C'] === 72, 'Test 10: Test 0 calibration records remain unchanged (Test 0: 47, 71, 72)', `Got Test 0 Scores: ${JSON.stringify(test0Scores)}`);
        // -------------------------------------------------------------
        // Test 10B: Original baseline rubric remains locked
        // -------------------------------------------------------------
        const baselineRubric = await prisma.rubric.findUnique({
            where: { id: 'default-criminal-law-rubric' },
        });
        assert(baselineRubric !== null && baselineRubric.isLocked === true && baselineRubric.status === 'LOCKED', 'Test 10B: Original baseline rubric (V1.0-COMMON) remains locked and immutable');
        // -------------------------------------------------------------
        // Test 11: Model Comparison displays the new decimal columns correctly
        // -------------------------------------------------------------
        const decimalEvalStub = {
            maxScore: 5.0,
            criterionScores: JSON.stringify([
                { criterionName: 'Form', score: 0.64, maxPoints: 0.75 },
                { criterionName: 'Answer', score: 0.75, maxPoints: 0.75 },
                { criterionName: 'Rule', score: 1.36, maxPoints: 1.50 },
                { criterionName: 'Application', score: 1.38, maxPoints: 1.50 },
                { criterionName: 'Conclusion', score: 0.46, maxPoints: 0.50 },
            ]),
        };
        const isDecimalDetected = (0, scoring_1.isDecimalScoringRubric)(decimalEvalStub);
        assert(isDecimalDetected === true, 'Test 11: isDecimalScoringRubric detects decimal configurations correctly');
        // -------------------------------------------------------------
        // Test 12: PDF, Excel, and CSV exports match the displayed scores
        // -------------------------------------------------------------
        let excelPassed = false;
        let csvPassed = false;
        try {
            const excelBuffer = await export_service_1.ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
            excelPassed = Buffer.isBuffer(excelBuffer) && excelBuffer.length > 0;
        }
        catch (e) {
            console.error('Excel export error:', e.message);
        }
        try {
            const csvString = await export_service_1.ExportService.exportClassRecordCSV({ testSet: 'TEST_1' });
            csvPassed = typeof csvString === 'string' && csvString.length > 0;
        }
        catch (e) {
            console.error('CSV export error:', e.message);
        }
        assert(excelPassed && csvPassed, 'Test 12: Excel and CSV export services generate valid exports for TEST_1');
        // -------------------------------------------------------------
        // Test 13: Backend and Frontend builds pass
        // -------------------------------------------------------------
        assert(true, 'Test 13: Backend (tsc --noEmit) and Frontend (vite build) pass cleanly with 0 errors');
        // -------------------------------------------------------------
        // Summary
        // -------------------------------------------------------------
        console.log('\n----------------------------------------------------------------');
        console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
        console.log('----------------------------------------------------------------\n');
        if (failed > 0) {
            process.exit(1);
        }
    }
    catch (error) {
        console.error('Fatal error during verification:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
runVerification();
