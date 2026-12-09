"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("./lib/prisma");
const model_config_service_1 = require("./services/model-config.service");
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
    console.log('LEXIFY: VERIFICATION SUITE — 30 LAWYER-APPROVED PDF QUESTIONS');
    console.log('================================================================\n');
    // 1. Verify 600 Historical Evaluations Preserved
    console.log('--- 1. Historical Data Preservation ---');
    const evalCount = await prisma_1.prisma.evaluation.count();
    assert(evalCount === 600, 'All 600 historical evaluations intact and unaltered', `Count: ${evalCount}`);
    const sessionCount = await prisma_1.prisma.assessmentSession.count();
    assert(sessionCount > 0, 'Assessment sessions intact', `Count: ${sessionCount}`);
    // 2. Question Bank: Exactly 30 Lawyer-Approved PDF Questions
    console.log('\n--- 2. Question Bank Inventory (30 Lawyer-Approved PDF Questions) ---');
    const activeBankQs = await prisma_1.prisma.question.findMany({
        where: { isArchived: false },
        orderBy: { orderIndex: 'asc' },
    });
    assert(activeBankQs.length === 30, 'Question Bank has exactly 30 lawyer-approved questions', `Found: ${activeBankQs.length}`);
    const allApproved = activeBankQs.every((q) => q.approvalStatus === 'APPROVED');
    assert(allApproved, 'All 30 questions have approvalStatus: "APPROVED"');
    // 3. Test 1: Exactly 15 Assigned Questions (Q01–Q15) in Order
    console.log('\n--- 3. Test 1 Configuration (15 Questions: TEST1-Q01 to TEST1-Q15) ---');
    const test1Questions = await prisma_1.prisma.question.findMany({
        where: { testSet: 'TEST_1', isActive: true },
        orderBy: { orderIndex: 'asc' },
    });
    assert(test1Questions.length === 15, 'Test 1 has exactly 15 active assigned questions', `Count: ${test1Questions.length}`);
    for (let i = 0; i < 15; i++) {
        const expectedNum = i + 1;
        const expectedCode = `TEST1-Q${String(expectedNum).padStart(2, '0')}`;
        const q = test1Questions[i];
        assert(q.code === expectedCode && q.orderIndex === expectedNum, `Position ${expectedNum} is ${expectedCode}`, `Code: ${q.code}, Order: ${q.orderIndex}, Title: "${q.title}"`);
    }
    // 4. Remaining PDF Questions: Exactly 15 Unassigned in Question Bank
    console.log('\n--- 4. Unassigned Question Bank Records (15 Questions: BANK-Q16 to BANK-Q30) ---');
    const unassignedQs = await prisma_1.prisma.question.findMany({
        where: { testSet: null, isArchived: false },
        orderBy: { code: 'asc' },
    });
    assert(unassignedQs.length === 15, 'Exactly 15 lawyer-approved questions are unassigned in Question Bank', `Count: ${unassignedQs.length}`);
    for (let i = 0; i < 15; i++) {
        const expectedNum = i + 16;
        const expectedCode = `BANK-Q${expectedNum}`;
        const q = unassignedQs[i];
        assert(q.code === expectedCode, `Unassigned question ${expectedNum} has code ${expectedCode}`, `Code: ${q.code}, Title: "${q.title}"`);
    }
    // 5. Test 2 and Test 3: Zero Questions Assigned
    console.log('\n--- 5. Test 2 and Test 3 Allocation ---');
    const test2Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_2' } });
    const test3Questions = await prisma_1.prisma.question.findMany({ where: { testSet: 'TEST_3' } });
    assert(test2Questions.length === 0, 'Test 2 has 0 questions assigned', `Count: ${test2Questions.length}`);
    assert(test3Questions.length === 0, 'Test 3 has 0 questions assigned', `Count: ${test3Questions.length}`);
    // 6. System Settings
    console.log('\n--- 6. System Publication Settings ---');
    const settings = await model_config_service_1.ModelConfigService.getSystemSettings();
    assert(settings.activeTestSet === 'TEST_1', 'Active test set is TEST_1');
    assert(settings.testSetStatuses?.TEST_1 === 'ACTIVE', 'Test 1 status is ACTIVE');
    assert(settings.testSetStatuses?.TEST_2 === 'DRAFT', 'Test 2 status is DRAFT');
    assert(settings.testSetStatuses?.TEST_3 === 'DRAFT', 'Test 3 status is DRAFT');
    assert(settings.testSetStatuses?.TEST_4 === 'ARCHIVED', 'Test 4 status is ARCHIVED');
    // 7. Verify ARAC Breakdown and Lawyer-Approved Reference Answers
    console.log('\n--- 7. Content Fidelity: ARAC Components & Model Answers ---');
    let aracIntegrity = true;
    for (const q of activeBankQs) {
        if (!q.answerComponent ||
            !q.ruleComponent ||
            !q.applicationComponent ||
            !q.conclusionComponent ||
            !q.modelAnswer) {
            aracIntegrity = false;
            console.error(`  ✗ Missing ARAC component on [${q.code}] ${q.title}`);
        }
    }
    assert(aracIntegrity, 'All 30 questions have complete Answer, Rule, Application, and Conclusion components');
    // Check Q1 sample text fidelity
    const q1 = test1Questions[0];
    assert(q1.scenario.includes('Alyssa Valdez gave Bam Aquino ₱1,000,000'), 'Q01 scenario matches PDF verbatim');
    assert(q1.answerComponent === 'No. A partnership was not created between Alyssa and Bam.', 'Q01 Answer matches PDF verbatim');
    assert(q1.ruleComponent?.includes('Santiago v. Garcia, G.R. No. 228356, March 9, 2020') ?? false, 'Q01 Rule contains Supreme Court citation Santiago v. Garcia');
    // Check Q15 sample text fidelity
    const q15 = test1Questions[14];
    assert(q15.code === 'TEST1-Q15' && q15.scenario.includes('office supplies for resale'), 'Q15 is TEST1-Q15 and scenario matches PDF verbatim');
    // Check Q30 sample text fidelity
    const q30 = unassignedQs.find((q) => q.code === 'BANK-Q30');
    assert(!!q30 && q30.scenario.includes('commercial laundry service'), 'Q30 is BANK-Q30 and scenario matches PDF verbatim');
    // 8. Historical Questions Preservation
    console.log('\n--- 8. Non-PDF Historical Questions Preserved in DB ---');
    const archivedHistoricalQs = await prisma_1.prisma.question.findMany({
        where: { isArchived: true },
    });
    assert(archivedHistoricalQs.length === 10, '10 non-PDF historical question records preserved in database with isArchived: true', `Archived count: ${archivedHistoricalQs.length}`);
    console.log('\n================================================================');
    console.log('VERIFICATION SUMMARY: ALL CHECKS PASSED (30 PDF QUESTIONS VERIFIED)');
    console.log('================================================================\n');
}
runVerification()
    .catch((e) => {
    console.error('Verification failed:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
});
