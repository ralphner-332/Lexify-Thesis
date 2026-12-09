import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Official V1.0 Attorney ARAC Scoring Rubric...');

  const officialRubricId = 'attorney-arac-v1-official';
  const temporaryRubricId = 'attorney-decimal-scoring-v1-1';

  // 1. Delete temporary V1.1 rubric if present and has 0 evaluations
  const tempRubric = await prisma.rubric.findUnique({
    where: { id: temporaryRubricId },
    include: { evaluations: true },
  });

  if (tempRubric) {
    if (tempRubric.evaluations.length === 0) {
      console.log(`Removing temporary rubric "${tempRubric.name}" (${tempRubric.id}) with 0 evaluations...`);
      await prisma.rubricCriterion.deleteMany({ where: { rubricId: temporaryRubricId } });
      await prisma.rubricAssignment.deleteMany({ where: { rubricId: temporaryRubricId } });
      await prisma.rubric.delete({ where: { id: temporaryRubricId } });
      console.log('✅ Temporary V1.1 rubric cleanly removed.');
    } else {
      console.log(`Archiving temporary rubric "${tempRubric.name}" (${tempRubric.id})...`);
      await prisma.rubric.update({
        where: { id: temporaryRubricId },
        data: { status: 'ARCHIVED', isActive: false, isDefault: false },
      });
    }
  }

  // 2. Define Official Criteria for 5-Point Baseline
  const criteriaData = [
    {
      name: 'Form',
      weightPercent: 15,
      maxPoints: 0.75,
      orderIndex: 1,
      description:
        'Document organization, clarity, legal-writing expression, and structural flow.',
      detailedInstructions:
        'Award up to 0.75 points for coherent, well-organized legal essay structure. Single-paragraph answers with coherent legal prose are valid and receive appropriate credit (0.50 to 0.75 points).',
    },
    {
      name: 'Answer',
      weightPercent: 15,
      maxPoints: 0.75,
      orderIndex: 2,
      description:
        'Direct responsive legal stance addressing the threshold issue of the scenario.',
      detailedInstructions:
        'Award full credit (0.60 to 0.75 points) for a correct categorical legal stance. If absent or contradicted, award 0 points.',
    },
    {
      name: 'Rule',
      weightPercent: 30,
      maxPoints: 1.50,
      orderIndex: 3,
      description:
        'Articulation of governing RA 386 statutory rules, Civil Code articles, doctrines, and requisites.',
      detailedInstructions:
        'Audit against approved statutory ground truth. Top tier (1.25-1.50): accurate statutory rule and requisites. Conceptual understanding (0.90-1.20). Contradictory rules capped at 0.25 max.',
    },
    {
      name: 'Application',
      weightPercent: 30,
      maxPoints: 1.50,
      orderIndex: 4,
      description:
        'Fact-rule synthesis and deductive legal reasoning connecting scenario facts to statutory elements.',
      detailedInstructions:
        'Complete factual syllogism connecting facts to elements (1.20-1.50). Strong application (0.80-1.15). Weak analysis (0.40-0.75). Absent/restatement only (0-0.35).',
    },
    {
      name: 'Conclusion',
      weightPercent: 10,
      maxPoints: 0.50,
      orderIndex: 5,
      description:
        'Definitive and sound concluding disposition resolving the ultimate call of the question.',
      detailedInstructions:
        'Clear legal resolution harmonized with rule and application (0.40-0.50). Ambiguous or incomplete (0.20-0.35). Contradicted or absent (0).',
    },
  ];

  // 3. Upsert Official Rubric
  const officialRubric = await prisma.rubric.upsert({
    where: { id: officialRubricId },
    update: {
      name: 'V1.0 (Official Attorney ARAC Scoring)',
      customLabel: 'V1.0 (Official Attorney ARAC Scoring)',
      description:
        'Official Attorney ARAC Decimal Scoring Standard (Form 15% / 0.75 pts, Answer 15% / 0.75 pts, Rule 30% / 1.50 pts, Application 30% / 1.50 pts, Conclusion 10% / 0.50 pts; max 5.00 pts per question, 75.00 total for 15 questions).',
      scoringInstructions:
        'Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Evaluate with two decimal places. Deterministic sum without integer rounding.',
      version: '1.0',
      targetModel: 'ALL',
      targetIteration: 'V1',
      status: 'APPROVED',
      category: 'ADMIN_SHARED',
      comparisonMode: 'BASELINE',
      legalDomain: 'Philippine Partnership Law',
      isExperimental: false,
      isResearchApproved: true,
      isActive: true,
      isDefault: true,
      isDemo: false,
      isLocked: false,
    },
    create: {
      id: officialRubricId,
      name: 'V1.0 (Official Attorney ARAC Scoring)',
      customLabel: 'V1.0 (Official Attorney ARAC Scoring)',
      description:
        'Official Attorney ARAC Decimal Scoring Standard (Form 15% / 0.75 pts, Answer 15% / 0.75 pts, Rule 30% / 1.50 pts, Application 30% / 1.50 pts, Conclusion 10% / 0.50 pts; max 5.00 pts per question, 75.00 total for 15 questions).',
      scoringInstructions:
        'Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Evaluate with two decimal places. Deterministic sum without integer rounding.',
      version: '1.0',
      targetModel: 'ALL',
      targetIteration: 'V1',
      status: 'APPROVED',
      category: 'ADMIN_SHARED',
      comparisonMode: 'BASELINE',
      legalDomain: 'Philippine Partnership Law',
      isExperimental: false,
      isResearchApproved: true,
      isActive: true,
      isDefault: true,
      isDemo: false,
      isLocked: false,
    },
  });

  console.log(`Upserted official rubric: "${officialRubric.name}" (${officialRubric.id})`);

  // 4. Upsert Criteria
  await prisma.rubricCriterion.deleteMany({ where: { rubricId: officialRubricId } });
  for (const c of criteriaData) {
    await prisma.rubricCriterion.create({
      data: {
        rubricId: officialRubricId,
        name: c.name,
        weightPercent: c.weightPercent,
        maxPoints: c.maxPoints,
        orderIndex: c.orderIndex,
        description: c.description,
        detailedInstructions: c.detailedInstructions,
      },
    });
  }
  console.log(`✅ Seeded ${criteriaData.length} criteria for "${officialRubric.name}".`);

  // 5. Update Rubric Assignments for V1 (MODEL_A, MODEL_B, MODEL_C)
  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  for (const modelSlot of models) {
    await prisma.rubricAssignment.upsert({
      where: {
        iterationTag_modelSlot: {
          iterationTag: 'V1',
          modelSlot,
        },
      },
      update: {
        rubricId: officialRubricId,
        comparisonMode: 'COMMON',
        notes: 'Assigned official V1.0 Attorney ARAC Scoring rubric',
      },
      create: {
        iterationTag: 'V1',
        modelSlot,
        rubricId: officialRubricId,
        comparisonMode: 'COMMON',
        notes: 'Assigned official V1.0 Attorney ARAC Scoring rubric',
      },
    });
  }
  console.log('✅ Assigned official rubric to V1 across MODEL_A, MODEL_B, MODEL_C.');

  // 6. Verify Original Baseline Rubric is Intact
  const baseline = await prisma.rubric.findUnique({
    where: { id: 'default-criminal-law-rubric' },
    include: { criteria: true },
  });
  if (baseline) {
    console.log(`🔒 Verified original baseline: "${baseline.name}" (ID: ${baseline.id}, Locked: ${baseline.isLocked})`);
  } else {
    console.warn('⚠️ Warning: Original baseline rubric not found!');
  }
}

main()
  .catch((err) => {
    console.error('Error seeding official V1 rubric:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

