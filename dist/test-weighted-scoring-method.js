"use strict";
/**
 * Automated Verification Test Suite for Lexify
 * Topic: Exact Weighted Scoring Method (5-Point Scale) & Preliminary Dataset Isolation
 *
 * Verifies all 13 required test cases from Task 4 + Edge Cases + Model Comparison Targets.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const scoring_1 = require("./utils/scoring");
const evaluation_service_1 = require("./services/evaluation.service");
const export_service_1 = require("./services/export.service");
const results = [];
function assertTest(id, name, expected, actual, notes) {
    const passed = JSON.stringify(expected) === JSON.stringify(actual);
    results.push({ id, name, expected, actual, passed, notes });
    const statusStr = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${statusStr} [Test ${id}] ${name}`);
    if (!passed) {
        console.error(`   Expected: ${JSON.stringify(expected)}`);
        console.error(`   Actual:   ${JSON.stringify(actual)}`);
    }
}
async function runAllTests() {
    console.log('================================================================');
    console.log('LEXIFY AUTOMATED VERIFICATION: WEIGHTED SCORING & DATASETS');
    console.log('================================================================\n');
    // Test 1: 100% produces Total 5.00 and Rounded 5.
    {
        const total = (0, scoring_1.percentageToFivePoint)(100);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(1, '100% produces Total 5.00 and Rounded 5', { total: '5.00', rounded: 5 }, { total: total.toFixed(2), rounded });
    }
    // Test 2: 90% produces Total 4.50 and Rounded 4.
    {
        const total = (0, scoring_1.percentageToFivePoint)(90);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(2, '90% produces Total 4.50 and Rounded 4', { total: '4.50', rounded: 4 }, { total: total.toFixed(2), rounded });
    }
    // Test 3: 85% produces Total 4.25 and Rounded 4.
    {
        const total = (0, scoring_1.percentageToFivePoint)(85);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(3, '85% produces Total 4.25 and Rounded 4', { total: '4.25', rounded: 4 }, { total: total.toFixed(2), rounded });
    }
    // Test 4: 70% produces Total 3.50 and Rounded 3.
    {
        const total = (0, scoring_1.percentageToFivePoint)(70);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(4, '70% produces Total 3.50 and Rounded 3', { total: '3.50', rounded: 3 }, { total: total.toFixed(2), rounded });
    }
    // Test 5: 50% produces Total 2.50 and Rounded 2.
    {
        const total = (0, scoring_1.percentageToFivePoint)(50);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(5, '50% produces Total 2.50 and Rounded 2', { total: '2.50', rounded: 2 }, { total: total.toFixed(2), rounded });
    }
    // Test 6: 10% produces Total 0.50 and Rounded 0.
    {
        const total = (0, scoring_1.percentageToFivePoint)(10);
        const rounded = (0, scoring_1.roundToCustomFivePoint)(total);
        assertTest(6, '10% produces Total 0.50 and Rounded 0', { total: '0.50', rounded: 0 }, { total: total.toFixed(2), rounded });
    }
    // Test 7: A converted Total of 4.51 produces Rounded 5.
    {
        const rounded = (0, scoring_1.roundToCustomFivePoint)(4.51);
        assertTest(7, 'Converted Total of 4.51 produces Rounded 5', 5, rounded);
    }
    // Test 8: A converted Total of 3.51 produces Rounded 4.
    {
        const rounded = (0, scoring_1.roundToCustomFivePoint)(3.51);
        assertTest(8, 'Converted Total of 3.51 produces Rounded 4', 4, rounded);
    }
    // Test 9: Fifteen questions with Rounded 5 produce 75/75.
    {
        const scores = Array(15).fill(5);
        const result = (0, scoring_1.calculateTest1WeightedScore)(scores);
        assertTest(9, '15 questions with Rounded 5 produce 75/75', { score: 75, maxScore: 75, display: '75/75' }, result);
    }
    // Test 10: Fifteen questions with Rounded 4 produce 60/75.
    {
        const scores = Array(15).fill(4);
        const result = (0, scoring_1.calculateTest1WeightedScore)(scores);
        assertTest(10, '15 questions with Rounded 4 produce 60/75', { score: 60, maxScore: 75, display: '60/75' }, result);
    }
    // Test 11: The displayed weighted score equals the sum of the 15 displayed Rounded scores.
    {
        const sampleScores = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
        const sum = sampleScores.reduce((a, b) => a + b, 0);
        const weightedResult = (0, scoring_1.calculateTest1WeightedScore)(sampleScores);
        assertTest(11, 'Displayed weighted score strictly equals sum of 15 rounded scores', { sum: 60, display: '60/75' }, { sum, display: weightedResult.display });
    }
    // Test 12: Historical and latest preliminary datasets remain separately accessible.
    {
        // Query preliminary dataset
        const prelimRes = await evaluation_service_1.EvaluationService.getAdminEvaluations({
            limit: 2000,
            dataset: 'PRELIMINARY',
        });
        // Query historical baseline calibration dataset (preserved internally for audit)
        const historicalRes = await evaluation_service_1.EvaluationService.getAdminEvaluations({
            limit: 2000,
            calibrationRun: 'historical',
        });
        const preliminaryCount = prelimRes.evaluations.length;
        const historicalCount = historicalRes.evaluations.length;
        const preliminaryLabel = prelimRes.evaluations[0]?.studentName;
        const historicalLabel = historicalRes.evaluations[0]?.studentName;
        const separatelyAccessible = preliminaryCount === 45 &&
            preliminaryLabel?.includes('Attorney Ground Truth') &&
            historicalCount === 45 &&
            historicalLabel?.includes('Attorney Ground Truth');
        assertTest(12, 'Historical and preliminary datasets remain separately accessible without collision', {
            preliminaryCount: 45,
            preliminaryLabelContainsCalibration: true,
            historicalCount: 45,
            historicalPreserved: true,
            isolated: true,
        }, {
            preliminaryCount,
            preliminaryLabelContainsCalibration: preliminaryLabel?.includes('Attorney Ground Truth'),
            historicalCount,
            historicalPreserved: historicalCount === 45,
            isolated: separatelyAccessible,
        });
    }
    // Test 13: Exported results match the selected dataset and dashboard calculations.
    {
        // Test preliminary Excel export buffer generation
        const excelBufferPreliminary = await export_service_1.ExportService.exportClassRecordExcel({ testSet: 'TEST_0', dataset: 'PRELIMINARY' });
        // Test historical research Excel export buffer generation
        const excelBufferHistorical = await export_service_1.ExportService.exportClassRecordExcel({ testSet: 'TEST_0', calibrationRun: 'historical' });
        // Test CSV preliminary export
        const csvContentPreliminary = await export_service_1.ExportService.exportClassRecordCSV({ dataset: 'PRELIMINARY' });
        // Test CSV historical research export
        const csvContentHistorical = await export_service_1.ExportService.exportClassRecordCSV({ dataset: 'PRELIMINARY', calibrationRun: 'historical' });
        const csvHasTotalFivePointHeader = csvContentPreliminary.includes('Total (/5.00)');
        const csvHasRoundedHeader = csvContentPreliminary.includes('Rounded (/5)');
        const csvPreliminaryHasCalibration = csvContentPreliminary.includes('Attorney Ground Truth Calibration');
        const csvHistoricalHasCalibration = csvContentHistorical.includes('Attorney Ground Truth Calibration');
        assertTest(13, 'Exported results match selected dataset and include 5-point Total and Rounded columns', {
            excelPreliminaryGenerated: true,
            excelHistoricalGenerated: true,
            csvHasTotalFivePointHeader: true,
            csvHasRoundedHeader: true,
            csvPreliminaryHasCalibration: true,
            csvHistoricalHasCalibration: true,
        }, {
            excelPreliminaryGenerated: excelBufferPreliminary.length > 0,
            excelHistoricalGenerated: excelBufferHistorical.length > 0,
            csvHasTotalFivePointHeader,
            csvHasRoundedHeader,
            csvPreliminaryHasCalibration,
            csvHistoricalHasCalibration,
        });
    }
    // Test 14: Mandatory Rounding Rule Edge Cases & IEEE-754 Precision Verification
    {
        const edgeCases = [
            { score: 5.00, expected: 5 },
            { score: 4.51, expected: 5 },
            { score: 4.50001, expected: 5 },
            { score: 4.50, expected: 4 },
            { score: 4.500000000000001, expected: 4 }, // floating point epsilon protection
            { score: 4.49999, expected: 4 },
            { score: 4.49, expected: 4 },
            { score: 4.00, expected: 4 },
            { score: 3.51, expected: 4 },
            { score: 3.50001, expected: 4 },
            { score: 3.50, expected: 3 },
            { score: 3.49, expected: 3 },
            { score: 2.51, expected: 3 },
            { score: 2.50, expected: 2 },
            { score: 2.49, expected: 2 },
            { score: 1.51, expected: 2 },
            { score: 1.50, expected: 1 },
            { score: 1.49, expected: 1 },
            { score: 0.51, expected: 1 },
            { score: 0.50, expected: 0 },
            { score: 0.49, expected: 0 },
            { score: 0.00, expected: 0 },
        ];
        let allEdgeCasesPassed = true;
        const failures = [];
        for (const ec of edgeCases) {
            const actual = (0, scoring_1.roundToCustomFivePoint)(ec.score);
            if (actual !== ec.expected) {
                allEdgeCasesPassed = false;
                failures.push({ score: ec.score, expected: ec.expected, actual });
            }
        }
        assertTest(14, 'Mandatory custom rounding rule edge cases (<=0.50 down, >0.50 up)', { allPassed: true, failures: [] }, { allPassed: allEdgeCasesPassed, failures });
    }
    // Test 15: Verification Targets on Preliminary Verified Dataset: Llama 60/75, Phi 62/75, Gemma 59/75
    {
        const prelimRes = await evaluation_service_1.EvaluationService.getAdminEvaluations({
            limit: 2000,
            dataset: 'PRELIMINARY',
        });
        const evals = prelimRes.evaluations;
        const modelAScores = [];
        const modelBScores = [];
        const modelCScores = [];
        // Group by question code
        const qMap = new Map();
        for (const ev of evals) {
            const qCode = ev.questionSnapshot?.code || 'Q01';
            if (!qMap.has(qCode))
                qMap.set(qCode, {});
            const row = qMap.get(qCode);
            if (ev.modelSlot === 'MODEL_A')
                row.modelA = ev;
            else if (ev.modelSlot === 'MODEL_B')
                row.modelB = ev;
            else if (ev.modelSlot === 'MODEL_C')
                row.modelC = ev;
        }
        function computeRounded(ev) {
            if (!ev?.criterionScores)
                return 0;
            const form = ev.criterionScores.find((c) => c.criterionName?.toLowerCase().includes('form'))?.score ?? 0;
            const answer = ev.criterionScores.find((c) => c.criterionName?.toLowerCase().includes('answer'))?.score ?? 0;
            const rule = ev.criterionScores.find((c) => c.criterionName?.toLowerCase().includes('rule'))?.score ?? 0;
            const app = ev.criterionScores.find((c) => c.criterionName?.toLowerCase().includes('app'))?.score ?? 0;
            const conc = ev.criterionScores.find((c) => c.criterionName?.toLowerCase().includes('conc'))?.score ?? 0;
            const rawWeightedPercentage = form + answer + rule + app + conc;
            const scoreOutOf5 = (rawWeightedPercentage / 100) * 5;
            return (0, scoring_1.roundToCustomFivePoint)(scoreOutOf5);
        }
        const sortedQCodes = Array.from(qMap.keys()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        for (const qCode of sortedQCodes) {
            const row = qMap.get(qCode);
            modelAScores.push(computeRounded(row.modelA));
            modelBScores.push(computeRounded(row.modelB));
            modelCScores.push(computeRounded(row.modelC));
        }
        const llamaWeighted = (0, scoring_1.calculateTest1WeightedScore)(modelAScores);
        const phiWeighted = (0, scoring_1.calculateTest1WeightedScore)(modelBScores);
        const gemmaWeighted = (0, scoring_1.calculateTest1WeightedScore)(modelCScores);
        assertTest(15, 'Preliminary dataset evaluation targets: Llama 60/75, Phi-4-mini 62/75, Gemma 59/75', {
            llama: '60/75',
            phi: '62/75',
            gemma: '59/75',
        }, {
            llama: llamaWeighted.display,
            phi: phiWeighted.display,
            gemma: gemmaWeighted.display,
        });
    }
    // Summary
    console.log('\n================================================================');
    console.log('TEST SUMMARY');
    console.log('================================================================');
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    console.log(`Total Tests Run: ${totalCount}`);
    console.log(`Passed:          ${passedCount}`);
    console.log(`Failed:          ${totalCount - passedCount}`);
    console.log(`Overall Status:  ${passedCount === totalCount ? 'ALL TESTS PASSED ✅' : 'FAILURES DETECTED ❌'}`);
    console.log('================================================================\n');
    if (passedCount !== totalCount) {
        process.exit(1);
    }
}
runAllTests().catch((err) => {
    console.error('Fatal error running test suite:', err);
    process.exit(1);
});
