import type {
  CashRow,
  GridResponse,
  PortfolioDetail,
  PortfolioRow,
  SecurityDetail,
  SecurityRow,
} from '@ledgerline/contracts';
import { Decimal } from 'decimal.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { migrateDb, openDb, type Db } from '../db/client';
import { seed } from '../db/seed';

let db: Db;
let app: ReturnType<typeof buildApp>;
beforeAll(() => {
  db = openDb(':memory:');
  migrateDb(db);
  seed(db, 'small');
  app = buildApp(db, { today: '2026-11-14', now: () => '2026-11-14T16:30:00.000Z' });
});
afterAll(() => app.close());

const call = (method: 'GET' | 'POST', url: string, payload?: unknown, userId = 'u-ada') =>
  app.inject({
    method,
    url: `/api/v1${url}`,
    headers: { 'x-ll-user': userId },
    ...(payload === undefined ? {} : { payload: payload as object }),
  });
const query = (path: string, body: object = {}, userId = 'u-ada') =>
  call('POST', path, { startRow: 0, endRow: 100, ...body }, userId);
const rows = async <Row>(path: string, body: object = {}, userId = 'u-ada') =>
  (await query(path, body, userId)).json<GridResponse<Row>>();
const one = <T>(sql: string, ...params: unknown[]) => db.$client.prepare(sql).get(...params) as T;

describe('portfolios', () => {
  it('lists every portfolio with holdings, open exceptions and the current period', async () => {
    const res = await rows<PortfolioRow>('/portfolios/query');
    expect(res.totalRows).toBe(60);
    const first = res.rows[0] as PortfolioRow;
    const expected = one<{ n: number }>(
      'SELECT count(*) AS n FROM positions WHERE portfolio_id = ?',
      first.id,
    );
    expect(first.holdings).toBe(expected.n);
    expect(first.currentPeriod?.state).toMatch(/open|reopened|closing/);
    expect(first.controller).not.toMatch(/^team-|^u-/);
  });

  it('sorts by a computed column and searches by name', async () => {
    const sorted = await rows<PortfolioRow>('/portfolios/query', {
      sort: [{ field: 'holdings', dir: 'desc' }],
    });
    const counts = sorted.rows.map((r) => r.holdings);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    const name = (sorted.rows[0] as PortfolioRow).name;
    const found = await rows<PortfolioRow>('/portfolios/query', { quickSearch: name });
    expect(found.rows.map((r) => r.name)).toContain(name);
  });

  it('gives a client only their portfolios, and refuses others with the reason', async () => {
    const res = await rows<PortfolioRow>('/portfolios/query', {}, 'u-eli');
    expect(res.rows.map((r) => r.id).sort()).toEqual(['P-0007', 'P-0019']);
    const refused = await query(
      '/portfolios/query',
      { filters: [{ field: 'portfolioId', op: 'eq', value: 'P-0001' }] },
      'u-eli',
    );
    expect(refused.statusCode).toBe(403);
    expect(refused.json<{ messages: { code: string; text: string }[] }>().messages[0]?.text).toMatch(
      /outside your account scope/,
    );
    expect((await call('GET', '/portfolios/P-0001', undefined, 'u-eli')).statusCode).toBe(403);
  });

  it('totals market value per currency in decimals, never across currencies', async () => {
    const detail = (await call('GET', '/portfolios/P-0007')).json<PortfolioDetail>();
    const currencies = detail.marketValueByCurrency.map((t) => t.currency);
    expect(new Set(currencies).size).toBe(currencies.length);
    expect(currencies[0]).toBe(detail.baseCurrency);
    for (const total of detail.marketValueByCurrency) {
      const stored = db.$client
        .prepare('SELECT market_value AS v FROM positions WHERE portfolio_id = ? AND currency = ?')
        .all('P-0007', total.currency) as { v: string | null }[];
      if (stored.some((s) => s.v === null)) expect(total.marketValue.value).toBeNull();
      else
        expect(total.marketValue.value).toBe(
          stored.reduce((sum, s) => sum.plus(s.v as string), new Decimal(0)).toFixed(2),
        );
      expect(total.positions).toBe(stored.length);
    }
  });

  it('answers an unknown portfolio with a 404 that names it', async () => {
    const res = await call('GET', '/portfolios/P-9999');
    expect(res.statusCode).toBe(404);
    expect(res.body).toContain('P-9999');
  });
});

