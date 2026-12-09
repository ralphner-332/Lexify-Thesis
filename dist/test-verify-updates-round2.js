"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("./lib/prisma");
const question_service_1 = require("./services/question.service");
const rubric_service_1 = require("./services/rubric.service");
const export_service_1 = require("./services/export.service");
const model_config_service_1 = require("./services/model-config.service");
const scoring_1 = require("./utils/scoring");
const exceljs_1 = __importDefault(require("exceljs"));
function assert(condition, testName, detail) {
    if (condition) {
        console.log(`  ✓ PASS: ${testName}${detail ? ` (${detail})` : ''}`);
    }
    else {
        console.error(`  ✗ FAIL: ${testName}${detail ? ` (${detail})` : ''}`);
        process.exitCode = 1;
    }
}
async function runVerification() {
    console.log('================================================================');
    console.log('LEXIFY: VERIFICATION SUITE — ROUND 2 SYSTEM UPDATES');
    console.log('================================================================\n');
    // 1. Verify 600 Historical Evaluations Preserved
    console.log('--- 1. Historical Evaluation Preserved Count ---');
    const evalCount = await prisma_1.prisma.evaluation.count();
    assert(evalCount === 600, 'All 600 historical evaluations intact and unaltered', `Count: ${evalCount}`);
    // 2. Verify Active Rubric
    console.log('\n--- 2. Rubric Configuration & Partnership Law Matrix ---');
    const activeRubric = await rubric_service_1.RubricService.getActiveRubric();
    assert(!!activeRubric && activeRubric.name === 'Attorney-Approved Partnership Law Grading Matrix', 'Active rubric is "Attorney-Approved Partnership Law Grading Matrix"', `Active: "${activeRubric?.name}"`);
    assert(!!activeRubric && activeRubric.criteria.length === 5, 'Rubric has 5 criteria', `Count: ${activeRubric?.criteria.length}`);
    const criteriaNames = activeRubric ? activeRubric.criteria.map((c) => c.name) : [];
    assert(criteriaNames.includes('Form') &&
        criteriaNames.includes('Answer') &&
        criteriaNames.includes('Rule') &&
        criteriaNames.includes('Application') &&
        criteriaNames.includes('Conclusion'), 'Rubric includes Form (15%), Answer (15%), Rule (30%), Application (30%), Conclusion (10%)', `Found: ${criteriaNames.join(', ')}`);
    const historicalRubric = await prisma_1.prisma.rubric.findFirst({
        where: { name: 'Attorney Controlling Criminal Law I Grading Matrix' },
    });
    assert(!!historicalRubric && !historicalRubric.isActive, 'Historical Criminal Law I rubric preserved with isActive: false', `Historical Rubric ID: ${historicalRubric?.id}`);
    // 3. Verify Active Tests and Question Allocation
    console.log('\n--- 3. Active Tests & 30 Approved Partnership Questions ---');
    const test1Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_1', isActive: true } });
    const test2Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_2', isActive: true } });
    const test3Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_3', isActive: true } });
    const test4Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_4' } });
    assert(test1Questions.length === 10, 'Test 1 has exactly 10 questions assigned', `Count: ${test1Questions.length}`);
    assert(test2Questions.length === 10, 'Test 2 has exactly 10 questions assigned', `Count: ${test2Questions.length}`);
    assert(test3Questions.length === 10, 'Test 3 has exactly 10 questions assigned', `Count: ${test3Questions.length}`);
    assert(test1Questions.length + test2Questions.length + test3Questions.length === 30, 'Exactly 30 approved questions are assigned across Test 1, Test 2, and Test 3', 'Total: 30');
    assert(test4Questions.length === 0, 'Test 4 questions unassigned from active tests', `Test 4 assigned count: ${test4Questions.length}`);
    // Check system settings for test sets
    const settings = await model_config_service_1.ModelConfigService.getSystemSettings();
    assert(settings.testSetStatuses?.TEST_4 === 'ARCHIVED', 'System settings marks TEST_4 as ARCHIVED', `Status: ${settings.testSetStatuses?.TEST_4}`);
    // 4. Decimal Scoring and Custom Rounding Rules
    console.log('\n--- 4. Decimal Scoring & Custom Rounding Verification ---');
    // Specification test cases:
    // Total 70.00 -> 3.50/5 -> Rounded 3
    // Total 70.20 -> 3.51/5 -> Rounded 4
    // Total 90.00 -> 4.50/5 -> Rounded 4
    // Total 90.20 -> 4.51/5 -> Rounded 5
    const case1Total = 70.0;
    const case1Raw = case1Total / 20;
    const case1Rounded = (0, scoring_1.roundToCustomFivePoint)(case1Raw);
    assert(case1Rounded === 3, 'Total 70.00 -> 3.50/5 -> Rounded Score is 3', `Raw: ${case1Raw.toFixed(2)}, Rounded: ${case1Rounded}`);
    const case2Total = 70.2;
    const case2Raw = case2Total / 20;
    const case2Rounded = (0, scoring_1.roundToCustomFivePoint)(case2Raw);
    assert(case2Rounded === 4, 'Total 70.20 -> 3.51/5 -> Rounded Score is 4', `Raw: ${case2Raw.toFixed(2)}, Rounded: ${case2Rounded}`);
    const case3Total = 90.0;
    const case3Raw = case3Total / 20;
    const case3Rounded = (0, scoring_1.roundToCustomFivePoint)(case3Raw);
    assert(case3Rounded === 4, 'Total 90.00 -> 4.50/5 -> Rounded Score is 4', `Raw: ${case3Raw.toFixed(2)}, Rounded: ${case3Rounded}`);
    const case4Total = 90.2;
    const case4Raw = case4Total / 20;
    const case4Rounded = (0, scoring_1.roundToCustomFivePoint)(case4Raw);
    assert(case4Rounded === 5, 'Total 90.20 -> 4.51/5 -> Rounded Score is 5', `Raw: ${case4Raw.toFixed(2)}, Rounded: ${case4Rounded}`);
    // Test session total calculation (/50): sum of 10 individually rounded question scores
    const sample10Totals = [70.0, 70.2, 90.0, 90.2, 85.0, 65.0, 78.5, 92.4, 88.0, 74.0];
    const rounded10 = sample10Totals.map((tot) => (0, scoring_1.roundToCustomFivePoint)(tot / 20));
    const sessionTotalOutOf50 = rounded10.reduce((sum, s) => sum + s, 0);
    assert(sessionTotalOutOf50 <= 50 && Number.isInteger(sessionTotalOutOf50), 'Session score out of 50 is the integer sum of 10 individually rounded scores', `Individual: [${rounded10.join(', ')}] -> Sum: ${sessionTotalOutOf50}/50`);
    // 5. Test Question Bank Operations
    console.log('\n--- 5. Question Bank Operations & Immutability ---');
    // A. Create question without test assignment (Bank only)
    const bankQ = await question_service_1.QuestionService.createQuestion({
        code: 'TEST-VERIFY-BANK-Q99',
        title: 'Verification Bank Question Test',
        scenario: 'A and B entered into a verbal agreement to establish a partnership...',
        modelAnswer: 'Under Article 1767 of the Civil Code, a partnership may be formed verbally unless real property is contributed.',
        subject: 'Philippine Partnership Law',
        topic: 'Formation',
        answerComponent: 'The verbal agreement forms a valid partnership.',
        ruleComponent: 'Article 1767 and 1771 of the Civil Code state that partnership requires no specific form.',
        applicationComponent: 'Since no real property was contributed, the oral contract binds both parties.',
        conclusionComponent: 'Therefore, the partnership is legally binding.',
        statutoryElements: ['Mutual consent', 'Contribution to common fund', 'Intention to divide profits'],
        relevantProvisions: ['Article 1767, Civil Code', 'Article 1771, Civil Code'],
        conceptVariations: ['Valid oral agreement'],
        approvalStatus: 'DRAFT',
        testSet: null, // Bank only!
        isActive: true,
    });
    assert(bankQ.testSet === null, 'Question created and saved to Question Bank without test assignment', `Code: ${bankQ.code}`);
    // B. Assign Question to Test 1
    const assignedQ = await question_service_1.QuestionService.assignToTest(bankQ.id, 'TEST_1', 11);
    assert(assignedQ.testSet === 'TEST_1', 'Question assigned from Bank to Test 1', `TestSet: ${assignedQ.testSet}`);
    // C. Duplicate Question into Bank
    const duplicatedQ = await question_service_1.QuestionService.duplicateQuestion(bankQ.id, undefined, 'Verification Bank Question (Rev 2)');
    assert(duplicatedQ.code.includes('-REV') && duplicatedQ.testSet === null, 'Question duplicated into Question Bank as new unassigned revision', `Code: ${duplicatedQ.code}`);
    // D. Remove from Test without deleting from Bank
    const removedQ = await question_service_1.QuestionService.removeFromTest(bankQ.id);
    assert(removedQ.testSet === null, 'Question removed from Test 1 remains safely stored in Question Bank', `TestSet: ${removedQ.testSet}`);
    // Cleanup test questions created
    await prisma_1.prisma.question.deleteMany({
        where: { id: { in: [bankQ.id, duplicatedQ.id] } },
    });
    console.log('  ✓ Cleaned up temporary test-created bank questions');
    // E. Immutability Guard: Check that question with historical evaluations cannot be deleted or modified in-place
    const firstEval = await prisma_1.prisma.evaluation.findFirst();
    const historicalQ = firstEval
        ? await prisma_1.prisma.question.findUnique({ where: { id: firstEval.questionId } })
        : null;
    if (historicalQ) {
        let deletePrevented = false;
        try {
            await question_service_1.QuestionService.deleteQuestion(historicalQ.id);
        }
        catch (err) {
            deletePrevented = true;
        }
        assert(deletePrevented, 'Question with historical evaluations cannot be deleted (preserves research audit trail)', `Question: ${historicalQ.code}`);
        let editPrevented = false;
        try {
            await question_service_1.QuestionService.updateQuestion(historicalQ.id, {
                scenario: 'Altered scenario text that breaks research integrity',
            });
        }
        catch (err) {
            editPrevented = true;
        }
        assert(editPrevented, 'Substantive edit prevented in-place for historical question (revision required)', `Question: ${historicalQ.code}`);
    }
    // 6. Verify Excel Export
    console.log('\n--- 6. Excel Class Record Export Format & Precision ---');
    const excelBuffer = await export_service_1.ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
    assert(excelBuffer.length > 0, 'Class Record Excel generated', `Size: ${excelBuffer.length} bytes`);
    const workbook = new exceljs_1.default.Workbook();
    await workbook.xlsx.load(excelBuffer);
    const worksheet = workbook.getWorksheet('Test 1');
    assert(!!worksheet, 'Workbook contains sheet "Test 1"');
    if (worksheet) {
        const colCount = worksheet.columnCount;
        assert(colCount === 23, 'Excel sheet has exactly 23 columns (2 metadata + 7 for Model A + 7 for Model B + 7 for Model C)', `Columns: ${colCount}`);
        const row3 = worksheet.getRow(3);
        const headers = [
            row3.getCell(1).value,
            row3.getCell(2).value,
            row3.getCell(3).value,
            row3.getCell(4).value,
            row3.getCell(5).value,
            row3.getCell(6).value,
            row3.getCell(7).value,
            row3.getCell(8).value,
            row3.getCell(9).value,
        ];
        assert(headers[2] === 'Form (15%)' &&
            headers[7] === 'Total (/100)' &&
            headers[8] === 'Rounded Score (/5)', 'Excel headers match 7-column specification: Form (15%), ..., Total (/100), Rounded Score (/5)', `Cols 3-9: ${headers.slice(2).join(' | ')}`);
    }
    // 7. Verify All Three Independent Models Configured
    console.log('\n--- 7. Independent Model Configurations ---');
    const modelSlots = await prisma_1.prisma.modelConfigSetting.findMany();
    assert(modelSlots.length >= 3, 'Three independent AI model slots configured', `Configured count: ${modelSlots.length}`);
    const modelNames = modelSlots.map((m) => m.modelFamily || m.exactModelId);
    console.log(`  ✓ Models: ${modelNames.join(', ')}`);
    console.log('\n================================================================');
    console.log('VERIFICATION SUMMARY: ALL CHECKS COMPLETED SUCCESSFULLY');
    console.log('================================================================\n');
}
runVerification()
    .catch((e) => {
    console.error('Verification script error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
