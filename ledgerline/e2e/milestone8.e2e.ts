import { expect, test, type Page } from '@playwright/test';

/** Milestone 8: Portfolios, Securities and Cash. */

const signIn = (page: Page, userId: string) =>
  page.addInitScript(
    (id) =>
      localStorage.setItem(
        'll-session',
        JSON.stringify({
          state: { userId: id, theme: 'light', density: null, railCollapsed: false },
          version: 0,
        }),
      ),
    userId,
  );
const statusBar = (page: Page) => page.locator('[data-slot="status-bar"]');
const panel = (page: Page, label: string) => page.getByRole('complementary', { name: label });
const row = (page: Page, id: string) => page.locator(`.ag-row[row-id="${id}"]`).first();
const chip = (page: Page, name: string) =>
  page.locator('[data-slot="task-chips"]').getByRole('button', { name });

/** Opens a row the keyboard way: focus a cell, then Enter. */
async function openRow(page: Page, id: string, colId: string) {
  await row(page, id).locator(`[col-id="${colId}"]`).click();
  await page.keyboard.press('Enter');
}

interface Grid<Row> {
  rows: Row[];
  totalRows: number;
}
const api = async <T>(page: Page, path: string, userId: string, body: object) =>
  (await (
    await page.request.post(`/api/v1${path}`, { headers: { 'X-LL-User': userId }, data: body })
  ).json()) as T;

test.describe('portfolios', () => {
  test('Ada finds portfolios with open exceptions, opens one and goes to its transactions', async ({
    page,
  }) => {
    await signIn(page, 'u-ada');
    await page.goto('/portfolios');
    await expect(page.getByRole('heading', { name: 'Portfolios', level: 1 })).toBeVisible();
    await expect(statusBar(page)).toContainText('60 rows');

    await chip(page, 'With open exceptions').click();
    await expect(page.locator('[data-slot="filter-tags"]')).toContainText('Open exceptions');
    const withExceptions = await api<Grid<{ id: string }>>(page, '/portfolios/query', 'u-ada', {
      startRow: 0,
      endRow: 100,
      filters: [{ field: 'openExceptions', op: 'gt', value: '0' }],
    });
    await expect(statusBar(page)).toContainText(`${withExceptions.totalRows} rows`);

    const id = (withExceptions.rows[0] as { id: string }).id;
    await openRow(page, id, 'name');
    const detail = panel(page, 'Portfolio detail');
    await expect(detail.getByRole('table', { name: 'Market value by currency' })).toBeVisible();
    await expect(detail).toContainText('Values in different currencies are not added together');
    await expect(detail).toContainText(/\d+ open exceptions?\./);

    await detail.getByRole('tab', { name: /Holdings/ }).click();
    await expect(detail.getByRole('table', { name: 'Holdings' }).getByRole('row').nth(1)).toBeVisible();

    await detail.getByRole('tab', { name: 'Summary' }).click();
    await detail.getByRole('button', { name: 'Show transactions for this portfolio' }).click();
    await expect(page).toHaveURL(/\/transactions/);
    await expect(page.locator('[data-slot="filter-tags"]')).toContainText(id);
  });

  test('a client sees only their own portfolios', async ({ page }) => {
    await signIn(page, 'u-eli');
    await page.goto('/portfolios');
    await expect(statusBar(page)).toContainText('2 rows');
    await expect(row(page, 'P-0007')).toBeVisible();
    await expect(row(page, 'P-0019')).toBeVisible();
  });
});

test.describe('securities', () => {
  test('Ben finds a security by ISIN and sees its latest price and where it is held', async ({ page }) => {
    await signIn(page, 'u-ben');
    const held = await api<Grid<{ id: string; identifiers: { isin: string } }>>(
      page,
      '/securities/query',
      'u-ben',
      { startRow: 0, endRow: 1, filters: [{ field: 'held', op: 'eq', value: true }] },
    );
    const security = held.rows[0] as { id: string; identifiers: { isin: string } };
    await page.goto('/securities');
    await expect(page.locator('[data-slot="filter-tags"]')).toContainText('Held');
    await page.getByRole('searchbox', { name: 'Quick search securities' }).fill(security.identifiers.isin);
    await expect(statusBar(page)).toContainText('1 row');

    await openRow(page, security.id, 'description');
    const detail = panel(page, 'Security detail');
    await expect(detail).toContainText(security.identifiers.isin);
    await expect(detail.getByRole('heading', { name: 'Latest price' })).toBeVisible();
    await expect(detail.getByRole('table', { name: 'Portfolios holding this security' })).toBeVisible();
  });

  test('a word of the description finds securities through the full-text index', async ({ page }) => {
    await signIn(page, 'u-ada');
    await page.goto('/securities');
    await page.getByRole('searchbox', { name: 'Quick search securities' }).fill('treasury');
    await expect(statusBar(page)).toContainText(/\d+ rows?/);
    await expect(page.locator('.ag-row[row-index="0"] [col-id="description"]').first()).toContainText(
      /treasury/i,
    );
  });
});

test.describe('cash', () => {
  test('Rafa goes straight to the outstanding wires', async ({ page }) => {
    await signIn(page, 'u-rafa');
    await page.goto('/cash');
    await expect(page.getByRole('heading', { name: 'Cash', level: 1 })).toBeVisible();
    const wires = await api<Grid<{ id: string }>>(page, '/cash/query', 'u-rafa', {
      startRow: 0,
      endRow: 100,
      filters: [{ field: 'status', op: 'eq', value: 'outstanding' }],
    });
    expect(wires.totalRows).toBeGreaterThan(0);
    await chip(page, 'Outstanding wires').click();
    await expect(statusBar(page)).toContainText(
      `${wires.totalRows} ${wires.totalRows === 1 ? 'row' : 'rows'}`,
    );
    await expect(page.locator('.ag-row[row-index="0"] [col-id="status"]').first()).toContainText(
      'Outstanding',
    );
  });
});

test('every rail domain is built: g p, g s and g c open working screens', async ({ page }) => {
  await signIn(page, 'u-ada');
  await page.goto('/transactions?view=V-transactions-default');
  await expect(page.locator('.ag-row[row-index="0"]').first()).toBeVisible();
  for (const [key, heading] of [
    ['p', 'Portfolios'],
    ['s', 'Securities'],
    ['c', 'Cash'],
  ] as const) {
    await page.locator('body').press('g');
    await page.locator('body').press(key);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await expect(page.locator('.ag-row[row-index="0"]').first()).toBeVisible();
    await expect(page.getByText('Not built yet')).toHaveCount(0);
  }
});
