import puppeteer from 'puppeteer';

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

  // Dismiss disclaimer
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Accept')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 500));
      break;
    }
  }

  // Click Q06
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && (text.includes('TEST1-Q06') || text.includes('Q06'))) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 500));
      break;
    }
  }

  // Check what is displayed for Question Header & Selected Question Score
  const questionDetails = await page.evaluate(() => {
    const qHeader = document.querySelector('h2.text-base')?.textContent;
    const qCode = document.querySelector('.font-mono.text-slate-500')?.textContent;
    // Score box inside selected question header
    const scoreBox = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent;
    // Criterion boxes
    const criteriaBoxes = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { qHeader, qCode, scoreBox, criteriaBoxes };
  });

  console.log('Selected Question Details for Q06 on Llama:', questionDetails);

  // Switch to Phi-4-mini
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Phi-4-mini')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }

  const phiDetails = await page.evaluate(() => {
    const qHeader = document.querySelector('h2.text-base')?.textContent;
    const scoreBox = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent;
    const criteriaBoxes = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { qHeader, scoreBox, criteriaBoxes };
  });
  console.log('Selected Question Details for Q06 on Phi:', phiDetails);

  // Switch to Gemma 2
  for (const btn of await page.$$('button')) {
    const text = await (await btn.getProperty('innerText')).jsonValue();
    if (text && text.includes('Gemma 2')) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 1000));
      break;
    }
  }

  const gemmaDetails = await page.evaluate(() => {
    const qHeader = document.querySelector('h2.text-base')?.textContent;
    const scoreBox = document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent;
    const criteriaBoxes = Array.from(document.querySelectorAll('.p-3.bg-slate-50.border.border-slate-200.rounded-md')).map(el => el.textContent?.trim());
    return { qHeader, scoreBox, criteriaBoxes };
  });
  console.log('Selected Question Details for Q06 on Gemma:', gemmaDetails);

  await browser.close();
}

main().catch(console.error);
