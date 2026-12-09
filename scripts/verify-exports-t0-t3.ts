import { ExportService } from '../src/services/export.service';
import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('--- STARTING COMPREHENSIVE EXPORTS T0-T3 VERIFICATION ---');

  // 1. Verify DB state & existing calibration scores
  const calibEvals = await prisma.evaluation.findMany({
    where: { sessionId: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
  });
  console.log(`\n1. Database Calibration Evaluations Count: ${calibEvals.length} (Expected: 45)`);
  if (calibEvals.length !== 45) throw new Error(`Expected 45 calibration evaluations, got ${calibEvals.length}`);

  const modelA = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_A');
  const modelB = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_B');
  const modelC = calibEvals.filter((e: any) => e.modelSlot === 'MODEL_C');
  const sumA = modelA.reduce((s: number, e: any) => s + e.numericalScore, 0);
  const sumB = modelB.reduce((s: number, e: any) => s + e.numericalScore, 0);
  const sumC = modelC.reduce((s: number, e: any) => s + e.numericalScore, 0);
  console.log(`Scores check: Model A sum = ${sumA} (expected 1018), Model B sum = ${sumB} (expected 1354), Model C sum = ${sumC} (expected 1434). Total = ${sumA + sumB + sumC} (expected 3806)`);
  if (sumA !== 1018 || sumB !== 1354 || sumC !== 1434) {
    throw new Error('Calibration scores have changed! Immutability violated.');
  }

  const officialEvalsCount = await prisma.evaluation.count({
    where: {
      datasetType: 'OFFICIAL_STUDENT_EVALUATION',
      sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    },
  });
  console.log(`Official Student Evaluations Count: ${officialEvalsCount} (Expected: 0)`);
  if (officialEvalsCount !== 0) throw new Error('Official student evaluations exist unexpectedly!');

  // 2. Class Record Excel Export (TEST_0)
  console.log('\n2. Testing Class Record Excel Export (TEST_0)...');
  const excelT0 = await ExportService.exportClassRecordExcel({ testSet: 'TEST_0' });
  console.log(`Excel T0 size: ${excelT0.length} bytes`);
  if (excelT0.length < 5000) throw new Error('Excel T0 export is suspiciously small');

  // 3. Class Record Excel Export (TEST_1)
  console.log('\n3. Testing Class Record Excel Export (TEST_1)...');
  const excelT1 = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1' });
  console.log(`Excel T1 size: ${excelT1.length} bytes`);
  if (excelT1.length < 3000) throw new Error('Excel T1 export is suspiciously small');

  // 4. Class Record Excel Export (ALL)
  console.log('\n4. Testing Class Record Excel Export (ALL)...');
  const excelAll = await ExportService.exportClassRecordExcel({ testSet: 'ALL' });
  console.log(`Excel ALL size: ${excelAll.length} bytes`);
  if (excelAll.length < excelT0.length) throw new Error('Excel ALL should contain multiple sheets and be larger than single T0');

  // 5. Class Record CSV Export (TEST_0)
  console.log('\n5. Testing Class Record CSV Export (TEST_0)...');
  const csvT0 = await ExportService.exportClassRecordCSV({ testSet: 'TEST_0' });
  const csvT0Lines = csvT0.trim().split('\n');
  console.log(`CSV T0 line count: ${csvT0Lines.length}`);
  if (!csvT0.includes('PRELIMINARY_CALIBRATION')) throw new Error('CSV T0 missing PRELIMINARY_CALIBRATION');
  if (!csvT0.includes('ATTORNEY_REFERENCE')) throw new Error('CSV T0 missing ATTORNEY_REFERENCE');
  if (!csvT0.includes('Attorney Ground Truth Calibration')) throw new Error('CSV T0 missing Attorney Ground Truth Calibration');
  if (!csvT0.includes('Attorney Calibration Weighted Average')) throw new Error('CSV T0 missing calibration summary average');

  // 6. Class Record CSV Export (TEST_1)
  console.log('\n6. Testing Class Record CSV Export (TEST_1)...');
  const csvT1 = await ExportService.exportClassRecordCSV({ testSet: 'TEST_1' });
  console.log(`CSV T1 content:\n${csvT1}`);
  if (csvT1.includes('PRELIMINARY_CALIBRATION')) throw new Error('CSV T1 must NOT include preliminary calibration data');
  if (!csvT1.includes('reserved for future official student testing')) throw new Error('CSV T1 missing reservation message');

  // 7. Class Record CSV Export (ALL)
  console.log('\n7. Testing Class Record CSV Export (ALL)...');
  const csvAll = await ExportService.exportClassRecordCSV({ testSet: 'ALL' });
  if (!csvAll.includes('PRELIMINARY_CALIBRATION')) throw new Error('CSV ALL missing PRELIMINARY_CALIBRATION');
  if (!csvAll.includes('Preliminary Calibration Average (V0)')) throw new Error('CSV ALL missing separate Preliminary Calibration Average');

  // 8. Student Q&A TXT Export (TEST_0)
  console.log('\n8. Testing Student Q&A TXT Export (TEST_0)...');
  const txtT0 = await ExportService.exportStudentQnAResponses({ testSet: 'TEST_0' });
  if (!txtT0.includes('ATTORNEY GROUND TRUTH CALIBRATION PACKET')) throw new Error('TXT T0 missing packet title');
  if (!txtT0.includes('RESEARCH PHASE: V0 (Preliminary Evaluator)')) throw new Error('TXT T0 missing V0 classification');
  if (!txtT0.includes('Attorney-Approved Reference Response (Preliminary Calibration)')) throw new Error('TXT T0 missing reference answer label');
  if (!txtT0.includes('AI Evaluation Results (V0 Preliminary Evaluator)')) throw new Error('TXT T0 missing AI evaluation results label');
  if (txtT0.includes('STUDENT:')) throw new Error('TXT T0 should NOT label attorney reference answers as student answers');

  // 9. Student Q&A TXT Export (TEST_1)
  console.log('\n9. Testing Student Q&A TXT Export (TEST_1)...');
  const txtT1 = await ExportService.exportStudentQnAResponses({ testSet: 'TEST_1' });
  if (!txtT1.includes('Reserved for future official student evaluations')) throw new Error('TXT T1 missing reservation note');
  if (txtT1.includes('ATTORNEY GROUND TRUTH CALIBRATION PACKET')) throw new Error('TXT T1 must not include calibration packet');

  // 10. Student Q&A PDF Export (TEST_0)
  console.log('\n10. Testing Student Q&A PDF Export (TEST_0)...');
  const pdfT0 = await ExportService.exportStudentQnAPDF({ testSet: 'TEST_0' });
  console.log(`PDF T0 size: ${pdfT0.length} bytes`);
  if (pdfT0.length < 10000) throw new Error('PDF T0 export is suspiciously small');
  const pdfT0Header = pdfT0.slice(0, 5).toString('ascii');
  if (!pdfT0Header.startsWith('%PDF-')) throw new Error('PDF T0 export does not have valid PDF header');

  // 11. Student Q&A PDF Export (TEST_1)
  console.log('\n11. Testing Student Q&A PDF Export (TEST_1)...');
  const pdfT1 = await ExportService.exportStudentQnAPDF({ testSet: 'TEST_1' });
  console.log(`PDF T1 size: ${pdfT1.length} bytes`);
  if (pdfT1.length < 1000) throw new Error('PDF T1 export is suspiciously small');
  const pdfT1Header = pdfT1.slice(0, 5).toString('ascii');
  if (!pdfT1Header.startsWith('%PDF-')) throw new Error('PDF T1 export does not have valid PDF header');

  // 12. Student Q&A PDF Export (ALL)
  console.log('\n12. Testing Student Q&A PDF Export (ALL)...');
  const pdfAll = await ExportService.exportStudentQnAPDF({ testSet: 'ALL' });
  console.log(`PDF ALL size: ${pdfAll.length} bytes`);
  if (pdfAll.length < pdfT0.length) throw new Error('PDF ALL should be larger than single T0');

  console.log('\n>>> ALL 12 VERIFICATION CHECKS PASSED SUCCESSFULLY! <<<');
}

main()
  .catch((err) => {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
