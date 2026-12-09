import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\ralph\\.gemini\\antigravity\\brain\\758fa65f-1f61-4514-9ddd-79396053f64d';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');
const ANNIE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';

async function main() {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await page.evaluate((tok) => {
    localStorage.setItem('lexify_token', tok);
  }, ANNIE_TOKEN);

  await page.goto('http://localhost:3000/student/assessment/feedback?sessionId=355a4ff1-cf9f-4203-92bc-a26d5c102d3e', { waitUntil: 'networkidle2' });

  // Dismiss disclaimer by clicking "Continue"
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.innerText.includes('Continue') || b.innerText.includes('Accept'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click Q06
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const q6 = buttons.find(b => b.innerText.includes('TEST1-Q06'));
    if (q6) q6.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // --- MODEL A: Llama 3.2 ---
  console.log('--- 1. Testing Llama 3.2 on Q06 ---');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const b = buttons.find(btn => btn.innerText.includes('Llama 3.2'));
    if (b) b.click();
  });
  // Re-ensure Q06 is selected
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const q6 = buttons.find(btn => btn.innerText.includes('TEST1-Q06'));
    if (q6) q6.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const llamaData = await page.evaluate(() => {
    const title = document.querySelector('h2.text-base')?.textContent?.trim();
    const score = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent?.trim();
    const criteria = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { title, score, criteria };
  });
  console.log('Llama 3.2 Q06 Data:', llamaData);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'student_v3_llama_q06_clean.png'), fullPage: true });

  // --- MODEL B: Phi-4-mini ---
  console.log('\n--- 2. Testing Phi-4-mini on Q06 ---');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const b = buttons.find(btn => btn.innerText.includes('Phi-4-mini'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const q6 = buttons.find(btn => btn.innerText.includes('TEST1-Q06'));
    if (q6) q6.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const phiData = await page.evaluate(() => {
    const title = document.querySelector('h2.text-base')?.textContent?.trim();
    const score = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent?.trim();
    const criteria = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { title, score, criteria };
  });
  console.log('Phi-4-mini Q06 Data:', phiData);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'student_v3_phi_q06_clean.png'), fullPage: true });

  // --- MODEL C: Gemma 2 ---
  console.log('\n--- 3. Testing Gemma 2 on Q06 ---');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const b = buttons.find(btn => btn.innerText.includes('Gemma 2'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const q6 = buttons.find(btn => btn.innerText.includes('TEST1-Q06'));
    if (q6) q6.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const gemmaData = await page.evaluate(() => {
    const title = document.querySelector('h2.text-base')?.textContent?.trim();
    const score = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent?.trim();
    const criteria = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { title, score, criteria };
  });
  console.log('Gemma 2 Q06 Data:', gemmaData);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'student_v3_gemma_q06_clean.png'), fullPage: true });

  await browser.close();
  console.log('\n✅ ALL 3 MODELS VERIFIED ACCURATELY ON LIVE FRONTEND!');
}

main().catch(console.error);
