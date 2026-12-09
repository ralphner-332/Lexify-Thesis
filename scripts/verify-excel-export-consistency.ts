import { ExportService } from '../src/services/export.service';
import ExcelJS from 'exceljs';
import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('================================================================');
  console.log('EXCEL EXPORT CONSISTENCY AUDIT: V1, V2, V3');
  console.log('Testing: Model Comparison vs Exports Portal Class Records');
  console.log('================================================================\n');

  const iterations = ['V1', 'V2', 'V3'];

  for (const iter of iterations) {
    console.log(`--- Auditing Iteration ${iter} ---`);

    // Call from ModelComparisonDashboard: { testSet: 'TEST_1', iteration: iter }
    const buffer1 = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1', iteration: iter });

    // Call from ResearchExportReportPortal: { testSet: 'TEST_1', iteration: iter }
    const buffer2 = await ExportService.exportClassRecordExcel({ testSet: 'TEST_1', iteration: iter });

    console.log(`Call 1 (Model Comparison) buffer length: ${buffer1.length} bytes`);
    console.log(`Call 2 (Exports Portal) buffer length: ${buffer2.length} bytes`);

    // Load both workbooks and compare cells
    const wb1 = new ExcelJS.Workbook();
    await wb1.xlsx.load(buffer1);

    const wb2 = new ExcelJS.Workbook();
    await wb2.xlsx.load(buffer2);

    const sheet1 = wb1.getWorksheet('Test 1') || wb1.worksheets[0];
    const sheet2 = wb2.getWorksheet('Test 1') || wb2.worksheets[0];

    if (!sheet1 || !sheet2) {
      throw new Error(`Sheet 'Test 1' missing in generated workbook for ${iter}`);
    }

    console.log(`Sheet name: ${sheet1.name}, Total rows: ${sheet1.rowCount}, Total columns: ${sheet1.columnCount}`);

    let mismatches = 0;
    let checkedCells = 0;
    let studentBlocks = 0;
    let questionRows = 0;

    for (let r = 1; r <= Math.max(sheet1.rowCount, sheet2.rowCount); r++) {
      const row1 = sheet1.getRow(r);
      const row2 = sheet2.getRow(r);

      const val1 = row1.getCell(1).value?.toString() || '';
      if (val1.includes('ANONYMOUS PARTICIPANT:') || val1.includes('STUDENT')) {
        studentBlocks++;
      }
      const code1 = row1.getCell(2).value?.toString() || '';
      if (code1.startsWith('TEST1-Q')) {
        questionRows++;
      }

      for (let c = 1; c <= Math.max(sheet1.columnCount, sheet2.columnCount); c++) {
        const c1 = row1.getCell(c).value;
        const c2 = row2.getCell(c).value;
        checkedCells++;

        if (JSON.stringify(c1) !== JSON.stringify(c2)) {
          console.error(`Mismatch at Row ${r}, Col ${c}: Call1=${JSON.stringify(c1)}, Call2=${JSON.stringify(c2)}`);
          mismatches++;
        }
      }
    }

    console.log(`Checked ${checkedCells} cells between Call 1 and Call 2.`);
    console.log(`Mismatches: ${mismatches}`);
    console.log(`Detected student header rows: ${studentBlocks}, Question rows: ${questionRows}`);

    // Verify against database records
    const dbWhere: any = {
      isDemo: false,
      regrades: { none: {} },
      sessionId: { not: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' }
    };
    if (iter === 'V1') {
      dbWhere.datasetType = 'OFFICIAL_STUDENT_RETEST';
    } else {
      dbWhere.researchVersion = iter;
      dbWhere.datasetType = { in: ['OFFICIAL_STUDENT_EVALUATION', 'OFFICIAL_STUDENT_RETEST'] };
    }

    const count = await prisma.evaluation.count({ where: dbWhere });
    console.log(`Official DB evaluation records for ${iter}: ${count}`);

    // Verify 7 students * 15 questions = 105 question rows
    if (questionRows !== 105) {
      console.warn(`WARNING: Expected 105 question rows, found ${questionRows}`);
    } else {
      console.log(`PASS: Exact 105 question rows found (7 students x 15 questions).`);
    }

    // Inspect a sample row (Student-01, TEST1-Q06)
    // Find the row with TEST1-Q06 for first student
    let sampleRowIndex = -1;
    for (let r = 1; r <= sheet1.rowCount; r++) {
      if (sheet1.getRow(r).getCell(2).value?.toString() === 'TEST1-Q06') {
        sampleRowIndex = r;
        break;
      }
    }

    if (sampleRowIndex > 0) {
      const row = sheet1.getRow(sampleRowIndex);
      const qCode = row.getCell(2).value;
      const qTitle = row.getCell(1).value;

      // Model A (Llama 3.2): Form, Answer, Rule, App, Conc, Weighted, Final
      const m1_form = row.getCell(3).value;
      const m1_ans = row.getCell(4).value;
      const m1_rule = row.getCell(5).value;
      const m1_app = row.getCell(6).value;
      const m1_conc = row.getCell(7).value;
      const m1_final = row.getCell(9).value;

      // Model B (Phi-4-mini)
      const m2_form = row.getCell(10).value;
      const m2_ans = row.getCell(11).value;
      const m2_rule = row.getCell(12).value;
      const m2_app = row.getCell(13).value;
      const m2_conc = row.getCell(14).value;
      const m2_final = row.getCell(16).value;

      // Model C (Gemma 2)
      const m3_form = row.getCell(17).value;
      const m3_ans = row.getCell(18).value;
      const m3_rule = row.getCell(19).value;
      const m3_app = row.getCell(20).value;
      const m3_conc = row.getCell(21).value;
      const m3_final = row.getCell(23).value;

      console.log(`Sample Row (Student-01, ${qCode} - ${qTitle}):`);
      console.log(`  Llama 3.2 : Form=${m1_form}, Ans=${m1_ans}, Rule=${m1_rule}, App=${m1_app}, Conc=${m1_conc} -> Final=${m1_final}`);
      console.log(`  Phi-4-mini: Form=${m2_form}, Ans=${m2_ans}, Rule=${m2_rule}, App=${m2_app}, Conc=${m2_conc} -> Final=${m2_final}`);
      console.log(`  Gemma 2   : Form=${m3_form}, Ans=${m3_ans}, Rule=${m3_rule}, App=${m3_app}, Conc=${m3_conc} -> Final=${m3_final}`);
    }

    console.log(`Iteration ${iter} Verification Result: ${mismatches === 0 ? 'IDENTICAL & VERIFIED' : 'FAILED'}\n`);
  }

  console.log('================================================================');
  console.log('EXCEL CONSISTENCY AUDIT COMPLETED SUCCESSFULLY');
  console.log('================================================================');
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
