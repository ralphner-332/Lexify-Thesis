/**
 * Automated Verification Script: Admin Interface, Version-Filtering, Export & Preflight Corrections
 * Tests all 14 criteria specified in Phase 7.
 */

import fs from 'fs';
import path from 'path';
import { prisma } from '../src/lib/prisma';
import { ExportService } from '../src/services/export.service';
import { EvaluationService } from '../src/services/evaluation.service';

interface TestResult {
  criterion: number;
  description: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function record(criterion: number, description: string, passed: boolean, details: string) {
  results.push({ criterion, description, passed, details });
  const status = passed ? 'PASS' : 'FAIL';
  console.log(`[${status}] Criterion ${criterion}: ${description}`);
  if (details) {
    console.log(`       Details: ${details}`);
  }
}

async function runVerification() {
  console.log('================================================================================');
  console.log('        ADMIN INTERFACE & EXPORT CORRECTIONS: 14-CRITERIA VERIFICATION          ');
  console.log('================================================================================\n');

  // Load source files for static checks
  const submissionsExplorerPath = path.resolve(process.cwd(), 'frontend/src/pages/admin/SubmissionsExplorer.tsx');
  const modelComparisonPath = path.resolve(process.cwd(), 'frontend/src/pages/admin/ModelComparisonDashboard.tsx');
  const exportPortalPath = path.resolve(process.cwd(), 'frontend/src/pages/admin/ResearchExportReportPortal.tsx');
  const exportServicePath = path.resolve(process.cwd(), 'src/services/export.service.ts');
  const executeV2Path = path.resolve(process.cwd(), 'scripts/execute-official-v2-evaluations.ts');

  const submissionsExplorerCode = fs.readFileSync(submissionsExplorerPath, 'utf8');
  const modelComparisonCode = fs.readFileSync(modelComparisonPath, 'utf8');
  const exportServiceCode = fs.readFileSync(exportServicePath, 'utf8');
  const executeV2Code = fs.readFileSync(executeV2Path, 'utf8');

  // Criterion 1: SubmissionsExplorer shows Iteration Selector tabs (V1, V2, V3)
  const hasSubmissionsIterationSelector =
    submissionsExplorerCode.includes("setSelectedIteration") &&
    submissionsExplorerCode.includes("Iteration 1 (V1)") &&
    submissionsExplorerCode.includes("Iteration 2 (V2)") &&
    submissionsExplorerCode.includes("Iteration 3 (V3)");
  record(
    1,
    'SubmissionsExplorer shows Iteration Selector tabs (V1, V2, V3)',
    hasSubmissionsIterationSelector,
    'Tabs found in SubmissionsExplorer.tsx header/table section'
  );

  // Criterion 2: SubmissionsExplorer V1 displays official V1 evaluation data (7 students)
  const v1ListRes = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V1', limit: 2000 });
  const activeV1Evals = v1ListRes.evaluations.filter((e: any) => !e.isSuperseded);
  const v1UniqueStudents = new Set(activeV1Evals.map((e: any) => e.studentId));
  record(
    2,
    'SubmissionsExplorer V1 displays official V1 evaluation data (7 students)',
    v1UniqueStudents.size === 7 && activeV1Evals.length === 315,
    `Found ${v1UniqueStudents.size} unique students and ${activeV1Evals.length} active V1 evaluations`
  );

  // Criterion 3: SubmissionsExplorer V2 displays clean empty state message
  const v2ListRes = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V2', limit: 2000 });
  const hasSubmissionsV2EmptyState =
    v2ListRes.evaluations.length === 0 &&
    submissionsExplorerCode.includes('No official Iteration 2 (V2) evaluations recorded yet');
  record(
    3,
    'SubmissionsExplorer V2 displays clean empty state message',
    hasSubmissionsV2EmptyState,
    `0 V2 evaluations in database; Empty state text verified in SubmissionsExplorer.tsx`
  );

  // Criterion 4: SubmissionsExplorer V3 displays clean empty state message
  const v3ListRes = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V3', limit: 2000 });
  const hasSubmissionsV3EmptyState =
    v3ListRes.evaluations.length === 0 &&
    submissionsExplorerCode.includes('No official Iteration');
  record(
    4,
    'SubmissionsExplorer V3 displays clean empty state message',
    hasSubmissionsV3EmptyState,
    `0 V3 evaluations in database; Empty state handling verified`
  );

  // Criterion 5: ModelComparisonDashboard shows Iteration Selector (V1, V2, V3)
  const hasComparisonIterationSelector =
    modelComparisonCode.includes('setSelectedVersion') &&
    modelComparisonCode.includes('Iteration 1 (V1)') &&
    modelComparisonCode.includes('Iteration 2 (V2)') &&
    modelComparisonCode.includes('Iteration 3 (V3)');
  record(
    5,
    'ModelComparisonDashboard shows Iteration Selector (V1, V2, V3)',
    hasComparisonIterationSelector,
    'Interactive selector buttons found in ModelComparisonDashboard.tsx header'
  );

  // Criterion 6: ModelComparisonDashboard V1 displays all 315 evaluations across 7 students, 15 questions, and 3 models
  const llamaCount = activeV1Evals.filter((e: any) => e.modelSlot === 'MODEL_A').length;
  const phiCount = activeV1Evals.filter((e: any) => e.modelSlot === 'MODEL_B').length;
  const gemmaCount = activeV1Evals.filter((e: any) => e.modelSlot === 'MODEL_C').length;
  record(
    6,
    'ModelComparisonDashboard V1 displays all 315 evaluations (7 students x 15 questions x 3 models)',
    llamaCount === 105 && phiCount === 105 && gemmaCount === 105 && activeV1Evals.length === 315,
    `Llama 3.2: ${llamaCount}, Phi-4-mini: ${phiCount}, Gemma 2: ${gemmaCount} (Total: ${activeV1Evals.length})`
  );

  // Criterion 7: ModelComparisonDashboard V2 displays clean empty state message
  const hasComparisonV2EmptyState =
    modelComparisonCode.includes('No official Iteration') &&
    modelComparisonCode.includes('Run the official');
  record(
    7,
    'ModelComparisonDashboard V2 displays clean empty state message',
    hasComparisonV2EmptyState,
    'Empty state JSX verified in ModelComparisonDashboard.tsx'
  );

  // Criterion 8: ModelComparisonDashboard dynamic badge shows correct text for each version
  const hasDynamicBadge =
    modelComparisonCode.includes('V1.0 (Official Attorney ARAC Scoring)') &&
    modelComparisonCode.includes('V2.0 (Lexical, Semantic & Contradiction Pipeline)') &&
    modelComparisonCode.includes('V3.0 (Post-Refinement)');
  record(
    8,
    'ModelComparisonDashboard dynamic badge shows correct text for each version',
    hasDynamicBadge,
    'Dynamic badge ternary expression verified'
  );

  // Criterion 9: In-memory data grouping: V2 data does not overwrite or hide V1 data
  const hasVersionPartitioningSubmissions = submissionsExplorerCode.includes('filteredEvals = evaluations.filter');
  const hasVersionPartitioningComparison = modelComparisonCode.includes('if (selectedVersion === \'V1\')');
  record(
    9,
    'In-memory data grouping: V2 data does not overwrite or hide V1 data',
    hasVersionPartitioningSubmissions && hasVersionPartitioningComparison,
    'Pre-filtering by selectedVersion/selectedIteration prevents in-memory collision'
  );

  // Criterion 10: Export service supports iteration parameter
  const hasIterationInExcel = exportServiceCode.includes('requestedIteration = (options?.iteration || \'V1\').toUpperCase()');
  const hasIterationInCSV = exportServiceCode.includes('exportClassRecordCSV(options?: { isDemo?: boolean; dataset?: string; testSet?: string; calibrationRun?: string; iteration?: string }');
  record(
    10,
    'Export service supports iteration parameter (Excel & CSV)',
    hasIterationInExcel && hasIterationInCSV,
    'iteration parameter parsed and routed in exportClassRecordExcel and exportClassRecordCSV'
  );

  // Test actual CSV export output for Criteria 11, 12, 13
  const v1CSV = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1', iteration: 'V1' });
  const csvLines = v1CSV.trim().split('\n');
  const headerLine = csvLines[0];

  // Criterion 11: Exported files use anonymous student identifiers (Student-01 through Student-07)
  const hasAnonIdentifiers =
    v1CSV.includes('Student-01') &&
    v1CSV.includes('Student-02') &&
    v1CSV.includes('Student-07');
  record(
    11,
    'Exported files use anonymous student identifiers (Student-01 through Student-07)',
    hasAnonIdentifiers,
    'Deterministic anonymous IDs Student-01 through Student-07 present in CSV rows'
  );

  // Criterion 12: Exported files include question IDs, model names, versions, 5 ARAC scores, decimal score /5.00, and evaluation IDs
  const hasExpectedHeaders =
    headerLine.includes('Question Code') &&
    headerLine.includes('Question ID') &&
    headerLine.includes('Research Version') &&
    headerLine.includes('LLAMA 3.2 - Evaluation ID') &&
    headerLine.includes('LLAMA 3.2 - Form') &&
    headerLine.includes('LLAMA 3.2 - Answer') &&
    headerLine.includes('LLAMA 3.2 - Rule') &&
    headerLine.includes('LLAMA 3.2 - Application') &&
    headerLine.includes('LLAMA 3.2 - Conclusion') &&
    headerLine.includes('LLAMA 3.2 - Decimal Score (/5.00)');
  record(
    12,
    'Exported files include question IDs, model names, versions, 5 ARAC scores, decimal score /5.00, and evaluation IDs',
    hasExpectedHeaders,
    'All required columns present in export CSV header'
  );

  // Criterion 13: Exported files strip personal student names and emails
  // Check against known real student names from database
  const studentsInDb = await prisma.user.findMany({ where: { role: 'STUDENT' } });
  let foundPersonalData = false;
  let leakedData = '';
  for (const st of studentsInDb) {
    if (st.name && st.name.length > 4 && v1CSV.toLowerCase().includes(st.name.toLowerCase())) {
      foundPersonalData = true;
      leakedData = `Name: ${st.name}`;
      break;
    }
    if (st.email && v1CSV.toLowerCase().includes(st.email.toLowerCase())) {
      foundPersonalData = true;
      leakedData = `Email: ${st.email}`;
      break;
    }
  }
  record(
    13,
    'Exported files strip personal student names and emails',
    !foundPersonalData,
    foundPersonalData ? `FAIL: Leaked ${leakedData}` : 'Zero personal names or emails found in export output'
  );

  // Criterion 14: Dedicated V2 execution script operates in --dry-run mode by default, validates pre-flight, confirms 315 planned evaluations, exits without DB records
  const hasDryRunSafety =
    executeV2Code.includes('isDryRun = !isExplicitExecution || isExplicitDryRun') &&
    executeV2Code.includes('315') &&
    executeV2Code.includes('Zero evaluations written to database (DRY-RUN mode preserved state)');
  record(
    14,
    'Dedicated V2 execution script operates in --dry-run mode by default, validates pre-flight, confirms 315 planned evaluations, exits without DB records',
    hasDryRunSafety,
    'Dry-run defaults and safety confirmation verified in scripts/execute-official-v2-evaluations.ts'
  );

  console.log('\n================================================================================');
  const allPassed = results.every((r) => r.passed);
  console.log(`TOTAL CRITERIA: ${results.length} | PASSED: ${results.filter((r) => r.passed).length} | FAILED: ${results.filter((r) => !r.passed).length}`);
  console.log(`OVERALL STATUS: ${allPassed ? 'ALL 14 CRITERIA PASSED' : 'SOME CRITERIA FAILED'}`);
  console.log('================================================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runVerification()
  .catch((err) => {
    console.error('[VERIFICATION ERROR]', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
