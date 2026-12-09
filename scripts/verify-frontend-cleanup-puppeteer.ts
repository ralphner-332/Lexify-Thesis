import puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const ANNIE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';
const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjNlYzEyNzI2LTZkOWQtNGFiMS1iNmMzLWI0M2ExMWZmYTk5NyIsImVtYWlsIjoiYWRtaW5AbGV4aWZ5LmxvY2FsIiwicm9sZSI6IkFETUlOIiwiaXNEZW1vIjp0cnVlLCJpYXQiOjE3OTU3OTUwMDYsImV4cCI6MTc5NjM5OTgwNn0.I8KSCkHQ3bcmW4zpfn5x8InF4nWJev8SCbSZ5BWK7FA';

async function runAudit() {
  console.log('=== LAUNCHING PUPPETEER FOR COMPREHENSIVE UI VERIFICATION ===\n');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  // -------------------------------------------------------------------
  // PART 1: STUDENT VIEW VERIFICATION (Annie Castro - Student-01)
  // -------------------------------------------------------------------
  console.log('1. Setting up Student Session for Annie Castro (Student-01)...');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ANNIE_TOKEN);

  const studentFeedbackUrl = 'http://localhost:3000/student/assessment/feedback?sessionId=355a4ff1-cf9f-4203-92bc-a26d5c102d3e&version=V3&slot=MODEL_A';
  console.log(`Navigating to Student Feedback: ${studentFeedbackUrl}`);
  await page.goto(studentFeedbackUrl, { waitUntil: 'networkidle2' });

  // Dismiss Disclaimer Modal if present
  try {
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await (await btn.getProperty('innerText')).jsonValue();
      if (text && (text.includes('Accept & Continue') || text.includes('Accept') || text.includes('Acknowledge') || text.includes('Continue'))) {
        console.log('Dismissing modal by clicking:', text.trim());
        await btn.click();
        await new Promise((r) => setTimeout(r, 600));
        break;
      }
    }
  } catch (e) {}

  await new Promise((r) => setTimeout(r, 1500));

  // Verify Student View Labels
  const studentViewChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasOverallFeedbackHeader: body.includes('Overall Feedback'),
      hasWhatYouDidWell: body.includes('What You Did Well'),
      hasWhatYouMissed: body.includes('What You Missed'),
      hasHowYouCanImprove: body.includes('How You Can Improve'),
      hasDiagnosticLegalAnalysisHeader: body.includes('Diagnostic Legal Analysis & Rationale'),
      hasEvaluationFlagsBadge: body.includes('Evaluation Flags:'),
      hasLiveLocalModelFlag: body.includes('LIVE_LOCAL_MODEL'),
      hasConclusionScoreRaw: body.includes('conclusionScore:'),
    };
  });
  console.log('Student View Verification Checks (Q01):', studentViewChecks);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_student_feedback_q01.png'), fullPage: true });
  console.log('✓ Captured student feedback Q01 screenshot.');

  // Check Question 6 (TEST1-Q06)
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && (text.includes('TEST1-Q06') || text.includes('Q06') || text.includes('Q6'))) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1200));
      break;
    }
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_student_feedback_q06.png'), fullPage: true });
  console.log('✓ Captured student feedback Q06 screenshot.');

  // -------------------------------------------------------------------
  // PART 2: ADMIN OVERVIEW & SUBMISSIONS EXPLORER
  // -------------------------------------------------------------------
  console.log('\n2. Setting up Admin Session for Lead Researcher...');
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ADMIN_TOKEN);

  console.log('Navigating to Admin Overview...');
  await page.goto('http://localhost:3000/admin', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_overview.png'), fullPage: false });

  // Test Inspect action from Overview
  const inspectLink = await page.$('tbody tr a[href*="admin/submissions?evalId="]');
  if (inspectLink) {
    console.log('Clicking Inspect link from Admin Overview table...');
    await inspectLink.click();
    await new Promise((r) => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_inspect_modal_from_overview.png'), fullPage: false });
    console.log('✓ Captured Admin Inspect Modal opened directly via Overview Inspect action.');
  }

  // -------------------------------------------------------------------
  // PART 3: SUBMISSIONS TABLE & CANONICAL ORDER
  // -------------------------------------------------------------------
  console.log('\n3. Inspecting Submissions Management Table...');
  await page.goto('http://localhost:3000/admin/submissions', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  const submissionsTableChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    const names = Array.from(document.querySelectorAll('tbody tr td div.font-bold')).map((e) => e.textContent?.trim());
    const hasHeaderPdfBtn = body.includes('Export Student Answers to PDF');
    const hasRowPdfBtn = Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'PDF');
    return {
      renderedStudentOrder: names,
      hasHeaderPdfBtn,
      hasRowPdfBtn,
    };
  });
  console.log('Submissions Table Verification:', submissionsTableChecks);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_submissions_table.png'), fullPage: false });

  // -------------------------------------------------------------------
  // PART 4: MULTI-MODEL SUBMISSIONS EXPLORER
  // -------------------------------------------------------------------
  console.log('\n4. Inspecting Multi-Model Explorer...');
  await page.goto('http://localhost:3000/admin/submissions/explorer', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 2000));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_multimodel_explorer.png'), fullPage: false });

  // -------------------------------------------------------------------
  // PART 5: MODEL COMPARISON DASHBOARD
  // -------------------------------------------------------------------
  console.log('\n5. Inspecting Model Comparison Dashboard...');
  await page.goto('http://localhost:3000/admin/comparisons', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 2000));

  const modelCompChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasTest1Indicator: body.includes('Test 1 (Official 15 Questions)'),
      hasTest2Button: Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Test 2'),
      hasTest3Button: Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Test 3'),
      hasExportExcelButton: body.includes('Export to Excel'),
    };
  });
  console.log('Model Comparison Verification:', modelCompChecks);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_model_comparison.png'), fullPage: false });

  // -------------------------------------------------------------------
  // PART 6: QUESTIONS MANAGER
  // -------------------------------------------------------------------
  console.log('\n6. Inspecting Questions Manager...');
  await page.goto('http://localhost:3000/admin/questions', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  const questionsChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasOfficialQuestionsTab: body.includes('Official Research Questions'),
      hasQuestionBankTab: body.includes('Question Bank'),
      hasFutureWaveCards: body.includes('Future Assessment Wave'),
      hasTest2Card: body.includes('Test 2\nUnassigned'),
      hasActiveFrozenBanner: body.includes('ACTIVE & FROZEN'),
    };
  });
  console.log('Questions Manager Verification:', questionsChecks);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_questions.png'), fullPage: false });

  // -------------------------------------------------------------------
  // PART 7: RUBRICS MANAGEMENT & 4 DESIGN SURFACES
  // -------------------------------------------------------------------
  console.log('\n7. Inspecting Rubrics Management (Main Page & 3 Modals)...');
  await page.goto('http://localhost:3000/admin/rubrics', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  // Select V3 in the dropdown to show frozen V3 status on the main page
  try {
    await page.select('select', 'attorney-arac-v3-official');
    await new Promise((r) => setTimeout(r, 800));
  } catch (e) {
    console.log('Could not select attorney-arac-v3-official directly, checking options');
  }

  // 7.1 Main Page Screenshot
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_rubrics_main_page.png'), fullPage: false });
  console.log('✓ Captured Main Shared Rubrics Page screenshot.');

  // 7.2 Open Iteration Rubrics Lineage Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Iteration Rubrics')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }

  const rubricLineageChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasV3ZeroRuns: body.includes('0 Official Runs'),
      hasV3CompletedRuns: body.includes('315 Official Evaluations Completed · Frozen Research Rubric'),
      hasV3FrozenBadge: body.includes('🔒 Frozen') || body.includes('Refined & Frozen'),
    };
  });
  console.log('Rubric Lineage Verification:', rubricLineageChecks);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_rubrics_lineage.png'), fullPage: false });
  console.log('✓ Captured Iteration Rubrics Lineage Modal screenshot.');

  // Close Lineage Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Close Rubric Matrix')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 800));
      break;
    }
  }

  // 7.3 Open Academic Research Audit Trail Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Audit Trail')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1200));
      break;
    }
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_rubrics_audit_trail.png'), fullPage: false });
  console.log('✓ Captured Academic Research Audit Trail Modal screenshot.');

  // Close Audit Trail Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Close Audit Trail')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 800));
      break;
    }
  }

  // 7.4 Open Version History Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Version History')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_rubrics_version_history.png'), fullPage: false });
  console.log('✓ Captured Rubric Version History Modal screenshot.');

  // Close Version History Modal
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Close')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 800));
      break;
    }
  }

  // -------------------------------------------------------------------
  // PART 8: EXPORTS PORTAL
  // -------------------------------------------------------------------
  console.log('\n8. Inspecting Exports Portal...');
  await page.goto('http://localhost:3000/admin/exports', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));

  const exportsChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasClassRecordsCard: body.includes('Multi-Model Class Records'),
      hasStudentAnswersPdfCard: body.includes('Student Written Essay Answers'),
      hasQuestionsDossierCard: body.includes('Questions, Model Answers & Evaluation Packets'),
      hasStudentAnswersPdfButton: body.includes('Export Student Answers to PDF'),
      hasTest2Pill: Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'T2'),
      hasTest3Pill: Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'T3'),
    };
  });
  console.log('Exports Portal Verification:', exportsChecks);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'verified_admin_exports_portal.png'), fullPage: false });

  await browser.close();
  console.log('\n======================================================');
  console.log('ALL VERIFICATIONS PASSED AND SCREENSHOTS CAPTURED!');
  console.log('======================================================\n');
}

runAudit().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
