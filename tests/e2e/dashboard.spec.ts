import { readFileSync } from 'node:fs';
import { type Page, expect, test } from '@playwright/test';

const apiKey = () =>
  (
    JSON.parse(readFileSync(new URL('./.state/demo.json', import.meta.url), 'utf8')) as {
      apiKey: string;
    }
  ).apiKey;

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('API key').fill(apiKey());
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
}

test.describe.configure({ mode: 'serial' });

test('unauthenticated visitors are sent to the login page', async ({ page }) => {
  await page.goto('/deposits');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('API key').fill('not-a-key');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'does not look like a Welyvra API key' }),
  ).toBeVisible();
});

test('overview reflects the ingested testnet deposits', async ({ page }) => {
  await login(page);
  await expect(page.getByText('Recent deposits').locator('..')).toContainText('6');
  await expect(page.getByText('Unattributed', { exact: true }).locator('..')).toContainText('1');
  await expect(page.getByText('in sync')).toBeVisible();
});

test('deposits show exact amounts and routing keys for memo, M and W payments', async ({
  page,
}) => {
  await login(page);
  await page.goto('/deposits');
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(6);
  for (const text of [
    '1.0000001',
    '1.5',
    'id:1001',
    'text:INV-42',
    'id:2002',
    'id:3003',
    'Alice Mora',
    'Dave Solís',
  ]) {
    await expect(page.locator('tbody')).toContainText(text);
  }
});

test('a deposit opens its timeline and evidence, and Escape closes it', async ({ page }) => {
  await login(page);
  await page.goto('/deposits');
  await page.getByRole('link', { name: '1.0000001' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '1.0000001' })).toBeFocused();
  await expect(page.getByText('Attributed to Alice Mora')).toBeVisible();
  await expect(page.getByRole('link', { name: 'View on Stellar Expert' })).toHaveAttribute(
    'href',
    /\/testnet\/tx\/[0-9a-f]{64}$/,
  );
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/deposits$/);
});

test('a reconciliation run shows both sides, differences first', async ({ page }) => {
  await login(page);
  await page.goto('/reconciliation');
  await page.locator('tbody a').first().click();
  const results = page.getByRole('list', { name: 'Results' }).getByRole('listitem');
  await expect(results).toHaveCount(7);
  await expect(results.first()).toContainText('amount mismatch');
  await expect(results.first()).toContainText('1.9');
  await expect(results.last()).toContainText('matched');
});

test('with reduced motion the overview is complete at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page);
  const ends = await page.evaluate(() =>
    document
      .getAnimations()

      .map((a) => Number(a.effect?.getComputedTiming().endTime)),
  );
  expect(ends.length).toBeGreaterThan(6); // guards against checking an empty page
  expect(Math.max(...ends)).toBeLessThan(1);
});

test('an operator resolves the unattributed deposit from its case', async ({ page }) => {
  await login(page);
  await page.goto('/cases?status=open');
  await page.getByRole('link', { name: 'Unattributed deposit' }).click();
  await expect(page.getByRole('heading', { name: 'Attribute to a customer' })).toBeVisible();
  await expect(page.getByText('no routing key')).toBeVisible();

  await page.getByLabel('Customer').selectOption({ label: 'Dave Solís' });
  await page
    .getByLabel('Reason (recorded in the audit log)')
    .fill('customer confirmed the transfer by email');
  await page.getByRole('button', { name: 'Attribute deposit' }).click();
  await expect(page).toHaveURL(/\/cases\/[0-9a-f-]{36}\?updated=attributed$/);
  await expect(page.getByRole('status')).toContainText('Deposit attributed');
  await expect(page.locator('header').getByText('resolved')).toBeVisible();
  await expect(page.getByText('customer confirmed the transfer by email')).toBeVisible();

  await page.goto('/deposits?status=unattributed');
  await expect(page.getByText('No deposits yet')).toBeVisible();
  await page.goto('/audit');
  await expect(page.locator('tbody')).toContainText('deposit.attribute');
});

test('closed cases offer no further transitions', async ({ page }) => {
  await login(page);
  await page.goto('/cases?status=resolved');
  await page.getByRole('link', { name: 'Unattributed deposit' }).click();
  await expect(page.getByText('This case is closed.')).toBeVisible();
});

test('running reconciliation from the dashboard records a new run', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Run reconciliation' }).click();
  await expect(page.getByRole('status')).toHaveText('Reconciliation completed');
  await page.goto('/reconciliation');
  // The runs table, not the chart's table view.
  const runs = page.getByRole('table', { name: 'Reconciliation runs' });
  await expect(runs.locator('tbody tr')).toHaveCount(2);
});

