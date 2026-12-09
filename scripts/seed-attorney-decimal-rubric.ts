import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rubricId = 'attorney-decimal-scoring-v1-1';
  console.log(`Checking for existing rubric with id: ${rubricId}...`);

  const existing = await prisma.rubric.findUnique({
    where: { id: rubricId },
    include: { criteria: true },
  });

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

  if (!existing) {
    console.log('Creating "Attorney Decimal Scoring V1.1" shared rubric...');
    const created = await prisma.rubric.create({
      data: {
        id: rubricId,
        name: 'Attorney Decimal Scoring V1.1',
        customLabel: 'Attorney Decimal Scoring V1.1',
        description:
          'Official Attorney ARAC Decimal Scoring Matrix (5.00 max points per question: Form 0.75, Answer 0.75, Rule 1.50, Application 1.50, Conclusion 0.50; 75.00 max total for 15 questions).',
        scoringInstructions:
          'Evaluate Form (0-0.75), Answer (0-0.75), Rule (0-1.50), Application (0-1.50), and Conclusion (0-0.50) with 2 decimal places. Total score is the direct sum of criteria out of 5.00. Do not round to integer.',
        version: '1.1',
        targetModel: 'ALL',
        targetIteration: 'V1',
        status: 'APPROVED',
        category: 'ADMIN_SHARED',
        comparisonMode: 'BASELINE',
        legalDomain: 'Philippine Partnership Law',
        isExperimental: false,
        isResearchApproved: true,
        isActive: false,
        isDefault: false,
        isDemo: false,
        isLocked: false,
        criteria: {
          create: criteriaData.map((c) => ({
            name: c.name,
            weightPercent: c.weightPercent,
            maxPoints: c.maxPoints,
            orderIndex: c.orderIndex,
            description: c.description,
            detailedInstructions: c.detailedInstructions,
          })),
        },
      },
      include: { criteria: true },
    });
    console.log(`✅ Successfully seeded "${created.name}" (ID: ${created.id}) with 5 criteria:`);
    created.criteria.forEach((c) => {
      console.log(`   - ${c.name}: ${c.weightPercent}% weight, max ${c.maxPoints} pts`);
    });
  } else {
    console.log(`Rubric "${existing.name}" already exists. Ensuring criteria maxPoints are correct...`);
    for (const c of criteriaData) {
      const match = existing.criteria.find((crit) => crit.name.toLowerCase() === c.name.toLowerCase());
      if (match) {
        await prisma.rubricCriterion.update({
          where: { id: match.id },
          data: {
            maxPoints: c.maxPoints,
            weightPercent: c.weightPercent,
            description: c.description,
            detailedInstructions: c.detailedInstructions,
          },
        });
      } else {
        await prisma.rubricCriterion.create({
          data: {
            rubricId: existing.id,
            name: c.name,
            weightPercent: c.weightPercent,
            maxPoints: c.maxPoints,
            orderIndex: c.orderIndex,
            description: c.description,
            detailedInstructions: c.detailedInstructions,
          },
        });
      }
    }
    console.log(`✅ Rubric "${existing.name}" verified and up to date.`);
  }
}

main()
  .catch((err) => {
    console.error('Error seeding attorney decimal rubric:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

