import puppeteer from 'puppeteer';
import * as path from 'path';
import * as fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjNlYzEyNzI2LTZkOWQtNGFiMS1iNmMzLWI0M2ExMWZmYTk5NyIsImVtYWlsIjoiYWRtaW5AbGV4aWZ5LmxvY2FsIiwicm9sZSI6IkFETUlOIiwiaXNEZW1vIjp0cnVlLCJpYXQiOjE3OTU3OTUwMDYsImV4cCI6MTc5NjM5OTgwNn0.I8KSCkHQ3bcmW4zpfn5x8InF4nWJev8SCbSZ5BWK7FA';

async function verifyAdminInspectIterationBug() {
  console.log('================================================================');
  console.log('LEXIFY: ADMIN INSPECT RESEARCH ITERATION BUG VERIFICATION');
  console.log('================================================================\n');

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

  // -------------------------------------------------------------------
  // TEST 1: Overview -> Inspect -> Deep Link Auto-Open -> Close
  // -------------------------------------------------------------------
  console.log('--- Step 1: Navigating to Admin Overview (http://localhost:3000/admin) ---');
  await page.goto('http://localhost:3000/admin', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.querySelectorAll('tbody tr a[href*="/admin/submissions?evalId="]').length > 0, { timeout: 10000 });

  console.log('Clicking Inspect on recent submission row in Overview...');
  const inspectLinks = await page.$$('a[href*="/admin/submissions?evalId="]');
  const href = await (await inspectLinks[0].getProperty('href')).jsonValue();
  console.log('Target Inspect Link Href:', href);

  await inspectLinks[0].click();

  // Wait for modal to render on client-side navigation
  console.log('Waiting for modal to render on /admin/submissions...');
  await page.waitForFunction(
    () => document.body.innerText.toLowerCase().includes('submission details') && document.body.innerText.toLowerCase().includes('overall score'),
    { timeout: 15000 }
  );

  console.log('Inspect modal opened successfully!');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_inspect_modal_from_overview.png'), fullPage: true });

  // Close modal to trigger searchParams cleanup
  console.log('Closing Inspect modal...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });
  console.log('Modal closed successfully.');

  // Verify URL query params were consumed/cleaned after close
  const currentUrl1 = page.url();
  console.log(`Current URL after modal close: ${currentUrl1}`);
  const hasQuery1 = currentUrl1.includes('evalId=') || currentUrl1.includes('sessionId=');
  console.log(`URL query params cleared: ${!hasQuery1}`);
  if (hasQuery1) {
    throw new Error(`Expected search params to be cleared after closing modal, but found: ${currentUrl1}`);
  }

  // -------------------------------------------------------------------
  // TEST 2: Select Iteration 1 (V1) -> Inspect -> Verify V1 Scores
  // -------------------------------------------------------------------
  console.log('\n--- Step 2: Selecting Iteration 1 (V1) on Submissions page ---');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v1Btn = btns.find(b => b.textContent?.includes('Iteration 1 (V1)'));
    if (v1Btn) v1Btn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  // Find Annie Castro's Inspect button
  console.log('Clicking Inspect on Annie Castro (Student-01) under V1...');
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const row = rows.find(r => r.textContent?.includes('Annie Castro'));
    if (row) {
      const btns = Array.from(row.querySelectorAll('button'));
      const inspectBtn = btns.find(b => b.textContent?.includes('Inspect'));
      if (inspectBtn) inspectBtn.click();
    }
  });

  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // Verify V1 Scores in Modal
  const v1ModalData = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasV1Badge: body.includes('V1.0_RETEST') || body.includes('V1'),
      hasQ06Score376: body.includes('3.76 / 5.00') || body.includes('3.76/5.00') || body.includes('3.76 / 5'),
      hasQ06Score070: body.includes('0.70 / 5.00') || body.includes('0.70/5.00') || body.includes('0.7 / 5'),
    };
  });
  console.log('V1 Modal Verification Results:', v1ModalData);
  if (!v1ModalData.hasQ06Score376) {
    throw new Error(`Expected V1 Llama Q06 score 3.76 / 5.00, but not found!`);
  }
  if (v1ModalData.hasQ06Score070) {
    throw new Error(`BUG REPRODUCED: V3 score 0.70 / 5.00 erroneously displayed under V1!`);
  }
  console.log('✓ V1 VERIFICATION PASSED: Official V1 evaluation correctly rendered (Q06 Llama: 3.76 / 5.00).');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_inspect_modal_v1.png'), fullPage: true });

  // Close modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // -------------------------------------------------------------------
  // TEST 3: Select Iteration 2 (V2) -> Inspect -> Verify V2 Scores
  // -------------------------------------------------------------------
  console.log('\n--- Step 3: Selecting Iteration 2 (V2) on Submissions page ---');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v2Btn = btns.find(b => b.textContent?.includes('Iteration 2 (V2)'));
    if (v2Btn) v2Btn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  // Click Inspect on Annie Castro under V2
  console.log('Clicking Inspect on Annie Castro (Student-01) under V2...');
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const row = rows.find(r => r.textContent?.includes('Annie Castro'));
    if (row) {
      const btns = Array.from(row.querySelectorAll('button'));
      const inspectBtn = btns.find(b => b.textContent?.includes('Inspect'));
      if (inspectBtn) inspectBtn.click();
    }
  });
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // Verify V2 Scores in Modal
  const v2ModalData = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasV2Badge: body.includes('V2'),
      hasQ06Score500: body.includes('5.00 / 5.00') || body.includes('5.00/5.00') || body.includes('5 / 5'),
      hasQ06Score070: body.includes('0.70 / 5.00') || body.includes('0.70/5.00'),
    };
  });
  console.log('V2 Modal Verification Results:', v2ModalData);
  if (!v2ModalData.hasQ06Score500) {
    throw new Error(`Expected V2 Llama Q06 score 5.00 / 5.00, but not found!`);
  }
  if (v2ModalData.hasQ06Score070) {
    throw new Error(`BUG REPRODUCED: V3 score 0.70 / 5.00 erroneously displayed under V2!`);
  }
  console.log('✓ V2 VERIFICATION PASSED: Official V2 evaluation correctly rendered (Q06 Llama: 5.00 / 5.00).');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_inspect_modal_v2.png'), fullPage: true });

  // Close modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // -------------------------------------------------------------------
  // TEST 4: Select Iteration 3 (V3) -> Inspect -> Verify V3 Scores
  // -------------------------------------------------------------------
  console.log('\n--- Step 4: Selecting Iteration 3 (V3) on Submissions page ---');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v3Btn = btns.find(b => b.textContent?.includes('Iteration 3 (V3)'));
    if (v3Btn) v3Btn.click();
  });
  await new Promise((r) => setTimeout(r, 600));

  // Click Inspect on Annie Castro under V3
  console.log('Clicking Inspect on Annie Castro (Student-01) under V3...');
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const row = rows.find(r => r.textContent?.includes('Annie Castro'));
    if (row) {
      const btns = Array.from(row.querySelectorAll('button'));
      const inspectBtn = btns.find(b => b.textContent?.includes('Inspect'));
      if (inspectBtn) inspectBtn.click();
    }
  });
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // Verify V3 Scores in Modal
  const v3ModalData = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasV3Badge: body.includes('V3'),
      hasQ06Score070: body.includes('0.70 / 5.00') || body.includes('0.70/5.00') || body.includes('0.7 / 5'),
    };
  });
  console.log('V3 Modal Verification Results:', v3ModalData);
  if (!v3ModalData.hasQ06Score070) {
    throw new Error(`Expected V3 Llama Q06 score 0.70 / 5.00, but not found!`);
  }
  console.log('✓ V3 VERIFICATION PASSED: Official V3 evaluation correctly rendered (Q06 Llama: 0.70 / 5.00).');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_inspect_modal_v3.png'), fullPage: true });

  // -------------------------------------------------------------------
  // TEST 5: Model Switching inside Modal (Phi-4-mini & Gemma 2)
  // -------------------------------------------------------------------
  console.log('\n--- Step 5: Switching Models inside Inspect Modal ---');
  // Switch to Phi-4-mini
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const phiBtn = btns.find(b => b.textContent?.trim() === 'Phi-4-mini');
    if (phiBtn) phiBtn.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('2.75 / 5.00') || document.body.innerText.includes('2.75/5.00'), { timeout: 5000 });
  console.log('✓ Phi-4-mini score verified (2.75 / 5.00).');

  // Switch to Gemma 2
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const gemmaBtn = btns.find(b => b.textContent?.trim() === 'Gemma 2');
    if (gemmaBtn) gemmaBtn.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('3.50 / 5.00') || document.body.innerText.includes('3.50/5.00'), { timeout: 5000 });
  console.log('✓ Gemma 2 score verified (3.50 / 5.00).');

  // Switch back to Llama 3.2
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const llamaBtn = btns.find(b => b.textContent?.trim() === 'Llama 3.2');
    if (llamaBtn) llamaBtn.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('0.70 / 5.00') || document.body.innerText.includes('0.70/5.00'), { timeout: 5000 });
  console.log('✓ Returned to Llama 3.2 (0.70 / 5.00).');

  // -------------------------------------------------------------------
  // TEST 6: In-Modal Iteration Switching
  // -------------------------------------------------------------------
  console.log('\n--- Step 6: Testing In-Modal Iteration Switching Buttons ---');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v1Btn = btns.find(b => b.textContent?.trim() === 'V1');
    if (v1Btn) v1Btn.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('3.76 / 5.00') || document.body.innerText.includes('3.76/5.00'), { timeout: 5000 });
  console.log('✓ In-modal switch to V1 rendered 3.76 / 5.00.');

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const v3Btn = btns.find(b => b.textContent?.trim() === 'V3');
    if (v3Btn) v3Btn.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('0.70 / 5.00') || document.body.innerText.includes('0.70/5.00'), { timeout: 5000 });
  console.log('✓ In-modal switch to V3 rendered 0.70 / 5.00.');

  // Close modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // -------------------------------------------------------------------
  // TEST 7: Inspect Another Student (Charles Sapon - Student-02)
  // -------------------------------------------------------------------
  console.log('\n--- Step 7: Inspecting Another Student (Charles Sapon) ---');
  await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const row = rows.find(r => r.textContent?.includes('Charles Sapon'));
    if (row) {
      const btns = Array.from(row.querySelectorAll('button'));
      const inspectBtn = btns.find(b => b.textContent?.includes('Inspect'));
      if (inspectBtn) inspectBtn.click();
    }
  });
  await page.waitForFunction(() => document.body.innerText.includes('Charles Sapon') && document.body.innerText.includes('charles.sapon@urios.edu.ph'), { timeout: 5000 });
  console.log('✓ Charles Sapon modal verified.');

  // Close modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const closeBtn = btns.find(b => b.textContent?.trim() === 'Close');
    if (closeBtn) closeBtn.click();
  });
  await page.waitForFunction(() => !document.body.innerText.toLowerCase().includes('submission details'), { timeout: 5000 });

  // -------------------------------------------------------------------
  // TEST 8: Re-Navigating from Overview
  // -------------------------------------------------------------------
  console.log('\n--- Step 8: Re-Navigating from Admin Overview to Submissions Inspect ---');
  await page.goto('http://localhost:3000/admin', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.querySelectorAll('tbody tr a[href*="/admin/submissions?evalId="]').length > 0, { timeout: 10000 });
  const newInspectLinks = await page.$$('a[href*="/admin/submissions?evalId="]');
  await newInspectLinks[0].click();
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('submission details') && document.body.innerText.toLowerCase().includes('overall score'), { timeout: 15000 });
  console.log('✓ Direct Overview re-navigation modal opened successfully.');

  await browser.close();
  console.log('\n================================================================');
  console.log('ALL 8/8 ADMIN INSPECT ITERATION TESTS PASSED WITH 100% SUCCESS!');
  console.log('================================================================');
}

verifyAdminInspectIterationBug().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
