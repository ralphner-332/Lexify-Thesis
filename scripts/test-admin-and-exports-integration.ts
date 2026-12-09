/**
 * Comprehensive Integration Test: Version-Specific Exports & Admin Interface Behavior
 * Tests Phase 4 & Phase 5 specifications without modifying production tables.
 */

import { ExportService } from '../src/services/export.service';
import { EvaluationService } from '../src/services/evaluation.service';
import { CANONICAL_STUDENT_REGISTRY } from '../src/utils/student-mapping';
import { prisma } from '../src/lib/prisma';
import ExcelJS from 'exceljs';

interface TestCaseResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestCaseResult[] = [];

function check(name: string, condition: boolean, details: string) {
  results.push({ name, passed: condition, details });
  console.log(`[${condition ? 'PASS' : 'FAIL'}] ${name}`);
  if (details) console.log(`       ${details}`);
}

async function runExportAndAdminTests() {
  console.log('================================================================================');
  console.log('   VERSION-SPECIFIC EXPORTS & ADMIN INTEGRATION: VERIFICATION SUITE             ');
  console.log('================================================================================\n');

  // TEST 1: V1 CSV Export Validation
  console.log('--- TEST 1: Official V1 CSV Export ---');
  const v1CSV = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1', iteration: 'V1' });
  const v1Lines = v1CSV.trim().split('\n');
  const v1Header = v1Lines[0];
  const v1DataRows = v1Lines.slice(1).filter((l) => !l.includes('Weighted Average') && !l.includes('Total Items'));

  const hasCanonicalStudents =
    v1CSV.includes('Student-01') &&
    v1CSV.includes('Student-02') &&
    v1CSV.includes('Student-03') &&
    v1CSV.includes('Student-04') &&
    v1CSV.includes('Student-05') &&
    v1CSV.includes('Student-06') &&
    v1CSV.includes('Student-07');

  const hasRequiredColumns =
    v1Header.includes('Student Identifier') &&
    v1Header.includes('Question Code') &&
    v1Header.includes('Question ID') &&
    v1Header.includes('Research Version') &&
    v1Header.includes('LLAMA 3.2 - Evaluation ID') &&
    v1Header.includes('LLAMA 3.2 - Form') &&
    v1Header.includes('LLAMA 3.2 - Answer') &&
    v1Header.includes('LLAMA 3.2 - Rule') &&
    v1Header.includes('LLAMA 3.2 - Application') &&
    v1Header.includes('LLAMA 3.2 - Conclusion') &&
    v1Header.includes('LLAMA 3.2 - Decimal Score (/5.00)') &&
    v1Header.includes('PHI-4 MINI - Evaluation ID') &&
    v1Header.includes('PHI-4 MINI - Decimal Score (/5.00)') &&
    v1Header.includes('GEMMA 2 - Evaluation ID') &&
    v1Header.includes('GEMMA 2 - Decimal Score (/5.00)');

  // Verify zero PII leakage
  const studentsInDb = await prisma.user.findMany({ where: { role: 'STUDENT' } });
  let leakedPII = false;
  for (const st of studentsInDb) {
    if (st.name && st.name.length > 4 && v1CSV.toLowerCase().includes(st.name.toLowerCase())) {
      leakedPII = true;
      break;
    }
    if (st.email && v1CSV.toLowerCase().includes(st.email.toLowerCase())) {
      leakedPII = true;
      break;
    }
  }

  check(
    'V1 CSV Export structure and canonical mapping',
    hasCanonicalStudents && hasRequiredColumns && v1DataRows.length === 105 && !leakedPII,
    `105 data rows, 7 canonical students (Student-01..07), complete columns, zero PII leaked`
  );

  // TEST 2: V1 Excel Export Validation
  console.log('\n--- TEST 2: Official V1 Excel (.xlsx) Export ---');
  const v1ExcelBuffer = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1', iteration: 'V1' });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(v1ExcelBuffer as any);
  const sheet = wb.getWorksheet('Test 1') || wb.worksheets[0];

  let foundAnonBanners = 0;
  let excelLeakedPII = false;
  if (sheet) {
    sheet.eachRow((row) => {
      const valStr = JSON.stringify(row.values);
      if (valStr.includes('ANONYMOUS PARTICIPANT:') && valStr.includes('Student-')) {
        foundAnonBanners++;
      }
      for (const st of studentsInDb) {
        if (st.name && st.name.length > 4 && valStr.toLowerCase().includes(st.name.toLowerCase())) {
          excelLeakedPII = true;
        }
        if (st.email && valStr.toLowerCase().includes(st.email.toLowerCase())) {
          excelLeakedPII = true;
        }
      }
    });
  }

  check(
    'V1 Excel Export sheet structure and anonymization',
    Boolean(sheet) && foundAnonBanners === 7 && !excelLeakedPII,
    `Worksheet found, exactly 7 anonymous student section banners, zero PII leaked`
  );

  // TEST 3: V2 Export Isolation (Empty State before execution)
  console.log('\n--- TEST 3: Official V2 Export Isolation (Pre-Execution) ---');
  const v2CSV = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1', iteration: 'V2' });
  const v2IsPending =
    v2CSV.includes('No official V2 student evaluations found') &&
    !v2CSV.includes('Student-01'); // Must NOT leak V1 data into V2 export

  const v2ExcelBuffer = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1', iteration: 'V2' });
  const wbV2 = new ExcelJS.Workbook();
  await wbV2.xlsx.load(v2ExcelBuffer as any);
  const sheetV2 = wbV2.getWorksheet('Test 1') || wbV2.worksheets[0];
  let v2SheetHasNoV1Data = true;
  if (sheetV2) {
    sheetV2.eachRow((row) => {
      const valStr = JSON.stringify(row.values);
      if (valStr.includes('LLAMA 3.2') && valStr.includes('0.65')) {
        v2SheetHasNoV1Data = false;
      }
    });
  }

  check(
    'V2 Exports strictly isolated (No V1 data leakage into V2)',
    v2IsPending && v2SheetHasNoV1Data,
    'V2 CSV reports pending execution notice; V2 Excel workbook contains zero V1 evaluations'
  );

  // TEST 4: V3 Export Isolation
  console.log('\n--- TEST 4: Future V3 Export Isolation ---');
  const v3CSV = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1', iteration: 'V3' });
  const v3IsPending = v3CSV.includes('No official V3 student evaluations found') && !v3CSV.includes('Student-01');
  check(
    'V3 Exports strictly isolated',
    v3IsPending,
    'V3 export cleanly outputs pending notice with zero data collision'
  );

  // TEST 5: Backend Admin Evaluation Query Filtering
  console.log('\n--- TEST 5: Backend Evaluation Service Version Partitioning ---');
  const v1Query = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V1', limit: 2000 });
  const activeV1Count = v1Query.evaluations.filter((e: any) => !e.isSuperseded).length;
  const supersededV1Count = v1Query.evaluations.filter((e: any) => e.isSuperseded).length;

  const v2Query = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V2', limit: 2000 });
  const v3Query = await EvaluationService.getAdminEvaluations({ dataset: 'RESEARCH', researchVersion: 'V3', limit: 2000 });

  check(
    'Backend Evaluation Service Version Partitioning',
    activeV1Count === 315 && supersededV1Count === 21 && v2Query.evaluations.length === 0 && v3Query.evaluations.length === 0,
    `V1 active: ${activeV1Count}, superseded: ${supersededV1Count} | V2: ${v2Query.evaluations.length} | V3: ${v3Query.evaluations.length}`
  );

  // TEST 6: Simulated Cross-Iteration In-Memory Partitioning
  console.log('\n--- TEST 6: Simulated In-Memory Grouping Isolation ---');
  // Create a combined in-memory list mimicking loading both V1 and V2 in the same browser session
  const mockV1Evals = v1Query.evaluations.filter((e: any) => !e.isSuperseded);
  const mockV2Evals = mockV1Evals.map((e: any) => ({
    ...e,
    id: `v2-mock-${e.id}`,
    researchVersion: 'V2',
    numericalScore: 4.85, // Distinct V2 score
  }));
  const combinedInMemory = [...mockV1Evals, ...mockV2Evals];

  // Apply SubmissionsExplorer partition logic for V1:
  const v1Partition = combinedInMemory.filter((e: any) => {
    const v = (e.researchVersion || 'V1').toUpperCase();
    return (v === 'V1' || v === 'V1.0' || v === 'V1.0_RETEST') && !e.isSuperseded;
  });

  // Apply SubmissionsExplorer partition logic for V2:
  const v2Partition = combinedInMemory.filter((e: any) => {
    const v = (e.researchVersion || 'V1').toUpperCase();
    return (v === 'V2' || v === 'V2.0') && !e.isSuperseded;
  });

  const noCrossContamination =
    v1Partition.length === 315 &&
    v1Partition.every((e: any) => e.numericalScore !== 4.85) &&
    v2Partition.length === 315 &&
    v2Partition.every((e: any) => e.numericalScore === 4.85);

  check(
    'In-Memory Data Partitioning (Zero cross-iteration score replacement)',
    noCrossContamination,
    `V1 partition has 315 records with original scores; V2 partition has 315 records with V2 scores`
  );

  console.log('\n================================================================================');
  const allPassed = results.every((r) => r.passed);
  console.log(`TOTAL TESTS: ${results.length} | PASSED: ${results.filter((r) => r.passed).length} | FAILED: ${results.filter((r) => !r.passed).length}`);
  console.log(`OVERALL STATUS: ${allPassed ? 'ALL INTEGRATION TESTS PASSED' : 'TEST FAILURES DETECTED'}`);
  console.log('================================================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runExportAndAdminTests().catch((err) => {
  console.error('[INTEGRATION ERROR]', err);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