test('an operator creates a customer and issues a W address on the smart account', async ({
  page,
}) => {
  await login(page);
  await page.goto('/customers');
  await page.getByLabel('Your reference').fill('erin');
  await page.getByLabel('Name (optional)').fill('Erin Solano');
  await page.getByRole('button', { name: 'Create customer' }).click();
  await expect(page.getByRole('status')).toHaveText('Customer created');

  await page.goto('/deposit-addresses');
  await page.getByLabel('Customer').selectOption({ label: 'Erin Solano' });
  await page.getByLabel('Receiving account').selectOption({ label: 'Smart account (W address)' });
  await page.getByRole('button', { name: 'Issue address' }).click();
  await expect(page.getByRole('status')).toHaveText('Deposit address ready');
  const row = page.locator('tbody tr', { hasText: 'Erin Solano' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(/W[A-Z2-7]{68}/);
});

test('keyboard users can skip to the main content', async ({ page }) => {
  await login(page);
  await page.goto('/deposits'); // fresh page load: focus starts at the top of the document
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});

test('the header switches the language, keeps the page and remembers the choice', async ({
  page,
}) => {
  await login(page);
  await page.goto('/deposits?status=attributed');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Depósitos' })).toBeVisible();
  await expect(page).toHaveURL(/\/deposits\?status=attributed$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  // Next.js may still hold the previous render in a hidden streaming buffer.
  const rows = page.locator('tbody:visible');
  await expect(rows).toContainText('atribuido');
  await expect(rows).toContainText('1.0000001');

  await page.goto('/');
  await page.getByRole('button', { name: 'Ejecutar conciliación' }).click();
  await expect(page.getByRole('status')).toHaveText('Conciliación completada');

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('the overview charts every deposit, with a table view and a live feed', async ({ page }) => {
  await login(page);
  const insights = page.getByRole('region', { name: 'Insights' });
  await expect(
    insights.locator('figcaption').getByText('Deposits per day, last 14 days'),
  ).toBeVisible();
  await expect(insights.getByText('Deposits with an owner')).toBeVisible();
  // Aggregated over all deposits by the API, not over the page that was loaded.
  await expect(
    insights.getByRole('img', { name: /^attributed \d+, unattributed \d+$/ }),
  ).toBeVisible();
  await insights.getByText('Show as table').click();
  await expect(insights.locator('details tbody tr')).toHaveCount(14);
  await page.getByRole('link', { name: '90 days' }).click();
  await expect(page).toHaveURL(/\/\?days=90$/);
  await expect(
    insights.locator('figcaption').getByText('Deposits per day, last 90 days'),
  ).toBeVisible();
  await expect(insights.getByText('Top customers by volume')).toBeVisible();
  await expect(insights.getByText('Alice Mora')).toBeVisible();

  const live = page.getByRole('region', { name: 'Live deposits' });
  await expect(live.getByText(/Listening · ledger \d+/)).toBeVisible();
  await expect(live.getByRole('listitem')).toHaveCount(6);
  await live.getByRole('button', { name: 'Pause' }).click();
  await expect(live.getByText('Paused')).toBeVisible();
});

test('an operator imports internal records from CSV, idempotently', async ({ page }) => {
  await login(page);
  await page.goto('/reconciliation');
  const file = page.locator('input[type="file"]');
  const csv = (body: string) => ({
    name: 'records.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`external_id,amount,customer\n${body}`),
  });

  await file.setInputFiles(csv('csv-1,1.12345678,alice'));
  // Next.js keeps an empty route announcer with role=alert on every page.
  await expect(page.getByRole('alert').filter({ hasText: 'Line 2' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send records' })).toBeDisabled();

  await file.setInputFiles(csv('csv-1,3.5,alice\ncsv-2,0.25,'));
  await expect(page.getByText('2 records ready to send')).toBeVisible();
  await page.getByRole('button', { name: 'Send records' }).click();
  await expect(page.getByRole('status')).toContainText('2 new, 0 already sent');
  await expect(page.getByRole('status')).toContainText('Reconciliation completed');

  await page.getByRole('button', { name: 'Send records' }).click();
  await expect(page.getByRole('status')).toContainText('0 new, 2 already sent');
  await page.goto('/audit');
  await expect(page.locator('tbody')).toContainText('internal_records.create');
});

test('an operator settles an amount mismatch with an adjustment', async ({ page }) => {
  await login(page);
  await page.goto('/cases?status=open');
  await page.getByRole('link', { name: 'Amount mismatch' }).first().click();
  await expect(page.getByRole('heading', { name: 'Settle with an adjustment' })).toBeVisible();
  // Suggested from the case detail: the chain shows 0.1 more than the internal record.
  await expect(page.getByLabel('Amount')).toHaveValue('0.1');
  await expect(page.getByLabel('Direction')).toHaveValue('debit');
  await page.getByLabel('Reason (recorded in the audit log)').fill('network fee charged to us');
  await page.getByRole('button', { name: 'Record adjustment' }).click();
  await expect(page).toHaveURL(/\/cases\/[0-9a-f-]{36}\?updated=adjusted$/);
  await expect(page.getByRole('status')).toContainText('Adjustment recorded');
  await expect(page.locator('header').getByText('resolved')).toBeVisible();
  await page.goto('/audit');
  await expect(page.locator('tbody')).toContainText('ledger.adjust');
});
