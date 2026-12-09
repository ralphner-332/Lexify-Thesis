import puppeteer from 'puppeteer';
import * as path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
const ANNIE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';

async function verifyStudentDashboardCard() {
  console.log('=== VERIFYING STUDENT DASHBOARD TEST 1 CARD ===\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960 });

  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ANNIE_TOKEN);

  await page.goto('http://localhost:3000/student', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1200));

  const cardDetails = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasPhilippinePartnershipLaw: body.includes('Philippine Partnership Law'),
      has15LawyerApproved: body.includes('15 Lawyer-Approved Analytical Problems'),
      hasLawyerApproved: body.includes('Lawyer-Approved'),
      hasTest1: body.includes('Test 1'),
      hasSubmitted: body.includes('Submitted'),
      hasViewEvaluation: body.includes('View Evaluation'),
      has15Questions: body.includes('15 Questions · TEST1-Q01 – TEST1-Q15'),
    };
  });

  console.log('Card DOM Verification Results:', cardDetails);

  if (cardDetails.has15LawyerApproved) {
    console.error('ERROR: "15 Lawyer-Approved Analytical Problems" is still present!');
  } else if (!cardDetails.hasPhilippinePartnershipLaw) {
    console.error('ERROR: "Philippine Partnership Law" not found!');
  } else {
    console.log('✓ SUCCESS: Test 1 card description displays only "Philippine Partnership Law".');
  }

  const screenshotPath = path.join(SCREENSHOT_DIR, 'verified_student_dashboard_test1_clean.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`✓ Screenshot saved to: ${screenshotPath}`);

  await browser.close();
}

verifyStudentDashboardCard().catch((e) => {
  console.error('Verification failed:', e);
  process.exit(1);
});
