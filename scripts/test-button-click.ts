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
      await new Promise((r) => setTimeout(r, 800));
      break;
    }
  }

  // Print all buttons on page
  const buttonTexts = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button')).map((b, i) => `${i}: "${b.innerText.replace(/\n/g, ' ')}"`);
  });
  console.log('All buttons on page:', buttonTexts);

  // Click button containing TEST1-Q06
  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const q6 = buttons.find(b => b.innerText.includes('TEST1-Q06') || b.innerText.includes('Q06'));
    if (q6) {
      q6.click();
      return q6.innerText.replace(/\n/g, ' ');
    }
    return null;
  });
  console.log('Clicked in page context:', clicked);

  await new Promise(r => setTimeout(r, 1000));

  const afterClickHeader = await page.evaluate(() => {
    return {
      h2: document.querySelector('h2.text-base')?.textContent,
      score: document.querySelector('.p-3.bg-slate-50.border.border-slate-200.rounded-lg')?.textContent,
    };
  });
  console.log('After clicking Q06:', afterClickHeader);

  await browser.close();
}

main().catch(console.error);
