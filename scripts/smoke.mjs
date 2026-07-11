import { chromium } from 'playwright';

const shots = process.env.SHOTS ?? '/tmp/shots';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

// Summary page
await page.goto('http://localhost:5199/#/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.best-pick-card', { timeout: 30000 });
await page.screenshot({ path: `${shots}/summary.png`, fullPage: true });
const picks = await page.$$eval('.best-pick-card .best-pick-name', els => els.map(e => e.textContent.trim()));
console.log('best picks:', picks.join(' | '));

// Open the results table
await page.click('.table-header');
await page.waitForSelector('.results-table tbody tr');
const rowCount = await page.$$eval('.results-table tbody tr', rs => rs.length);
console.log('table rows (pareto only):', rowCount);

// Count xp towards cooking only: add Cooking, then drop the default Smithing
// (at least one skill must stay selected, so add before removing). Scoped to
// .controls so the levels panel's "Cooking gauntlets" toggle doesn't match.
for (const text of ['Cooking', 'Smithing']) {
  await page.click(`.controls label.checkbox-label:has-text("${text}") >> input`, { force: true });
}
await page.waitForTimeout(300);
const picks2 = await page.$$eval('.best-pick-card .best-pick-name', els => els.map(e => e.textContent.trim()));
console.log('cooking-only picks:', picks2.join(' | '));
await page.screenshot({ path: `${shots}/summary-cooking.png`, fullPage: true });

// Item detail page via first best pick link; strategy cards live behind
// expandable table rows now, so open the first row.
await page.click('.best-pick-card .best-pick-name a');
await page.waitForSelector('.results-table tbody tr', { timeout: 15000 });
await page.click('.results-table tbody tr');
await page.waitForSelector('.strategy-card', { timeout: 15000 });
const stratCount = await page.$$eval('.strategy-card', els => els.length);
const heading = await page.$eval('.item-detail-title h2', e => e.textContent);
console.log(`item detail: ${heading}, ${stratCount} strategy cards`);
await page.screenshot({ path: `${shots}/item-detail.png`, fullPage: true });

// Skill page
await page.goto('http://localhost:5199/#/skill/fletching', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.results-table tbody tr', { timeout: 15000 });
const fletchRows = await page.$$eval('.results-table tbody tr', rs => rs.length);
console.log('fletching skill page rows:', fletchRows);
await page.screenshot({ path: `${shots}/skill-fletching.png`, fullPage: true });

console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
