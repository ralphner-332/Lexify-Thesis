import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');

const ANNIE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';
const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjNlYzEyNzI2LTZkOWQtNGFiMS1iNmMzLWI0M2ExMWZmYTk5NyIsImVtYWlsIjoiYWRtaW5AbGV4aWZ5LmxvY2FsIiwicm9sZSI6IkFETUlOIiwiaXNEZW1vIjp0cnVlLCJpYXQiOjE3OTU3OTUwMDYsImV4cCI6MTc5NjM5OTgwNn0.I8KSCkHQ3bcmW4zpfn5x8InF4nWJev8SCbSZ5BWK7FA';

async function main() {
  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  console.log('=== LAUNCHING PUPPETEER FOR ACCURATE LIVE UI VERIFICATION ===\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // -------------------------------------------------------------
  // PART 1: STUDENT VIEW VERIFICATION (Annie Castro - Student-01)
  // -------------------------------------------------------------
  console.log('1. Setting up Student Session for Annie Castro (Student-01)...');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ANNIE_TOKEN);

  const studentFeedbackUrl = 'http://localhost:3000/student/assessment/feedback?sessionId=355a4ff1-cf9f-4203-92bc-a26d5c102d3e';
  console.log(`Navigating to Student Feedback: ${studentFeedbackUrl}`);
  await page.goto(studentFeedbackUrl, { waitUntil: 'networkidle2' });

  // Dismiss Disclaimer Modal if present
  console.log('Checking for Security & Data Privacy Notice Modal...');
  try {
    const buttons = await page.$$('button');
    for (const btn of buttons) {
      const text = await (await btn.getProperty('innerText')).jsonValue();
      if (text && (text.includes('Accept & Continue') || text.includes('Accept') || text.includes('Acknowledge'))) {
        console.log('Dismissing Disclaimer Modal by clicking:', text.trim());
        await btn.click();
        await new Promise((r) => setTimeout(r, 800));
        break;
      }
    }
  } catch (e) {
    console.log('No disclaimer modal found or already dismissed.');
  }

  // Wait for feedback viewer content
  await page.waitForSelector('h1', { timeout: 10000 });
  const title = await page.$eval('h1', (el) => el.innerText);
  console.log('Page Title:', title);

  // Select Question 6 (TEST1-Q06)
  console.log('Selecting Question 6 (TEST1-Q06)...');
  const allButtons = await page.$$('button');
  for (const btn of allButtons) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && (text.includes('TEST1-Q06') || text.includes('Q06') || text.includes('Q6'))) {
      console.log('Clicking question button:', text.replace(/\n/g, ' '));
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }

  // --- MODEL A: Llama 3.2 ---
  console.log('\n--- Model A: Meta Llama 3.2 3B ---');
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Llama 3.2')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }

  const llamaDetails = await page.evaluate(() => {
    const body = document.body.innerText;
    const scoreMatch = body.match(/(\d+\.\d+)\s*\/\s*5\.00/);
    const formMatch = body.match(/FORM[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const answerMatch = body.match(/ANSWER[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const ruleMatch = body.match(/RULE[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const appMatch = body.match(/APPLICATION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const concMatch = body.match(/CONCLUSION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    return {
      score: scoreMatch ? scoreMatch[0] : 'N/A',
      form: formMatch ? `${formMatch[1]}/${formMatch[2]}` : 'N/A',
      answer: answerMatch ? `${answerMatch[1]}/${answerMatch[2]}` : 'N/A',
      rule: ruleMatch ? `${ruleMatch[1]}/${ruleMatch[2]}` : 'N/A',
      app: appMatch ? `${appMatch[1]}/${appMatch[2]}` : 'N/A',
      conc: concMatch ? `${concMatch[1]}/${concMatch[2]}` : 'N/A',
    };
  });
  console.log('Rendered Llama Details:', llamaDetails);

  const studentLlamaPath = path.join(SCREENSHOT_DIR, 'student_v3_llama_q06.png');
  await page.screenshot({ path: studentLlamaPath, fullPage: true });
  console.log(`✓ Screenshot saved: ${studentLlamaPath}`);

  // --- MODEL B: Phi-4-mini ---
  console.log('\n--- Model B: Microsoft Phi-4-mini 3.8B ---');
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Phi-4-mini')) {
      console.log('Clicking Phi-4-mini tab...');
      await btn.click();
      await new Promise((r) => setTimeout(r, 1200));
      break;
    }
  }

  const phiDetails = await page.evaluate(() => {
    const body = document.body.innerText;
    const scoreMatch = body.match(/(\d+\.\d+)\s*\/\s*5\.00/);
    const formMatch = body.match(/FORM[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const answerMatch = body.match(/ANSWER[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const ruleMatch = body.match(/RULE[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const appMatch = body.match(/APPLICATION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const concMatch = body.match(/CONCLUSION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    return {
      score: scoreMatch ? scoreMatch[0] : 'N/A',
      form: formMatch ? `${formMatch[1]}/${formMatch[2]}` : 'N/A',
      answer: answerMatch ? `${answerMatch[1]}/${answerMatch[2]}` : 'N/A',
      rule: ruleMatch ? `${ruleMatch[1]}/${ruleMatch[2]}` : 'N/A',
      app: appMatch ? `${appMatch[1]}/${appMatch[2]}` : 'N/A',
      conc: concMatch ? `${concMatch[1]}/${concMatch[2]}` : 'N/A',
    };
  });
  console.log('Rendered Phi Details:', phiDetails);

  const studentPhiPath = path.join(SCREENSHOT_DIR, 'student_v3_phi_q06.png');
  await page.screenshot({ path: studentPhiPath, fullPage: true });
  console.log(`✓ Screenshot saved: ${studentPhiPath}`);

  // --- MODEL C: Gemma 2 ---
  console.log('\n--- Model C: Google Gemma 2 2B ---');
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Gemma 2')) {
      console.log('Clicking Gemma 2 tab...');
      await btn.click();
      await new Promise((r) => setTimeout(r, 1200));
      break;
    }
  }

  const gemmaDetails = await page.evaluate(() => {
    const body = document.body.innerText;
    const scoreMatch = body.match(/(\d+\.\d+)\s*\/\s*5\.00/);
    const formMatch = body.match(/FORM[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const answerMatch = body.match(/ANSWER[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const ruleMatch = body.match(/RULE[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const appMatch = body.match(/APPLICATION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    const concMatch = body.match(/CONCLUSION[\s\S]*?(\d+\.\d+)\s*\/\s*(\d+\.\d+)/i);
    return {
      score: scoreMatch ? scoreMatch[0] : 'N/A',
      form: formMatch ? `${formMatch[1]}/${formMatch[2]}` : 'N/A',
      answer: answerMatch ? `${answerMatch[1]}/${answerMatch[2]}` : 'N/A',
      rule: ruleMatch ? `${ruleMatch[1]}/${ruleMatch[2]}` : 'N/A',
      app: appMatch ? `${appMatch[1]}/${appMatch[2]}` : 'N/A',
      conc: concMatch ? `${concMatch[1]}/${concMatch[2]}` : 'N/A',
    };
  });
  console.log('Rendered Gemma Details:', gemmaDetails);

  const studentGemmaPath = path.join(SCREENSHOT_DIR, 'student_v3_gemma_q06.png');
  await page.screenshot({ path: studentGemmaPath, fullPage: true });
  console.log(`✓ Screenshot saved: ${studentGemmaPath}`);

  // Mobile Viewport Test
  console.log('\n--- Testing Mobile Viewport (375x812) ---');
  await page.setViewport({ width: 375, height: 812, isMobile: true });
  await new Promise((r) => setTimeout(r, 500));
  const studentMobilePath = path.join(SCREENSHOT_DIR, 'student_v3_mobile_q06.png');
  await page.screenshot({ path: studentMobilePath, fullPage: true });
  console.log(`✓ Mobile screenshot saved: ${studentMobilePath}`);

  // Reset Viewport
  await page.setViewport({ width: 1440, height: 900 });

  // -------------------------------------------------------------
  // PART 2: ADMIN SUBMISSIONS & MULTI-MODEL EXPLORER VERIFICATION
  // -------------------------------------------------------------
  console.log('\n2. Setting up Admin Session for Prof. Carlos Mendoza...');
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ADMIN_TOKEN);

  console.log('Navigating to Admin Submissions: http://localhost:3000/admin/submissions');
  await page.goto('http://localhost:3000/admin/submissions', { waitUntil: 'networkidle2' });
  await page.waitForSelector('table', { timeout: 10000 });

  const adminListPath = path.join(SCREENSHOT_DIR, 'admin_submissions_list_v3.png');
  await page.screenshot({ path: adminListPath, fullPage: false });
  console.log(`✓ Admin Submissions List screenshot saved: ${adminListPath}`);

  // Find Annie Castro row and click "Inspect"
  console.log('Opening Inspect Modal for Annie Castro...');
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Inspect')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1500));
      break;
    }
  }

  const adminInspectPath = path.join(SCREENSHOT_DIR, 'admin_inspect_modal_q06.png');
  await page.screenshot({ path: adminInspectPath, fullPage: true });
  console.log(`✓ Admin Inspect Modal screenshot saved: ${adminInspectPath}`);

  // Navigate to Multi-Model Comparison Explorer
  console.log('Navigating to Multi-Model Explorer: http://localhost:3000/admin/submissions/explorer');
  await page.goto('http://localhost:3000/admin/submissions/explorer', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 2000));

  const multiModelPath = path.join(SCREENSHOT_DIR, 'admin_multi_model_explorer.png');
  await page.screenshot({ path: multiModelPath, fullPage: false });
  console.log(`✓ Admin Multi-Model Explorer screenshot saved: ${multiModelPath}`);

  await browser.close();
  console.log('\n🎉 ALL LIVE UI CHECKS & SCREENSHOTS COMPLETED SUCCESSFULLY!');
}

main().catch((err) => {
  console.error('Puppeteer verification failed:', err);
  process.exit(1);
});
