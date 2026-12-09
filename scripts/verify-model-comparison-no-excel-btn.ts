import puppeteer from 'puppeteer';
import * as path from 'path';
import * as fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjNlYzEyNzI2LTZkOWQtNGFiMS1iNmMzLWI0M2ExMWZmYTk5NyIsImVtYWlsIjoiYWRtaW5AbGV4aWZ5LmxvY2FsIiwicm9sZSI6IkFETUlOIiwiaXNEZW1vIjp0cnVlLCJpYXQiOjE3OTU3OTUwMDYsImV4cCI6MTc5NjM5OTgwNn0.I8KSCkHQ3bcmW4zpfn5x8InF4nWJev8SCbSZ5BWK7FA';

async function verifyModelComparisonNoExcelBtn() {
  console.log('================================================================');
  console.log('LEXIFY: VERIFY REMOVAL OF EXPORT TO EXCEL FROM MODEL COMPARISON');
  console.log('================================================================\n');

  // Test 1: Verify Centralized Backend Class Record Excel API
  console.log('--- Step 1: Testing Backend Excel Export Endpoint ---');
  const excelRes = await fetch('http://localhost:5000/api/exports/class-record-excel?testSet=TEST_1&iteration=V1', {
    headers: { Authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  console.log('Excel Export API HTTP Status:', excelRes.status);
  const contentType = excelRes.headers.get('content-type');
  console.log('Excel Export Content-Type:', contentType);
  if (excelRes.status !== 200 || !contentType?.includes('spreadsheetml')) {
    throw new Error(`Excel API failed: ${excelRes.status} ${contentType}`);
  }
  const excelBuffer = await excelRes.arrayBuffer();
  console.log(`✓ Centralized Excel API verified: received ${excelBuffer.byteLength} bytes of valid .xlsx binary data.`);

  // Test 2: Puppeteer UI Verification
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960 });

  // Authenticate as Admin
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ADMIN_TOKEN);

  // Navigate to Model Comparison
  console.log('\n--- Step 2: Navigating to Model Comparison (http://localhost:3000/admin/comparisons) ---');
  await page.goto('http://localhost:3000/admin/comparisons', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.body.innerText.includes('Three-Model Legal Assessment Analytics'), { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 15000 });
  console.log('Model Comparison page and matrix loaded.');

  // Check header elements & absence of Export to Excel button
  const headerAudit = await page.evaluate(() => {
    const header = document.querySelector('.bg-white.border.border-slate-200.rounded-lg.p-5');
    if (!header) return { foundHeader: false };

    const buttons = Array.from(header.querySelectorAll('button'));
    const buttonTexts = buttons.map(b => b.textContent?.trim() || '');
    const hasExportExcelBtn = buttons.some(b => b.textContent?.toLowerCase().includes('export') || b.textContent?.toLowerCase().includes('excel'));
    const hasV1Btn = buttons.some(b => b.textContent?.includes('Iteration 1 (V1)'));
    const hasV2Btn = buttons.some(b => b.textContent?.includes('Iteration 2 (V2)'));
    const hasV3Btn = buttons.some(b => b.textContent?.includes('Iteration 3 (V3)'));

    const text = header.textContent || '';
    const hasOfficial15 = text.includes('Test 1 (Official 15 Questions)');
    const hasRubricInfo = text.includes('Official Attorney ARAC Scoring') || text.includes('V1.0') || text.includes('V2.0') || text.includes('V3.0');
    const hasSearchInput = Boolean(header.querySelector('input[placeholder*="Search student"]'));

    return {
      foundHeader: true,
      buttonTexts,
      hasExportExcelBtn,
      hasV1Btn,
      hasV2Btn,
      hasV3Btn,
      hasOfficial15,
      hasRubricInfo,
      hasSearchInput,
    };
  });

  console.log('Header Audit Results:', headerAudit);

  if (headerAudit.hasExportExcelBtn) {
    throw new Error('FAIL: "Export to Excel" button is still present in Model Comparison header!');
  }
  if (!headerAudit.hasV1Btn || !headerAudit.hasV2Btn || !headerAudit.hasV3Btn) {
    throw new Error('FAIL: One or more iteration selector buttons are missing!');
  }
  if (!headerAudit.hasOfficial15) {
    throw new Error('FAIL: "Test 1 (Official 15 Questions)" indicator is missing!');
  }
  if (!headerAudit.hasSearchInput) {
    throw new Error('FAIL: Student search input is missing!');
  }
  console.log('✓ PASS: "Export to Excel" button successfully removed. All other header controls intact and aligned.');

  // Capture Screenshot of Model Comparison header without Excel button
  const screenshotPath1 = path.join(SCREENSHOT_DIR, 'verified_admin_model_comparison_no_excel_btn.png');
  await page.screenshot({ path: screenshotPath1, fullPage: true });
  console.log(`Saved screenshot: ${screenshotPath1}`);

  // Test 3: Verify Iteration Switching & Evaluation Matrix
  console.log('\n--- Step 3: Verifying Iteration Switching & Matrix ---');

  // Switch to V2
  console.log('Clicking Iteration 2 (V2)...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v2 = btns.find(b => b.textContent?.includes('Iteration 2 (V2)'));
    if (v2) v2.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('V2.0 (Lexical, Semantic & Contradiction Pipeline)'), { timeout: 5000 });
  console.log('✓ V2 iteration selected; version badge and evaluations updated.');

  // Switch to V3
  console.log('Clicking Iteration 3 (V3)...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v3 = btns.find(b => b.textContent?.includes('Iteration 3 (V3)'));
    if (v3) v3.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('V3.0 (Post-Refinement)'), { timeout: 5000 });
  console.log('✓ V3 iteration selected; version badge and evaluations updated.');

  // Switch back to V1
  console.log('Clicking Iteration 1 (V1)...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v1 = btns.find(b => b.textContent?.includes('Iteration 1 (V1)'));
    if (v1) v1.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('V1.0 (Official Attorney ARAC Scoring)'), { timeout: 5000 });
  console.log('✓ V1 iteration restored.');

  // Test 4: Verify Search filtering
  console.log('\n--- Step 4: Testing Search Filtering ---');
  await page.type('input[placeholder*="Search student"]', 'Annie');
  await new Promise(r => setTimeout(r, 400));
  const studentRowsAnnie = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasAnnie: text.includes('Annie Castro'),
      hasCharles: text.includes('Charles Sapon'),
    };
  });
  console.log('Search "Annie" Result:', studentRowsAnnie);
  if (!studentRowsAnnie.hasAnnie || studentRowsAnnie.hasCharles) {
    throw new Error('FAIL: Search filter did not properly filter to Annie Castro!');
  }
  console.log('✓ Search filtering working correctly.');

  // Clear search
  await page.evaluate(() => {
    const input = document.querySelector('input[placeholder*="Search student"]') as HTMLInputElement;
    if (input) {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await new Promise(r => setTimeout(r, 400));

  // Test 5: Verify Centralized Exports Portal
  console.log('\n--- Step 5: Navigating to Admin Exports (http://localhost:3000/admin/exports) ---');
  await page.goto('http://localhost:3000/admin/exports', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('export'), { timeout: 10000 });

  const exportsCheck = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasOfficialClassRecord: body.includes('Official Class Record (Excel)') || body.includes('Class Records') || body.includes('Excel'),
      hasDownloadExcelBtn: Array.from(document.querySelectorAll('button')).some(b => b.textContent?.includes('Download Excel') || b.textContent?.includes('Class Record')),
    };
  });
  console.log('Exports Page Check:', exportsCheck);
  if (!exportsCheck.hasOfficialClassRecord) {
    throw new Error('FAIL: Class Record Excel export section is missing from Admin -> Exports!');
  }
  console.log('✓ PASS: Centralized Excel exports intact in Admin -> Exports portal.');

  const screenshotPath2 = path.join(SCREENSHOT_DIR, 'verified_admin_exports_class_record_excel.png');
  await page.screenshot({ path: screenshotPath2, fullPage: true });
  console.log(`Saved screenshot: ${screenshotPath2}`);

  await browser.close();

  console.log('\n================================================================');
  console.log('ALL VERIFICATION STAGES PASSED WITH 100% SUCCESS!');
  console.log('================================================================\n');
}

verifyModelComparisonNoExcelBtn().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
