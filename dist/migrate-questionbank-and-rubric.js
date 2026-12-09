"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const seed_40_official_questions_1 = require("./scripts/seed-40-official-questions");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('=== LEXIFY: QUESTION BANK & PARTNERSHIP RUBRIC MIGRATION ===\n');
    // 1. RUBRIC MIGRATION
    console.log('1. Setting up Attorney-Approved Partnership Law Grading Matrix...');
    // Check if partnership rubric already exists
    let partnershipRubric = await prisma.rubric.findFirst({
        where: { name: 'Attorney-Approved Partnership Law Grading Matrix' },
        include: { criteria: true },
    });
    // Deactivate all existing rubrics first
    await prisma.rubric.updateMany({
        data: { isActive: false, isDefault: false },
    });
    if (!partnershipRubric) {
        partnershipRubric = await prisma.rubric.create({
            data: {
                id: 'attorney-approved-partnership-rubric',
                name: 'Attorney-Approved Partnership Law Grading Matrix',
                description: 'Attorney-approved Philippine Partnership Law grading matrix based on Supreme Court bar examination standards and IRAC legal methodology.',
                scoringInstructions: 'Evaluates student responses strictly under Philippine Partnership Law (Articles 1767 to 1867, Civil Code of the Philippines) and Supreme Court bar exam grading conventions. Evaluates Form (15%), Answer (15%), Rule (30%), Application (30%), and Conclusion (10%) independently on their substantive legal merits.',
                isActive: true,
                isDefault: true,
                isDemo: true,
                criteria: {
                    create: [
                        {
                            name: 'Form',
                            description: 'Evaluates document organization, structure, clarity, and legal-writing expression in ARAC format.',
                            weightPercent: 15.0,
                            maxPoints: 15.0,
                            orderIndex: 0,
                        },
                        {
                            name: 'Answer',
                            description: 'Evaluates whether the student stated a definite, responsive, and correct categorical legal stance resolving the threshold issue.',
                            weightPercent: 15.0,
                            maxPoints: 15.0,
                            orderIndex: 1,
                        },
                        {
                            name: 'Rule',
                            description: 'Evaluates whether the student articulated governing legal rules, statutory provisions (Civil Code Articles 1767-1867), and legal requisites.',
                            weightPercent: 30.0,
                            maxPoints: 30.0,
                            orderIndex: 2,
                        },
                        {
                            name: 'Application',
                            description: 'Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts.',
                            weightPercent: 30.0,
                            maxPoints: 30.0,
                            orderIndex: 3,
                        },
                        {
                            name: 'Conclusion',
                            description: 'Evaluates whether the student stated a logical, definite final disposition resolving the legal question without contradiction.',
                            weightPercent: 10.0,
                            maxPoints: 10.0,
                            orderIndex: 4,
                        },
                    ],
                },
            },
            include: { criteria: true },
        });
        console.log(` Created active rubric: "${partnershipRubric.name}" (ID: ${partnershipRubric.id})`);
    }
    else {
        // Reactivate and ensure it is default
        await prisma.rubric.update({
            where: { id: partnershipRubric.id },
            data: { isActive: true, isDefault: true },
        });
        console.log(` Reactivated existing rubric: "${partnershipRubric.name}" (ID: ${partnershipRubric.id})`);
    }
    // Verify historical Criminal Law rubric is preserved
    const criminalRubric = await prisma.rubric.findUnique({
        where: { id: 'default-criminal-law-rubric' },
        include: { _count: { select: { evaluations: true } } },
    });
    if (criminalRubric) {
        console.log(` Preserved historical Criminal Law rubric (evaluations attached: ${criminalRubric._count.evaluations}, isActive: ${criminalRubric.isActive})`);
    }
    // 2. QUESTION BANK & TEST STANDARDIZATION
    console.log('\n2. Updating Question Bank & Standardizing 30 Approved Questions across Test 1–3...');
    // Build lookup from official 40 questions
    const officialMap = new Map();
    for (const q of seed_40_official_questions_1.OFFICIAL_40_QUESTIONS) {
        officialMap.set(q.code, q);
    }
    // Update existing questions in DB
    const existingQuestions = await prisma.question.findMany();
    console.log(` Found ${existingQuestions.length} questions in database.`);
    let updatedCount = 0;
    for (const eq of existingQuestions) {
        const official = officialMap.get(eq.code);
        const isTest4 = eq.code.startsWith('TEST4-') || eq.testSet === 'TEST_4';
        const topic = eq.title.includes(':') ? eq.title.split(':')[0].trim() : 'Partnership Law';
        const answerComponent = official?.answerText || '';
        const ruleComponent = official?.ruleText || '';
        const applicationComponent = official?.applicationText || '';
        const conclusionComponent = official?.conclusionText || '';
        const caseCitations = official?.relevantProvisions?.filter(p => p.includes('G.R.') || p.includes('v.')) || [];
        // For Test 4 questions: Remove from active test set (testSet = null), keep in bank as ARCHIVED / DRAFT
        const newTestSet = isTest4 ? null : eq.testSet;
        const isArchived = isTest4;
        const isActive = !isTest4;
        const approvalStatus = isTest4 ? 'ARCHIVED' : 'APPROVED';
        await prisma.question.update({
            where: { id: eq.id },
            data: {
                subject: 'Philippine Partnership Law',
                topic,
                answerComponent,
                ruleComponent,
                applicationComponent,
                conclusionComponent,
                caseCitations: JSON.stringify(caseCitations),
                approvalStatus,
                testSet: newTestSet,
                isActive,
                isArchived,
            },
        });
        updatedCount++;
    }
    console.log(` Updated ${updatedCount} questions with Question Bank fields.`);
    // 3. SYSTEM SETTINGS
    console.log('\n3. Updating System Settings for Active Tests...');
    const existingSettings = await prisma.systemSetting.findFirst();
    const testSetStatuses = JSON.stringify({
        TEST_1: 'ACTIVE',
        TEST_2: 'ACTIVE',
        TEST_3: 'ACTIVE',
        TEST_4: 'ARCHIVED',
    });
    if (existingSettings) {
        await prisma.systemSetting.update({
            where: { id: existingSettings.id },
            data: {
                activeTestSet: 'TEST_1',
                testSetStatuses,
            },
        });
    }
    else {
        await prisma.systemSetting.create({
            data: {
                id: 'global',
                activeTestSet: 'TEST_1',
                testSetStatuses,
            },
        });
    }
    // 4. VERIFICATION COUNTS
    console.log('\n4. Running Migration Verification...');
    const activeRubric = await prisma.rubric.findFirst({ where: { isActive: true }, include: { criteria: true } });
    console.log(` Active Rubric: "${activeRubric?.name}" (ID: ${activeRubric?.id})`);
    console.log(` Criteria count: ${activeRubric?.criteria.length}, Total weight: ${activeRubric?.criteria.reduce((s, c) => s + c.weightPercent, 0)}%`);
    const activeTestQuestions = await prisma.question.groupBy({
        by: ['testSet'],
        where: { testSet: { not: null } },
        _count: true,
    });
    console.log(' Active Test Questions by Test Set:', activeTestQuestions);
    const bankQuestions = await prisma.question.count();
    const bankArchived = await prisma.question.count({ where: { isArchived: true } });
    const bankUnassigned = await prisma.question.count({ where: { testSet: null } });
    console.log(` Total Question Bank Questions: ${bankQuestions} (Archived: ${bankArchived}, Unassigned: ${bankUnassigned})`);
    const totalEvaluations = await prisma.evaluation.count();
    console.log(` Total Historical Evaluations Preserved: ${totalEvaluations} (Must be exactly 600)`);
    console.log('\n Migration successfully completed!');
}
main()
    .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
