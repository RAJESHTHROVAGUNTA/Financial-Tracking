// Drives the production build in a real browser against a temporary database, then saves the
// README screenshots. Run `npm run build` first, then `npm run e2e`.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startTestApp } from '../server/tests/helpers.js';

const { DEMO_USER, seedDemoData } = await import('../server/scripts/demoData.js');

const chromePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));
assert.ok(chromePath, 'Chrome was not found. Set CHROME_PATH to its location.');

const screenshots = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const now = new Date();
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const { app, stop } = await startTestApp();
await seedDemoData(month);
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://localhost:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: chromePath });

const problems = [];
const EXPECTED = /status of 40[01]|TrendChart|ERR_FAILED/;

async function openPage({ width = 1200, height = 860, dark = false } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.setViewport({ width, height });
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
  ]);
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('console', (message) => {
    // Expected: 401 while logged out, 400 from the empty form, and the blocked chart download.
    if (message.type() === 'error' && !EXPECTED.test(message.text())) {
      problems.push(`console: ${message.text()}`);
    }
  });
  return page;
}

const click = (page, text) => page.locator(`::-p-text(${text})`).click();
const button = (page, name) => page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
const field = (page, label) => page.locator(`::-p-aria(${label})`);
const see = (page, text) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), {}, text);
const gone = (page, text) =>
  page.waitForFunction((t) => !document.body.innerText.includes(t), {}, text);

async function logIn(page) {
  await page.goto(`${base}/login`);
  await field(page, 'Email').fill(DEMO_USER.email);
  await field(page, 'Password').fill(DEMO_USER.password);
  await button(page, 'Log in');
  await see(page, 'Left this month');
}

async function checkWorkflow() {
  const page = await openPage();
  await page.goto(base);
  await see(page, 'New to FinTrack?');

  // Register: the server's field errors appear first, then a valid sign-up works.
  await click(page, 'Create an account');
  await button(page, 'Create account');
  await see(page, 'Enter your name');
  await field(page, 'Name').fill('Test Person');
  await field(page, 'Email').fill('person@example.com');
  await field(page, 'Password (at least 8 characters)').fill('password-123');
  await button(page, 'Create account');
  await see(page, 'Nothing recorded this month');

  // Add: validation first, then a real expense.
  await click(page, 'Transactions');
  await see(page, 'No transactions yet');
  await button(page, 'Add transaction');
  await button(page, 'Save');
  await see(page, 'Enter an amount above zero');
  await see(page, 'Please check the highlighted fields');
  await field(page, 'Amount (₹)').fill('1,250.50');
  await page.select('dialog select', 'Groceries');
  await field(page, 'Description (optional)').fill('Test groceries');
  await button(page, 'Save');
  await see(page, '−₹1,250.50');

  // Edit.
  await button(page, 'Edit Test groceries');
  await page.waitForSelector('dialog');
  await field(page, 'Amount (₹)').fill('900');
  await button(page, 'Save');
  await see(page, '−₹900.00');

  // Search waits for typing to pause.
  await field(page, 'Search').fill('nothing like this');
  await see(page, 'No transactions match');
  await button(page, 'Clear filters');
  await see(page, 'Test groceries');

  // A budget below the spending is reported as exceeded.
  await click(page, 'Budgets');
  await see(page, 'No budgets this month');
  await page.select('.budget-form select', 'Groceries');
  await field(page, 'Monthly limit (₹)').fill('500');
  await button(page, 'Save budget');
  await see(page, 'Over budget');
  await see(page, '₹400.00 over');

  // The session survives a reload, and the dashboard uses the same numbers.
  await click(page, 'Dashboard');
  await page.reload();
  await see(page, '-₹900.00');

  // Escape cancels a delete. Confirming performs it.
  await click(page, 'Transactions');
  await button(page, 'Delete Test groceries');
  await see(page, 'Delete transaction?');
  await page.keyboard.press('Escape');
  await gone(page, 'Delete transaction?');
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute('aria-label')),
    'Delete Test groceries',
    'Focus returns to the button that opened the dialog',
  );
  await see(page, 'Test groceries');
  await button(page, 'Delete Test groceries');
  await see(page, 'Delete transaction?');
  await page.locator('dialog .button.danger').click();
  await see(page, 'No transactions yet');

  await button(page, 'Log out');
  await see(page, 'New to FinTrack?');
}

// A save in progress cannot be dismissed, and a failed chart download does not blank the app.
async function checkFailures() {
  const page = await openPage();
  await page.setRequestInterception(true);
  let releaseSave;
  page.on('request', (request) => {
    if (request.url().includes('TrendChart')) request.abort();
    else if (request.method() === 'POST' && request.url().endsWith('/transactions')) {
      releaseSave = () => request.continue();
    } else request.continue();
  });
  await page.goto(`${base}/register`);
  await field(page, 'Name').fill('Slow Network');
  await field(page, 'Email').fill('slow@example.com');
  await field(page, 'Password (at least 8 characters)').fill('password-123');
  await button(page, 'Create account');
  await see(page, 'This page could not be displayed');

  await click(page, 'Transactions');
  await button(page, 'Add transaction');
  await field(page, 'Amount (₹)').fill('10');
  await page.select('dialog select', 'Dining');
  await button(page, 'Save');
  await see(page, 'Saving…');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  assert.ok(await page.$('dialog[open]'), 'The dialog stays open while saving');
  releaseSave();
  await see(page, '−₹10.00');
}

async function capture(options, shots) {
  const page = await openPage(options);
  await logIn(page);
  for (const [path, text, name] of shots) {
    await page.goto(base + path);
    await see(page, text);
    if (path === '/') await page.waitForSelector('.recharts-bar-rectangle');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    assert.equal(overflow, 0, `${name} scrolls sideways by ${overflow}px`);
    await page.screenshot({ path: `${screenshots}${name}.png`, fullPage: true });
  }
}

let exitCode = 0;
try {
  await Promise.all([
    checkWorkflow(),
    checkFailures(),
    capture({}, [
      ['/', 'Latest transactions', 'dashboard'],
      ['/transactions', 'Page 1 of', 'transactions'],
      ['/budgets', 'Near limit', 'budgets'],
    ]),
    capture({ dark: true }, [['/', 'Latest transactions', 'dashboard-dark']]),
    capture({ width: 390, height: 844 }, [
      ['/', 'Latest transactions', 'dashboard-mobile'],
      ['/transactions', 'Page 1 of', 'transactions-mobile'],
    ]),
  ]);
  assert.deepEqual(problems, [], 'The browser reported errors');
  console.log('Browser workflow passed and screenshots were saved to docs/screenshots');
} catch (error) {
  console.error(error, problems);
  exitCode = 1;
} finally {
  await browser.close();
  server.close();
  await stop();
}
process.exit(exitCode);
