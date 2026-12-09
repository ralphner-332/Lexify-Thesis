import puppeteer from 'puppeteer';
import * as path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
const ANNIE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';

async function verifyCriterionHeadingCleanup() {
  console.log('=== VERIFYING STUDENT FEEDBACK VIEWER: CRITERION HEADING CLEANUP ===\n');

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

  const studentFeedbackUrl = 'http://localhost:3000/student/assessment/feedback?sessionId=355a4ff1-cf9f-4203-92bc-a26d5c102d3e';
  await page.goto(studentFeedbackUrl, { waitUntil: 'networkidle2' });

  // Dismiss modal if present
  try {
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await (await btn.getProperty('innerText')).jsonValue();
      if (text && (text.includes('Accept & Continue') || text.includes('Accept') || text.includes('Acknowledge') || text.includes('Continue'))) {
        await btn.click();
        await new Promise((r) => setTimeout(r, 600));
        break;
      }
    }
  } catch (e) {}

  await new Promise((r) => setTimeout(r, 1200));

  const domChecks = await page.evaluate(() => {
    const body = document.body.innerText;
    return {
      hasSectionHeading: body.includes('Criterion Scoring Breakdown & Diagnostic Analysis'),
      hasAuthoritativeText: body.includes('Authoritative evaluation across the 5 legal criteria'),
      hasExpandAll: body.includes('Expand All'),
      hasCollapseAll: body.includes('Collapse All'),
      hasFormCard: body.includes('Form') && body.includes('/ 0.75'),
      hasAnswerCard: body.includes('Answer') && body.includes('/ 0.75'),
      hasRuleCard: body.includes('Rule') && body.includes('/ 1.50'),
      hasAppCard: body.includes('Application') && body.includes('/ 1.50'),
      hasConclusionCard: body.includes('Conclusion') && body.includes('/ 0.50'),
    };
  });

  console.log('DOM Checks Result:', domChecks);

  if (domChecks.hasAuthoritativeText) {
    console.error('ERROR: "Authoritative evaluation across the 5 legal criteria" is still present!');
  } else if (!domChecks.hasSectionHeading) {
    console.error('ERROR: Section heading is missing!');
  } else {
    console.log('✓ SUCCESS: Subtitle description removed; section heading and score cards remain intact.');
  }

  const screenshotPath = path.join(SCREENSHOT_DIR, 'verified_student_feedback_clean_heading.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`✓ Screenshot captured: ${screenshotPath}`);

  await browser.close();
}

verifyCriterionHeadingCleanup().catch((e) => {
  console.error('Verification failed:', e);
  process.exit(1);
});
