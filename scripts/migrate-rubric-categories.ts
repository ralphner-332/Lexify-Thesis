import { prisma } from '../src/lib/prisma';

async function migrateRubricCategories() {
  console.log('🔄 Starting deterministic rubric classification migration...\n');

  const rubrics = await prisma.rubric.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      _count: {
        select: { evaluations: true },
      },
    },
  });

  console.log(`Found ${rubrics.length} total rubric records to classify.`);

  let baselineCount = 0;
  let attorneyRefCount = 0;
  let legacyModelCount = 0;
  let testFixtureCount = 0;
  let adminSharedCount = 0;

  for (const r of rubrics) {
    let category = 'TEST_FIXTURE';

    if (r.id === 'default-criminal-law-rubric') {
      category = 'ORIGINAL_BASELINE';
      baselineCount++;
    } else if (r.id === 'attorney-approved-partnership-rubric') {
      category = 'ATTORNEY_REFERENCE';
      attorneyRefCount++;
    } else if (r.name.includes('Llama 3.2 V2 Rubric') && r.targetModel === 'MODEL_A') {
      category = 'LEGACY_MODEL_SPECIFIC';
      legacyModelCount++;
    } else if (
      r.name.startsWith('Test Partnership Rubric') ||
      r.name.startsWith('Experimental 3-Criterion Rubric') ||
      r.name.startsWith('Gemma 2 Refined Rubric') ||
      r.name.startsWith('Locked Rubric') ||
      r.name.startsWith('Automated Test Rubric') ||
      r.name.startsWith('Test Lockable Rubric')
    ) {
      category = 'TEST_FIXTURE';
      testFixtureCount++;
    } else if (r.targetModel === 'ALL' && !r.name.startsWith('Test ')) {
      category = 'ADMIN_SHARED';
      adminSharedCount++;
    } else {
      category = 'TEST_FIXTURE';
      testFixtureCount++;
    }

    await prisma.rubric.update({
      where: { id: r.id },
      data: {
        category,
        customLabel:
          r.id === 'default-criminal-law-rubric'
            ? 'Original Baseline (Philippine Partnership Law)'
            : r.customLabel || r.name,
      },
    });

    console.log(`- [${category}] ${r.id.slice(0, 8)}... "${r.name}" (${r.version})`);
  }

  console.log('\n======================================================');
  console.log('✅ CLASSIFICATION MIGRATION COMPLETE');
  console.log(`- Original Baseline: ${baselineCount}`);
  console.log(`- Attorney Reference: ${attorneyRefCount}`);
  console.log(`- Legacy Model-Specific: ${legacyModelCount}`);
  console.log(`- Test Fixtures: ${testFixtureCount}`);
  console.log(`- Admin Shared Rubrics: ${adminSharedCount}`);
  console.log(`- Total Records Preserved in DB: ${rubrics.length}`);
  console.log('======================================================\n');
}

migrateRubricCategories()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
