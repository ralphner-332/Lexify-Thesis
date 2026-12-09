import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';

function assert(condition: any, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`  ✓ ${message}`);
}

async function run() {
  console.log('=== LEXIFY: Rubric Archive & Audit Verification ===\n');

  // 1. Verify Ground Truth Baseline cannot be archived
  console.log('1. Testing baseline immutability against archiving:');
  try {
    await RubricService.archiveDraftRubric('default-criminal-law-rubric');
    assert(false, 'Should have thrown error when attempting to archive baseline');
  } catch (err: any) {
    assert(
      err.message.includes('baseline') || err.message.includes('immutable'),
      `Correctly blocked baseline archiving: "${err.message}"`
    );
  }

  // 2. Verify non-existent rubric handles error
  console.log('\n2. Testing non-existent rubric:');
  try {
    await RubricService.archiveDraftRubric('non-existent-rubric-id-xyz');
    assert(false, 'Should have thrown error for non-existent rubric');
  } catch (err: any) {
    assert(err.message.includes('not found'), `Correctly caught missing rubric: "${err.message}"`);
  }

  // 3. Create a test draft rubric and verify lifecycle
  console.log('\n3. Testing draft creation, listing, and archiving:');
  const created = await RubricService.saveSharedRubric({
    label: 'Temporary Test Experiment Draft',
    description: 'Temporary draft created to test safe archival',
    isNewVersion: true,
    criteria: [
      {
        name: 'Form',
        weightPercent: 15,
        description: 'Test form criterion',
      },
      {
        name: 'Answer',
        weightPercent: 15,
        description: 'Test answer criterion',
      },
      {
        name: 'Rule',
        weightPercent: 30,
        description: 'Test rule criterion',
      },
      {
        name: 'Application',
        weightPercent: 30,
        description: 'Test application criterion',
      },
      {
        name: 'Conclusion',
        weightPercent: 10,
        description: 'Test conclusion criterion',
      },
    ],
  });

  assert(Boolean(created.id), `Created draft rubric with ID: ${created.id}`);
  assert(created.status === 'DRAFT', `Draft has status DRAFT: ${created.status}`);

  // Check it appears in active list
  const activeListBefore = await RubricService.listSharedRubrics();
  const inActiveBefore = activeListBefore.some((r: any) => r.id === created.id);
  assert(inActiveBefore, 'Newly created draft appears in active shared dropdown list');

  // Check audit breakdown before archive
  const auditBefore = await RubricService.getRubricsAuditBreakdown();
  assert(
    auditBefore.records.some((r: any) => r.id === created.id && r.category === 'ADMIN_SHARED'),
    'Draft appears in audit breakdown as ADMIN_SHARED prior to archival'
  );

  // 4. Safely Archive the draft
  console.log('\n4. Archiving test draft rubric:');
  const archiveResult = await RubricService.archiveDraftRubric(created.id, {
    id: 'test-admin-id',
    email: 'admin@lexify.test',
  });

  assert(archiveResult.success === true, 'Archival returned success: true');
  assert(
    archiveResult.archivedRubric.status === 'ARCHIVED',
    `Archived rubric has status ARCHIVED: ${archiveResult.archivedRubric.status}`
  );

  // 5. Verify active dropdown list NO LONGER contains the archived draft
  console.log('\n5. Verifying active dropdown list exclusion:');
  const activeListAfter = await RubricService.listSharedRubrics();
  const inActiveAfter = activeListAfter.some((r: any) => r.id === created.id);
  assert(!inActiveAfter, 'Archived draft is successfully EXCLUDED from active shared dropdown list');

  // 6. Verify audit breakdown STILL preserves the archived record
  console.log('\n6. Verifying audit breakdown preserves record immutably:');
  const auditAfter = await RubricService.getRubricsAuditBreakdown();
  const auditRecord = auditAfter.records.find((r: any) => r.id === created.id);
  assert(Boolean(auditRecord), 'Archived draft is STILL present in audit breakdown (tamper-evident)');
  assert(
    auditRecord?.category === 'ARCHIVED_DRAFT',
    `Audit breakdown categorizes it as ARCHIVED_DRAFT: ${auditRecord?.category}`
  );
  assert(
    auditRecord?.status === 'ARCHIVED',
    `Audit breakdown status is ARCHIVED: ${auditRecord?.status}`
  );
  assert(
    (auditAfter.archivedDraftCount || 0) >= 1,
    `Archived draft count in audit is positive: ${auditAfter.archivedDraftCount}`
  );

  // 7. Verify criteria remain completely intact in SQLite
  console.log('\n7. Verifying criteria preservation in database:');
  const dbRecord = await prisma.rubric.findUnique({
    where: { id: created.id },
    include: { criteria: true },
  });
  assert(Boolean(dbRecord), 'Database record exists in SQLite');
  assert(dbRecord?.criteria.length === 5, `All 5 criteria preserved intact: ${dbRecord?.criteria.length}`);
  assert(dbRecord?.isActive === false, 'Database record has isActive: false');

  // 8. Verify clean-up: permanently remove only the test record created in this run
  await prisma.rubricCriterion.deleteMany({ where: { rubricId: created.id } });
  await prisma.rubric.delete({ where: { id: created.id } });
  console.log('\n8. Cleaned up transient test record.');

  console.log('\n🎉 ALL 12 RUBRIC ARCHIVE VERIFICATION TESTS PASSED!\n');
}

run()
  .catch((err) => {
    console.error('Fatal error during verification:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
