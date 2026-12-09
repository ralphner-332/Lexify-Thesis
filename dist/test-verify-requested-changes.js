"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("./lib/prisma");
const rubric_service_1 = require("./services/rubric.service");
const export_service_1 = require("./services/export.service");
const scoring_1 = require("./utils/scoring");
const exceljs_1 = __importDefault(require("exceljs"));
async function runVerification() {
    console.log('\n================================================================');
    console.log('   LEXIFY SYSTEM CHANGES: AUTOMATED VERIFICATION SUITE');
    console.log('================================================================\n');
    let passedTests = 0;
    let totalTests = 0;
    function assert(condition, testName, detail) {
        totalTests++;
        if (condition) {
            console.log(`[PASS] Test ${totalTests}: ${testName}`);
            if (detail)
                console.log(`       -> ${detail}`);
            passedTests++;
        }
        else {
            console.error(`[FAIL] Test ${totalTests}: ${testName}`);
            if (detail)
                console.error(`       -> ${detail}`);
        }
    }
    // -------------------------------------------------------------
    // Test 1: Verify Custom Rounding Rule
    // <= 0.50 rounds down, > 0.50 rounds up
    // -------------------------------------------------------------
    console.log('\n--- 1. Testing Custom Rounding Logic ---');
    assert((0, scoring_1.roundToCustomFivePoint)(3.50) === 3, '3.50 rounds down to 3', `Result: ${(0, scoring_1.roundToCustomFivePoint)(3.50)}`);
    assert((0, scoring_1.roundToCustomFivePoint)(3.51) === 4, '3.51 rounds up to 4', `Result: ${(0, scoring_1.roundToCustomFivePoint)(3.51)}`);
    assert((0, scoring_1.roundToCustomFivePoint)(4.50) === 4, '4.50 rounds down to 4', `Result: ${(0, scoring_1.roundToCustomFivePoint)(4.50)}`);
    assert((0, scoring_1.roundToCustomFivePoint)(4.51) === 5, '4.51 rounds up to 5', `Result: ${(0, scoring_1.roundToCustomFivePoint)(4.51)}`);
    assert((0, scoring_1.percentageToCustomFivePoint)(70.0) === 3, '70% (3.50/5) rounds down to 3', `Result: ${(0, scoring_1.percentageToCustomFivePoint)(70.0)}`);
    assert((0, scoring_1.percentageToCustomFivePoint)(70.2) === 4, '70.2% (3.51/5) rounds up to 4', `Result: ${(0, scoring_1.percentageToCustomFivePoint)(70.2)}`);
    // -------------------------------------------------------------
    // Test 2: Database Integrity Check
    // Ensure 600 historical evaluations and student records are intact
    // -------------------------------------------------------------
    console.log('\n--- 2. Testing Database Integrity & Historical Evaluations ---');
    const totalEvals = await prisma_1.prisma.evaluation.count();
    const v1Evals = await prisma_1.prisma.evaluation.count({ where: { isDemo: false } });
    const v2Evals = await prisma_1.prisma.evaluation.count({ where: { isDemo: true } });
    assert(totalEvals === 600, 'All 600 evaluation records remain strictly intact', `Total: ${totalEvals} (V1: ${v1Evals}, V2: ${v2Evals})`);
    assert(v1Evals === 300, '300 V1 Research evaluations intact', `Count: ${v1Evals}`);
    assert(v2Evals === 300, '300 V2 Retest/Demo evaluations intact', `Count: ${v2Evals}`);
    // -------------------------------------------------------------
    // Test 3: Rubric Management & Weight Validation
    // -------------------------------------------------------------
    console.log('\n--- 3. Testing Rubric Creation & Weight Validation ---');
    // Attempt to create a rubric with invalid weight (sum = 90%)
    let invalidWeightErrorCaught = false;
    try {
        await rubric_service_1.RubricService.createRubric({
            name: 'Test Invalid Rubric',
            description: 'Weights sum to 90%',
            criteria: [
                { name: 'Form', description: 'desc', weightPercent: 30, maxPoints: 30 },
                { name: 'Rule', description: 'desc', weightPercent: 60, maxPoints: 60 },
            ],
        });
    }
    catch (err) {
        invalidWeightErrorCaught = true;
    }
    assert(invalidWeightErrorCaught, 'Rejects rubric creation when weights sum != 100%');
    // Create a valid named rubric (sum = 100%)
    const newRubric = await rubric_service_1.RubricService.createRubric({
        name: 'Research Iteration V3 Test Rubric',
        description: 'Created for testing multiple named rubrics',
        scoringInstructions: 'Evaluate legal syllogism with strict elements checking.',
        isActive: false,
        isDefault: false,
        criteria: [
            { name: 'Form', description: 'ARAC format', weightPercent: 15, maxPoints: 15 },
            { name: 'Answer', description: 'Direct answer', weightPercent: 15, maxPoints: 15 },
            { name: 'Rule', description: 'Statutory basis', weightPercent: 30, maxPoints: 30 },
            { name: 'Application', description: 'Facts to law', weightPercent: 30, maxPoints: 30 },
            { name: 'Conclusion', description: 'Final disposition', weightPercent: 10, maxPoints: 10 },
        ],
    });
    assert(!!newRubric.id, 'Successfully created valid new rubric with 100% criteria weight', `ID: ${newRubric.id}`);
    assert(newRubric.scoringInstructions === 'Evaluate legal syllogism with strict elements checking.', 'Persisted scoring instructions correctly');
    // Verify listRubrics includes the new rubric
    const rubricList = await rubric_service_1.RubricService.listRubrics();
    assert(rubricList.some((r) => r.id === newRubric.id), 'New rubric appears in listed rubrics');
    // -------------------------------------------------------------
    // Test 4: Testing Immutability Guard on Historical Rubrics
    // -------------------------------------------------------------
    console.log('\n--- 4. Testing Immutability Guard on Historical Rubrics ---');
    let mutationBlocked = false;
    try {
        // Attempt to mutate default-criminal-law-rubric which has 600 evaluations
        await rubric_service_1.RubricService.updateRubric('default-criminal-law-rubric', {
            name: 'Mutated Historical Rubric',
        });
    }
    catch (err) {
        mutationBlocked = true;
    }
    assert(mutationBlocked, 'Blocked direct mutation of rubric already used in submitted evaluations');
    // -------------------------------------------------------------
    // Test 5: Testing Rubric Duplication / New Revision
    // -------------------------------------------------------------
    console.log('\n--- 5. Testing Rubric Duplication ---');
    const duplicated = await rubric_service_1.RubricService.duplicateRubric('default-criminal-law-rubric', 'Attorney Controlling ARAC Matrix (Revision 2)');
    assert(duplicated.name === 'Attorney Controlling ARAC Matrix (Revision 2)', 'Successfully duplicated historical rubric into editable new revision', `Name: ${duplicated.name}`);
    assert(duplicated.criteria.length === 5, 'Duplicated rubric preserves all 5 ARAC criteria');
    // Verify the new duplicate is editable because it has 0 evaluations
    const updatedDuplicate = await rubric_service_1.RubricService.updateRubric(duplicated.id, {
        description: 'Updated description on new revision',
    });
    assert(updatedDuplicate?.description === 'Updated description on new revision', 'Editable revision can be updated safely without affecting historical rubrics');
    // -------------------------------------------------------------
    // Test 6: Testing Setting Active Rubric
    // -------------------------------------------------------------
    console.log('\n--- 6. Testing Active Rubric Activation ---');
    await rubric_service_1.RubricService.setActiveRubric(duplicated.id);
    const activeAfterSet = await rubric_service_1.RubricService.getActiveRubric();
    assert(activeAfterSet?.id === duplicated.id, 'Target rubric marked active successfully');
    // Switch back to original default rubric to leave research setup pristine
    await rubric_service_1.RubricService.setActiveRubric('default-criminal-law-rubric');
    const restoredActive = await rubric_service_1.RubricService.getActiveRubric();
    assert(restoredActive?.id === 'default-criminal-law-rubric', 'Restored default rubric as active for research integrity');
    // Clean up the temporary test rubrics
    await prisma_1.prisma.rubricCriterion.deleteMany({ where: { rubricId: { in: [newRubric.id, duplicated.id] } } });
    await prisma_1.prisma.rubric.deleteMany({ where: { id: { in: [newRubric.id, duplicated.id] } } });
    // -------------------------------------------------------------
    // Test 7: Testing Excel Export with 23 Columns & Rounded Scores
    // -------------------------------------------------------------
    console.log('\n--- 7. Testing Excel Class Record Export (23 Columns) ---');
    const excelBuffer = await export_service_1.ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
    assert(excelBuffer.length > 0, 'Class Record Excel generated successfully', `Size: ${excelBuffer.length} bytes`);
    const workbook = new exceljs_1.default.Workbook();
    await workbook.xlsx.load(excelBuffer);
    const worksheet = workbook.getWorksheet('Test 1');
    assert(!!worksheet, 'Workbook contains "Test 1" sheet');
    if (worksheet) {
        // Check column count in row 3
        const row3 = worksheet.getRow(3);
        const colCount = worksheet.columnCount;
        assert(colCount === 23, 'Worksheet has exactly 23 columns (2 metadata + 7 for each of 3 models)', `Columns: ${colCount}`);
        // Verify Row 3 Header Values
        const row3Values = [];
        row3.eachCell((cell) => {
            row3Values.push(String(cell.value || ''));
        });
        const hasLlamaRounded = row3Values.includes('Rounded (/5)');
        assert(hasLlamaRounded, 'Row 3 contains "Rounded (/5)" column headers');
        // Find student block and verify /50 weighted score row
        let foundWeightedScoreRow = false;
        let scoreCellValues = [];
        worksheet.eachRow((row) => {
            const cell1Val = String(row.getCell(1).value || '');
            if (cell1Val.includes('WEIGHTED SCORE')) {
                foundWeightedScoreRow = true;
                scoreCellValues = [
                    String(row.getCell(9).value || ''),
                    String(row.getCell(16).value || ''),
                    String(row.getCell(23).value || ''),
                ];
            }
        });
        assert(foundWeightedScoreRow, 'Found "WEIGHTED SCORE [SUM OF Q01–Q15]" row in Excel export');
        assert(scoreCellValues.every((v) => v.endsWith('/75')), 'Weighted score cells display final score out of 75 (/75) for all 3 models', `Scores: Llama=${scoreCellValues[0]}, Phi=${scoreCellValues[1]}, Gemma=${scoreCellValues[2]}`);
    }
    // -------------------------------------------------------------
    // Summary
    // -------------------------------------------------------------
    console.log('\n================================================================');
    console.log(`   VERIFICATION COMPLETE: ${passedTests}/${totalTests} TESTS PASSED (${((passedTests / totalTests) * 100).toFixed(0)}%)`);
    console.log('================================================================\n');
    if (passedTests === totalTests) {
        process.exit(0);
    }
    else {
        process.exit(1);
    }
}
runVerification().catch((err) => {
    console.error('Verification failed with error:', err);
    process.exit(1);
});
