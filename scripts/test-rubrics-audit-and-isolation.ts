import { prisma } from '../src/lib/prisma';
import { RubricService } from '../src/services/rubric.service';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
}

async function runAuditAndIsolationTests() {
  console.log('========================================================================');
  console.log('  LEXIFY AUDIT & RUBRIC ISOLATION VERIFICATION SUITE');
  console.log('========================================================================\n');

  // Step 1: Database Totals & Audit Breakdown
  console.log('--- 1. Audit Database Totals & Categories ---');
  const audit = await RubricService.getRubricsAuditBreakdown();
  console.log(`Total persistent rubrics in SQLite: ${audit.totalCount}`);
  console.log(`Original Baseline count: ${audit.baselineCount}`);
  console.log(`Admin Shared count: ${audit.adminSharedCount}`);
  console.log(`Legacy Model-Specific count: ${audit.legacyCount}`);
  console.log(`Automated Test Fixture count: ${audit.testFixtureCount}`);
  console.log(`Attorney Reference count: ${audit.attorneyRefCount}`);
  console.log(`Active Dropdown count: ${audit.activeDropdownCount}`);

  assert(audit.totalCount >= 34, `Database preserves all historical records (expected >= 34, found ${audit.totalCount})`);
  assert(audit.baselineCount === 1, `Exactly 1 official baseline exists (found ${audit.baselineCount})`);
  assert(audit.legacyCount === 1, `Exactly 1 legacy model-specific rubric exists (found ${audit.legacyCount})`);
  assert(audit.testFixtureCount >= 31, `Automated test fixtures identified (found ${audit.testFixtureCount})`);
  assert(audit.activeDropdownCount === 1, `Main dropdown is clean: only 1 baseline shown initially`);

  // Step 2: Main Dropdown List Filtering
  console.log('\n--- 2. Verify listSharedRubrics() Shows ONLY Baseline & Admin Shared ---');
  const activeList = await RubricService.listSharedRubrics();
  console.log(`Active rubrics returned to frontend dropdown: ${activeList.length}`);
  for (const r of activeList) {
    console.log(`  - [${r.category}] ${r.customLabel} (v${r.version}) [isBaseline: ${r.isBaseline}]`);
  }

  assert(activeList.length === 1, `Active dropdown list contains exactly 1 configuration initially`);
  assert(activeList[0].id === 'default-criminal-law-rubric', `Active configuration is the official baseline`);
  assert(activeList[0].customLabel.includes('Philippine Partnership Law'), `Correct display label is applied`);
  assert(activeList[0].isBaseline === true, `isBaseline flag is true`);
  assert(activeList[0].isLocked === true, `isLocked flag is true`);

  // Verify none of the test fixtures or legacy rubrics are in active list
  const hasTestFixtureInActive = activeList.some((r) => r.category === 'TEST_FIXTURE' || r.name.toLowerCase().includes('test'));
  assert(!hasTestFixtureInActive, `Zero test fixtures present in active dropdown list`);
  const hasLegacyInActive = activeList.some((r) => r.category === 'LEGACY_MODEL_SPECIFIC');
  assert(!hasLegacyInActive, `Zero legacy model-specific rubrics present in active dropdown list`);

  // Step 3: Admin Shared Rubric Creation & Dropdown Visibility
  console.log('\n--- 3. Create Admin Shared Rubric & Verify Dropdown Inclusion ---');
  const customLabel = 'Iteration 1.1 - Clarified Statutory Attribution';
  const createdShared = await RubricService.saveSharedRubric(
    {
      label: customLabel,
      description: 'Custom shared rubric refined for initial calibration',
      criteria: [
        { name: 'Form', weightPercent: 15, description: 'ARAC 4 distinct paragraphs' },
        { name: 'Answer', weightPercent: 15, description: 'Categorical legal stance' },
        { name: 'Rule', weightPercent: 30, description: 'Governing RA 386 provisions' },
        { name: 'Application', weightPercent: 30, description: 'Fact-rule synthesis' },
        { name: 'Conclusion', weightPercent: 10, description: 'Definitive disposition' },
      ],
      isNewVersion: true,
    },
    { id: 'admin-1', email: 'admin@lexify.test' }
  );

  assert(Boolean(createdShared?.id), `Admin shared rubric created successfully (ID: ${createdShared.id})`);
  assert(createdShared.customLabel === customLabel, `Custom label saved: "${createdShared.customLabel}"`);
  assert(createdShared.targetModel === 'ALL', `Target model is set to ALL`);
  assert(createdShared.category === 'ADMIN_SHARED', `Category is set to ADMIN_SHARED`);
  assert(createdShared.status === 'DRAFT', `Initial status is DRAFT (does not auto-activate)`);

  // Now inspect dropdown list again
  const listAfterCreate = await RubricService.listSharedRubrics();
  console.log(`Active rubrics in dropdown after creating shared rubric: ${listAfterCreate.length}`);
  assert(listAfterCreate.length === 2, `Dropdown now contains exactly 2 configurations (Baseline + Admin Shared)`);
  const foundInList = listAfterCreate.find((r) => r.id === createdShared.id);
  assert(Boolean(foundInList), `Created shared rubric is visible in the dropdown`);
  assert(foundInList!.customLabel === customLabel, `Dropdown displays the custom label accurately`);

  // Step 4: Verification of 3-Model Shared Application
  console.log('\n--- 4. Verify Shared Rubric Applies Identically to All 3 Models ---');
  const models = ['MODEL_A', 'MODEL_B', 'MODEL_C'];
  // Approve the shared rubric first
  await RubricService.approveRubric(createdShared.id);
  // Assign to V1
  const assignResult = await RubricService.assignSharedRubric(createdShared.id, 'V1', { id: 'admin-1', email: 'admin@lexify.test' });
  assert(assignResult.success === true, `Shared rubric assigned to all 3 models for V1`);

  for (const model of models) {
    const resolved: any = await RubricService.getRubricForModelAndIteration(model, 'V1');
    assert(resolved.id === createdShared.id, `Model ${model} in V1 correctly resolves to shared rubric`);
    assert(resolved.criteria.length === 5, `Model ${model} criteria count is 5`);
    const ruleCrit = resolved.criteria.find((c: any) => c.name === 'Rule');
    assert(ruleCrit?.weightPercent === 30, `Model ${model} Rule weight is 30%`);
  }

  // Restore baseline assignment for V1
  await RubricService.assignSharedRubric('default-criminal-law-rubric', 'V1');
  console.log('  ✓ V1 restored to baseline assignment');

  // Step 5: Clean Up Test Fixture Isolation
  console.log('\n--- 5. Test Fixture Isolation & Clean Up ---');
  // Delete the temporary test shared rubric we created in Step 3
  await prisma.rubricAssignment.deleteMany({
    where: { rubricId: createdShared.id },
  });
  await prisma.rubricCriterion.deleteMany({
    where: { rubricId: createdShared.id },
  });
  await prisma.rubric.delete({
    where: { id: createdShared.id },
  });

  const listAfterCleanup = await RubricService.listSharedRubrics();
  assert(listAfterCleanup.length === 1, `After test cleanup, dropdown returns cleanly to 1 baseline configuration`);

  // Step 6: Verify Database Integrity
  console.log('\n--- 6. Final Database Integrity Check ---');
  const finalBaseline = await prisma.rubric.findUnique({
    where: { id: 'default-criminal-law-rubric' },
    include: { criteria: true },
  });
  assert(Boolean(finalBaseline), `Baseline rubric is completely intact`);
  assert(finalBaseline!.criteria.length === 5, `Baseline has all 5 criteria`);
  const finalSum = finalBaseline!.criteria.reduce((s, c) => s + c.weightPercent, 0);
  assert(Math.abs(finalSum - 100) < 0.01, `Baseline criterion weights sum to 100%`);

  console.log('\n========================================================================');
  console.log('  🎉 ALL AUDIT & ISOLATION VERIFICATION CHECKS PASSED!');
  console.log('========================================================================\n');
}

runAuditAndIsolationTests()
  .catch((err) => {
    console.error('Test execution failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