describe('securities', () => {
  const sample = () =>
    one<{ id: string; isin: string; cusip: string | null; ticker: string | null; description: string }>(
      'SELECT * FROM securities WHERE cusip IS NOT NULL AND ticker IS NOT NULL AND held = 1 ORDER BY id LIMIT 1',
    );

  it('finds a security by every identifier and by a word of its description', async () => {
    const s = sample();
    const word = s.description.split(/\s+/).find((w) => /^[A-Za-z]{4,}$/.test(w)) as string;
    for (const term of [s.id, s.isin, s.cusip as string, s.ticker as string, word.toLowerCase()]) {
      const res = await rows<SecurityRow>('/securities/query', { quickSearch: term });
      expect(
        res.rows.map((r) => r.id),
        term,
      ).toContain(s.id);
    }
  });

  it('quick search uses the full-text index, not a scan of descriptions', () => {
    const plan = db.$client
      .prepare(
        'EXPLAIN QUERY PLAN SELECT x.* FROM securities x WHERE x.rowid IN (SELECT rowid FROM securities_fts WHERE securities_fts MATCH ?)',
      )
      .all('"bond"*') as { detail: string }[];
    expect(plan.map((p) => p.detail).join(' ')).toMatch(/VIRTUAL TABLE INDEX/);
  });

  it('filters held securities with a boolean', async () => {
    const held = await rows<SecurityRow>('/securities/query', {
      filters: [{ field: 'held', op: 'eq', value: true }],
    });
    expect(held.totalRows).toBe(one<{ n: number }>('SELECT count(*) AS n FROM securities WHERE held = 1').n);
    expect(held.rows.every((r) => r.held)).toBe(true);
  });

  it('shows the latest price and where a security is held', async () => {
    const s = sample();
    const detail = (await call('GET', `/securities/${s.id}`)).json<SecurityDetail>();
    const latest = one<{ d: string }>('SELECT max(price_date) AS d FROM prices WHERE security_id = ?', s.id);
    expect(detail.latestPrice?.priceDate.value).toBe(latest.d);
    expect(detail.holdings.length).toBe(
      one<{ n: number }>('SELECT count(*) AS n FROM positions WHERE security_id = ?', s.id).n,
    );
  });

  it('gives a client only securities their portfolios hold', async () => {
    const res = await rows<SecurityRow>('/securities/query', { endRow: 1000 }, 'u-eli');
    const inScope = one<{ n: number }>(
      "SELECT count(DISTINCT security_id) AS n FROM positions WHERE portfolio_id IN ('P-0007', 'P-0019')",
    ).n;
    expect(res.totalRows).toBe(inScope);
    const notHeld = one<{ id: string }>(
      "SELECT id FROM securities WHERE id NOT IN (SELECT security_id FROM positions WHERE portfolio_id IN ('P-0007', 'P-0019')) LIMIT 1",
    );
    expect((await call('GET', `/securities/${notHeld.id}`, undefined, 'u-eli')).statusCode).toBe(403);
  });
});

describe('cash', () => {
  it('lists cash newest first, with amounts as currency amounts', async () => {
    const res = await rows<CashRow>('/cash/query');
    expect(res.totalRows).toBe(one<{ n: number }>('SELECT count(*) AS n FROM cash_activity').n);
    const dates = res.rows.map((r) => r.valueDate.value as string);
    expect(dates).toEqual([...dates].sort().reverse());
    const first = res.rows[0] as CashRow;
    expect(first.amount).toMatchObject({ kind: 'currencyAmount', precision: 2 });
    expect(typeof first.amount.value).toBe('string');
  });

  it('filters to cash that needs someone', async () => {
    const res = await rows<CashRow>('/cash/query', {
      filters: [{ field: 'status', op: 'in', value: ['unapplied', 'outstanding'] }],
    });
    expect(res.totalRows).toBe(
      one<{ n: number }>(
        "SELECT count(*) AS n FROM cash_activity WHERE status IN ('unapplied', 'outstanding')",
      ).n,
    );
  });

  it('only receipts go unapplied and only wires stay outstanding', () => {
    const byStatus = (status: string) =>
      (
        db.$client
          .prepare('SELECT DISTINCT type FROM cash_activity WHERE status = ? ORDER BY type')
          .all(status) as { type: string }[]
      ).map((r) => r.type);
    expect(byStatus('unapplied')).toEqual(['receipt']);
    expect(byStatus('outstanding')).toEqual(['wire']);
  });

  it('groups by bank account on the server', async () => {
    const res = await rows<CashRow>('/cash/query', { groupBy: ['bankAccount'] });
    expect(res.groups?.length).toBeGreaterThan(1);
    expect(res.groups?.reduce((sum, g) => sum + g.count, 0)).toBe(
      one<{ n: number }>('SELECT count(*) AS n FROM cash_activity').n,
    );
  });

  it('keeps a client to their own portfolios', async () => {
    const res = await rows<CashRow>('/cash/query', { endRow: 1000 }, 'u-eli');
    expect(new Set(res.rows.map((r) => r.portfolio.id))).toEqual(new Set(['P-0007', 'P-0019']));
    const refused = await query(
      '/cash/query',
      { filters: [{ field: 'portfolioId', op: 'in', value: ['P-0007', 'P-0002'] }] },
      'u-eli',
    );
    expect(refused.statusCode).toBe(403);
  });
});
