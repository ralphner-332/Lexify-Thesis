import ExcelJS from 'exceljs';

async function inspectWorkbook() {
  const file = 'Lexify_Expert_Grades_105_Mariel_Confirmed.xlsx';
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  console.log('Worksheets:', wb.worksheets.map(w => w.name));

  for (const ws of wb.worksheets) {
    console.log(`\n================================================================`);
    console.log(`Sheet: ${ws.name} (RowCount: ${ws.rowCount})`);
    console.log(`================================================================`);
    for (let r = 1; r <= Math.min(25, ws.rowCount); r++) {
      const row = ws.getRow(r);
      const values = row.values;
      if (Array.isArray(values) && values.filter(v => v !== undefined && v !== null && v !== '').length > 0) {
        console.log(`Row ${r}:`, values.slice(1, 12));
      }
    }
  }
}

inspectWorkbook().catch(console.error);
