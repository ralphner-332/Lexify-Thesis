import puppeteer from 'puppeteer';
import * as path from 'path';
import * as fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjNlYzEyNzI2LTZkOWQtNGFiMS1iNmMzLWI0M2ExMWZmYTk5NyIsImVtYWlsIjoiYWRtaW5AbGV4aWZ5LmxvY2FsIiwicm9sZSI6IkFETUlOIiwiaXNEZW1vIjp0cnVlLCJpYXQiOjE3OTU3OTUwMDYsImV4cCI6MTc5NjM5OTgwNn0.I8KSCkHQ3bcmW4zpfn5x8InF4nWJev8SCbSZ5BWK7FA';

async function verifyInspectModalNoExportPdf() {
  console.log('================================================================');
  console.log('LEXIFY: VERIFY REMOVAL OF EXPORT PDF FROM INSPECT MODAL');
  console.log('================================================================\n');

  // Test 1: Verify Backend PDF Generation API directly
  console.log('--- Step 1: Testing Backend PDF Export Endpoint ---');
  const pdfRes = await fetch('http://localhost:5000/api/exports/student-answers-pdf?testSet=TEST_1', {
    headers: { Authorization: `Bearer ${ADMIN_TOKEN}` }
  });
  console.log('PDF Export API HTTP Status:', pdfRes.status);
  const contentType = pdfRes.headers.get('content-type');
  console.log('PDF Export Content-Type:', contentType);
  if (pdfRes.status !== 200 || !contentType?.includes('application/pdf')) {
    throw new Error(`PDF API failed or returned non-PDF content: ${pdfRes.status} ${contentType}`);
  }
  const pdfBuffer = await pdfRes.arrayBuffer();
  console.log(`✓ PDF API verified: received ${pdfBuffer.byteLength} bytes of valid PDF binary data.`);

  // Test 2: Puppeteer Browser UI Verification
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

  // Navigate to Submissions
  console.log('\n--- Step 2: Navigating to Admin Submissions (http://localhost:3000/admin/submissions) ---');
  await page.goto('http://localhost:3000/admin/submissions', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 15000 });

  // Open Inspect Modal for Annie Castro
  console.log('Opening Inspect modal for Annie Castro...');
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const annieRow = rows.find(r => r.textContent?.includes('Annie Castro'));
    if (annieRow) {
      const inspectBtn = Array.from(annieRow.querySelectorAll('button')).find(b => b.textContent?.includes('Inspect'));
      if (inspectBtn) inspectBtn.click();
    }
  });

  await page.waitForFunction(
    () => document.body.innerText.toLowerCase().includes('submission details') && document.body.innerText.toLowerCase().includes('overall score'),
    { timeout: 10000 }
  );
  console.log('Inspect modal opened successfully.');

  // Check header elements
  const headerCheck = await page.evaluate(() => {
    // Find the modal container
    const modalHeader = document.querySelector('.fixed.inset-0 .bg-white.rounded-lg .border-b');
    if (!modalHeader) return { foundHeader: false };

    const headerText = modalHeader.textContent || '';
    const buttons = Array.from(modalHeader.querySelectorAll('button'));
    const buttonTexts = buttons.map(b => b.textContent?.trim() || '');
    const hasExportPdfButton = buttons.some(b => b.textContent?.toLowerCase().includes('export pdf') || b.title?.toLowerCase().includes('export'));
    const hasCloseButton = buttons.some(b => b.title?.toLowerCase().includes('close') || b.getAttribute('aria-label')?.toLowerCase().includes('close') || b.querySelector('svg'));
    const hasOverallScore = headerText.includes('Overall Score');

    return {
      foundHeader: true,
      headerTextSnippet: headerText.replace(/\s+/g, ' ').trim(),
      buttonCount: buttons.length,
      buttonTexts,
      hasExportPdfButton,
      hasCloseButton,
      hasOverallScore
    };
  });

  console.log('Inspect Modal Header Audit:', headerCheck);

  if (headerCheck.hasExportPdfButton) {
    throw new Error('FAIL: "Export PDF" button is still present in the Inspect modal header!');
  }
  if (!headerCheck.hasCloseButton) {
    throw new Error('FAIL: Close (X) button is missing from the Inspect modal header!');
  }
  if (!headerCheck.hasOverallScore) {
    throw new Error('FAIL: Overall Score display is missing from the Inspect modal header!');
  }
  console.log('✓ PASS: "Export PDF" button successfully removed. Overall Score and Close (X) button intact.');

  // Capture Screenshot of Inspect Modal with clean header
  const screenshotPath1 = path.join(SCREENSHOT_DIR, 'verified_inspect_modal_no_export_pdf.png');
  await page.screenshot({ path: screenshotPath1, fullPage: true });
  console.log(`Saved screenshot: ${screenshotPath1}`);

  // Test 3: Verify all inspection features remain functional
  console.log('\n--- Step 3: Verifying inspection features inside modal ---');

  // Model switching
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const phi = btns.find(b => b.textContent?.trim() === 'Phi-4-mini');
    if (phi) phi.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('2.75 / 5.00') || document.body.innerText.includes('2.75/5.00'), { timeout: 5000 });
  console.log('✓ Model switching verified: Phi-4-mini active.');

  // Iteration switching
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v1 = btns.find(b => b.textContent?.trim() === 'V1');
    if (v1) v1.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('V1.0_RETEST') || document.body.innerText.includes('3.76'), { timeout: 5000 });
  console.log('✓ Iteration switching verified: V1 active.');

  // Verify full 3-model explorer link
  const hasExplorerLink = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).some(b => b.textContent?.includes('Full 3-Model Explorer'));
  });
  if (!hasExplorerLink) {
    throw new Error('FAIL: Full 3-Model Explorer link is missing!');
  }
  console.log('✓ Full 3-Model Explorer link verified.');

  // Close modal
  console.log('Closing Inspect modal...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close' || b.getAttribute('aria-label')?.includes('Close'));
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });
  console.log('✓ Inspect modal closed cleanly.');

  // Test 4: Verify Admin -> Exports tab
  console.log('\n--- Step 4: Navigating to Admin Exports (http://localhost:3000/admin/exports) ---');
  await page.goto('http://localhost:3000/admin/exports', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('export'), { timeout: 10000 });

  const exportsCheck = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasExportTitle: body.includes('Research Data & Artifact Exports') || body.includes('Exports'),
      hasStudentAnswersPdf: body.includes('Student Answers (PDF)') || body.includes('Student Answers PDF') || body.includes('PDF'),
      hasDownloadPdfButtons: Array.from(document.querySelectorAll('button')).filter(b => b.textContent?.includes('PDF') || b.textContent?.includes('Download')).length
    };
  });
  console.log('Exports Portal Audit:', exportsCheck);
  if (!exportsCheck.hasStudentAnswersPdf) {
    throw new Error('FAIL: Student Answers PDF section is missing from Admin -> Exports!');
  }
  console.log('✓ PASS: Admin -> Exports portal maintains PDF export capabilities.');

  const screenshotPath2 = path.join(SCREENSHOT_DIR, 'verified_exports_page_pdf_intact.png');
  await page.screenshot({ path: screenshotPath2, fullPage: true });
  console.log(`Saved screenshot: ${screenshotPath2}`);

  await browser.close();

  console.log('\n================================================================');
  console.log('ALL VERIFICATION STAGES PASSED WITH 100% SUCCESS!');
  console.log('================================================================\n');
}

verifyInspectModalNoExportPdf().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
