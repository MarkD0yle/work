/**
 * Portfolios, the security master and cash activity (Milestone 8): grid queries and detail for the three
 * rail domains. Everything is read under `transaction.view` and limited to the blotter scope. A record
 * outside the scope is refused with the reason, never answered with an empty list (business rule 4).
 */
import type {
  CashRow,
  CurrencyTotal,
  FinancialValue,
  GridResponse,
  PeriodState,
  PortfolioDetail,
  PortfolioRow,
  PortfolioType,
  SecurityDetail,
  SecurityRow,
  User,
} from '@ledgerline/contracts';
import { Decimal } from 'decimal.js';
import type { FastifyInstance } from 'fastify';
import type { Clock } from '../app';
import type { Db } from '../db/client';
import { buildGridQuery, runGridQuery, type FieldSpec } from '../lib/grid-query';
import { HttpError, problem, requirePermission } from '../lib/http';
import * as schemas from '../schemas/index';
import { ftsQuery } from './entities';

/** Exceptions that still need someone. */
const OPEN_EXCEPTION = "status IN ('new', 'inProgress', 'waitingOnOthers')";

const like = (term: string) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;
const placeholders = (values: readonly unknown[]) => values.map(() => '?').join(', ') || 'NULL';

const outside = (what: string) =>
  new HttpError(403, [
    problem(
      'LL-SCOPE-0001',
      `${what} is outside your account scope.`,
      'You can see only the portfolios on your account. Ask your administrator if one is missing.',
    ),
  ]);

const notFound = (code: string, what: string, id: string) =>
  new HttpError(404, [problem(code, `${what} ${id} was not found.`, 'Check the id and try again.', id)]);

/** A filter that names one portfolio outside the scope is refused, not answered with nothing. */
function refuseOutOfScope(user: User, filters: readonly { field: string; op: string; value?: unknown }[]) {
  if (!user.blotterScope) return;
  for (const f of filters) {
    if (f.field !== 'portfolioId') continue;
    const asked = f.op === 'eq' ? [f.value] : f.op === 'in' && Array.isArray(f.value) ? f.value : [];
    const missing = asked.find((id) => !user.blotterScope?.includes(String(id)));
    if (missing !== undefined) throw outside(`Portfolio ${String(missing)}`);
  }
}

function scopeOn(user: User, column: string) {
  return user.blotterScope
    ? { sql: `${column} IN (${placeholders(user.blotterScope)})`, params: [...user.blotterScope] }
    : undefined;
}

// ─── Portfolios ──────────────────────────────────────────────

const HOLDINGS = '(SELECT count(*) FROM positions h WHERE h.portfolio_id = x.id)';
const OPEN_EXCEPTIONS = `(SELECT count(*) FROM exceptions e WHERE e.portfolio_id = x.id AND e.${OPEN_EXCEPTION})`;
const CURRENT = (column: string) =>
  `(SELECT pe.${column} FROM periods pe WHERE pe.portfolio_id = x.id AND pe.state <> 'closed' ORDER BY pe.period_end DESC LIMIT 1)`;
/** Sort a user id and a team id by what people read. */
const CONTROLLER_LABEL = `coalesce((SELECT u.name FROM users u WHERE u.id = x.controller_id), x.controller_id)`;

const PORTFOLIO_FIELDS: Record<string, FieldSpec> = {
  id: { sql: 'x.id', type: 'text' },
  portfolioId: { sql: 'x.id', type: 'text' },
  name: { sql: 'x.name', type: 'text' },
  type: { sql: 'x.type', type: 'text' },
  baseCurrency: { sql: 'x.base_currency', type: 'text' },
  manager: { sql: 'x.manager', type: 'text' },
  controller: { sql: CONTROLLER_LABEL, type: 'text' },
  status: { sql: 'x.status', type: 'text' },
  holdings: { sql: HOLDINGS, type: 'decimal' },
  openExceptions: { sql: OPEN_EXCEPTIONS, type: 'decimal' },
  currentPeriod: { sql: CURRENT('period_end'), type: 'date' },
  currentPeriodState: { sql: CURRENT('state'), type: 'text' },
};

interface PortfolioRaw {
  id: string;
  name: string;
  type: PortfolioType;
  base_currency: string;
  calendar: string;
  manager: string;
  controller: string;
  status: 'active' | 'inactive';
  holdings: number;
  open_exceptions: number;
  period_end: string | null;
  period_state: PeriodState | null;
}

const PORTFOLIO_SELECT = `SELECT x.*, ${CONTROLLER_LABEL} AS controller, ${HOLDINGS} AS holdings,
  ${OPEN_EXCEPTIONS} AS open_exceptions, ${CURRENT('period_end')} AS period_end, ${CURRENT('state')} AS period_state`;

/** Team ids read as their name: `team-investment-accounting` → Investment Accounting. */
const readable = (controller: string) =>
  controller.startsWith('team-')
    ? controller
        .slice(5)
        .split('-')
        .map((w) => w[0]?.toUpperCase() + w.slice(1))
        .join(' ')
    : controller;

const toPortfolio = (raw: PortfolioRaw): PortfolioRow => ({
  id: raw.id,
  name: raw.name,
  type: raw.type,
  baseCurrency: raw.base_currency,
  manager: raw.manager,
  controller: readable(raw.controller),
  status: raw.status,
  holdings: raw.holdings,
  openExceptions: raw.open_exceptions,
  currentPeriod:
    raw.period_end && raw.period_state ? { periodEnd: raw.period_end, state: raw.period_state } : null,
});

// ─── Securities ──────────────────────────────────────────────

const SECURITY_FIELDS: Record<string, FieldSpec> = {
  id: { sql: 'x.id', type: 'text' },
  description: { sql: 'x.description', type: 'text' },
  isin: { sql: 'x.isin', type: 'text' },
  cusip: { sql: 'x.cusip', type: 'text' },
  sedol: { sql: 'x.sedol', type: 'text' },
  ticker: { sql: 'x.ticker', type: 'text' },
  assetClass: { sql: 'x.asset_class', type: 'text' },
  currency: { sql: 'x.currency', type: 'text' },
  issuer: { sql: 'x.issuer', type: 'text' },
  market: { sql: 'x.market', type: 'text' },
  status: { sql: 'x.status', type: 'text' },
  // Stored as 0/1. A decimal field binds its value with Number(), so true and false filter as 1 and 0.
  held: { sql: 'x.held', type: 'decimal' },
};

interface SecurityRaw {
  id: string;
  isin: string;
  cusip: string | null;
  sedol: string | null;
  ticker: string | null;
  description: string;
  asset_class: string;
  currency: string;
  issuer: string;
  market: string;
  status: 'active' | 'inactive';
  held: number;
}

const toSecurity = (raw: SecurityRaw): SecurityRow => ({
  id: raw.id,
  description: raw.description,
  identifiers: {
    isin: raw.isin,
    ...(raw.cusip ? { cusip: raw.cusip } : {}),
    ...(raw.sedol ? { sedol: raw.sedol } : {}),
    ...(raw.ticker ? { ticker: raw.ticker } : {}),
  },
  assetClass: raw.asset_class,
  currency: raw.currency,
  issuer: raw.issuer,
  market: raw.market,
  status: raw.status,
  held: Boolean(raw.held),
});

// ─── Cash ────────────────────────────────────────────────────

const CASH_FIELDS: Record<string, FieldSpec> = {
  id: { sql: 'x.id', type: 'text' },
  portfolioId: { sql: 'x.portfolio_id', type: 'text' },
  portfolio: { sql: 'p.name', type: 'text' },
  bankAccount: { sql: 'x.bank_account', type: 'text' },
  type: { sql: 'x.type', type: 'text' },
  amount: { sql: 'x.amount', type: 'decimal' },
  currency: { sql: 'x.currency', type: 'text' },
  valueDate: { sql: 'x.value_date', type: 'date' },
  status: { sql: 'x.status', type: 'text' },
  reference: { sql: 'x.reference', type: 'text' },
};

interface CashRaw {
  id: string;
  portfolio_id: string;
  portfolio_name: string;
  bank_account: string;
  type: CashRow['type'];
  amount: string;
  currency: string;
  value_date: string;
  status: CashRow['status'];
  reference: string;
}

const toCash = (raw: CashRaw): CashRow => ({
  id: raw.id,
  portfolio: { kind: 'portfolio', id: raw.portfolio_id, label: raw.portfolio_name },
  bankAccount: raw.bank_account,
  type: raw.type,
  amount: {
    kind: 'currencyAmount',
    value: raw.amount,
    currency: raw.currency,
    precision: 2,
    signConvention: 'natural',
    provenance: { origin: 'imported', source: `Custodian, ${raw.bank_account}` },
  },
  valueDate: { value: raw.value_date, basis: 'settle' },
  status: raw.status,
  reference: raw.reference,
});

const marketValue = (value: string | null, currency: string, asOf: string): FinancialValue => ({
  kind: 'marketValue',
  value,
  currency,
  precision: 2,
  signConvention: 'natural',
  provenance: { origin: 'calculated', source: 'Positions', asOf: `${asOf}T22:00:00Z` },
  ...(value === null ? { nullReason: 'unavailable' as const } : {}),
});

export function registerBookRoutes(app: FastifyInstance, db: Db, base: string, clock: Clock): void {
  const sqlite = db.$client;

  // ─── Portfolios ───
  app.post(`${base}/portfolios/query`, async (request): Promise<GridResponse<PortfolioRow>> => {
    requirePermission(db, request.user, 'transaction.view');
    const query = schemas.gridQuery.parse(request.body);
    refuseOutOfScope(request.user, query.filters ?? []);
    const scope = scopeOn(request.user, 'x.id');
    const built = buildGridQuery(query, {
      fields: PORTFOLIO_FIELDS,
      defaultSort: { sql: 'x.id', dir: 'ASC' },
      tieBreak: 'x.id',
      today: clock.today,
      ...(scope ? { scope } : {}),
      quickSearch: (term, params) => {
        params.push(like(term), like(term), like(term));
        return "x.id LIKE ? ESCAPE '\\' OR x.name LIKE ? ESCAPE '\\' OR x.manager LIKE ? ESCAPE '\\'";
      },
    });
    return runGridQuery<PortfolioRaw, PortfolioRow>(sqlite, {
      select: PORTFOLIO_SELECT,
      from: 'FROM portfolios x',
      built,
      asOf: clock.now(),
      map: toPortfolio,
    });
  });

  app.get<{ Params: { id: string } }>(`${base}/portfolios/:id`, async (request): Promise<PortfolioDetail> => {
    requirePermission(db, request.user, 'transaction.view');
    const { id } = request.params;
    const raw = sqlite.prepare(`${PORTFOLIO_SELECT} FROM portfolios x WHERE x.id = ?`).get(id) as
      PortfolioRaw | undefined;
    if (!raw) throw notFound('LL-PRT-0404', 'Portfolio', id);
    if (request.user.blotterScope && !request.user.blotterScope.includes(id))
      throw outside(`Portfolio ${id}`);
    const positions = sqlite
      .prepare('SELECT market_value, currency, as_of FROM positions WHERE portfolio_id = ?')
      .all(id) as { market_value: string | null; currency: string; as_of: string }[];
    // One total per currency, in decimals. A missing market value makes that currency's total unavailable.
    const byCurrency = new Map<string, { sum: Decimal | null; count: number; asOf: string }>();
    for (const p of positions) {
      const entry = byCurrency.get(p.currency) ?? { sum: new Decimal(0), count: 0, asOf: p.as_of };
      entry.count += 1;
      entry.sum = entry.sum && p.market_value !== null ? entry.sum.plus(p.market_value) : null;
      if (p.as_of > entry.asOf) entry.asOf = p.as_of;
      byCurrency.set(p.currency, entry);
    }
    const marketValueByCurrency: CurrencyTotal[] = [...byCurrency.entries()]
      .sort(([a], [b]) => (a === raw.base_currency ? -1 : b === raw.base_currency ? 1 : a.localeCompare(b)))
      .map(([currency, t]) => ({
        currency,
        positions: t.count,
        marketValue: marketValue(t.sum?.toFixed(2) ?? null, currency, t.asOf),
      }));
    const cash = sqlite
      .prepare(
        "SELECT count(*) AS n FROM cash_activity WHERE portfolio_id = ? AND status IN ('unapplied', 'outstanding')",
      )
      .get(id) as { n: number };
    return { ...toPortfolio(raw), calendar: raw.calendar, marketValueByCurrency, cashToResolve: cash.n };
  });

  // ─── Securities ───
  // A client sees only the securities their portfolios hold.
  const heldInScope = (user: User) =>
    user.blotterScope
      ? {
          sql: `x.id IN (SELECT security_id FROM positions WHERE portfolio_id IN (${placeholders(user.blotterScope)}))`,
          params: [...user.blotterScope],
        }
      : undefined;

  app.post(`${base}/securities/query`, async (request): Promise<GridResponse<SecurityRow>> => {
    requirePermission(db, request.user, 'transaction.view');
    const query = schemas.gridQuery.parse(request.body);
    const scope = heldInScope(request.user);
    const built = buildGridQuery(query, {
      fields: SECURITY_FIELDS,
      defaultSort: { sql: 'x.id', dir: 'ASC' },
      tieBreak: 'x.id',
      today: clock.today,
      ...(scope ? { scope } : {}),
      // Exact identifiers first, then words of the description or issuer through the full-text index, so it
      // stays fast over 1,000,000 securities. No LIKE scan.
      quickSearch: (term, params) => {
        const upper = term.toUpperCase();
        params.push(upper, upper, upper, upper, upper);
        const exact = 'x.id = ? OR x.isin = ? OR x.cusip = ? OR x.sedol = ? OR x.ticker = ?';
        const match = ftsQuery(term);
        if (!match) return exact;
        params.push(match);
        return `${exact} OR x.rowid IN (SELECT rowid FROM securities_fts WHERE securities_fts MATCH ?)`;
      },
    });
    return runGridQuery<SecurityRaw, SecurityRow>(sqlite, {
      select: 'SELECT x.*',
      from: 'FROM securities x',
      built,
      asOf: clock.now(),
      map: toSecurity,
    });
  });

  app.get<{ Params: { id: string } }>(`${base}/securities/:id`, async (request): Promise<SecurityDetail> => {
    requirePermission(db, request.user, 'transaction.view');
    const { id } = request.params;
    const scope = heldInScope(request.user);
    const raw = sqlite
      .prepare(`SELECT x.* FROM securities x WHERE x.id = ? ${scope ? `AND ${scope.sql}` : ''}`)
      .get(id, ...(scope?.params ?? [])) as SecurityRaw | undefined;
    if (!raw) {
      const exists = sqlite.prepare('SELECT 1 FROM securities WHERE id = ?').get(id);
      if (exists) throw outside(`Security ${id}`);
      throw notFound('LL-SEC-0404', 'Security', id);
    }
    const price = sqlite
      .prepare(
        'SELECT price, price_date, source, currency FROM prices WHERE security_id = ? ORDER BY price_date DESC LIMIT 1',
      )
      .get(id) as { price: string | null; price_date: string; source: string; currency: string } | undefined;
    const holdingScope = scopeOn(request.user, 'x.portfolio_id');
    const holdings = sqlite
      .prepare(
        `SELECT x.portfolio_id, p.name, x.quantity, x.market_value, x.currency, x.as_of
           FROM positions x JOIN portfolios p ON p.id = x.portfolio_id
           WHERE x.security_id = ? ${holdingScope ? `AND ${holdingScope.sql}` : ''}
           ORDER BY x.portfolio_id`,
      )
      .all(id, ...(holdingScope?.params ?? [])) as {
      portfolio_id: string;
      name: string;
      quantity: string;
      market_value: string | null;
      currency: string;
      as_of: string;
    }[];
    return {
      ...toSecurity(raw),
      latestPrice: price
        ? {
            price: {
              kind: 'price',
              value: price.price,
              currency: price.currency,
              precision: 6,
              signConvention: 'natural',
              provenance: { origin: 'vendor', source: price.source },
              ...(price.price === null ? { nullReason: 'unavailable' as const } : {}),
            },
            priceDate: { value: price.price_date, basis: 'valuation' },
            source: price.source,
          }
        : null,
      holdings: holdings.map((h) => ({
        portfolio: { kind: 'portfolio', id: h.portfolio_id, label: h.name },
        quantity: {
          kind: 'quantity',
          value: h.quantity,
          precision: 4,
          signConvention: 'natural',
          provenance: { origin: 'calculated', source: 'Positions', asOf: `${h.as_of}T22:00:00Z` },
        },
        marketValue: marketValue(h.market_value, h.currency, h.as_of),
        asOf: { value: h.as_of, basis: 'valuation' },
      })),
    };
  });

  // ─── Cash ───
  app.post(`${base}/cash/query`, async (request): Promise<GridResponse<CashRow>> => {
    requirePermission(db, request.user, 'transaction.view');
    const query = schemas.gridQuery.parse(request.body);
    refuseOutOfScope(request.user, query.filters ?? []);
    const scope = scopeOn(request.user, 'x.portfolio_id');
    const built = buildGridQuery(query, {
      fields: CASH_FIELDS,
      defaultSort: { sql: 'x.value_date', dir: 'DESC' },
      tieBreak: 'x.id',
      today: clock.today,
      ...(scope ? { scope } : {}),
      quickSearch: (term, params) => {
        params.push(like(term), like(term), like(term), like(term));
        return "x.id LIKE ? ESCAPE '\\' OR x.reference LIKE ? ESCAPE '\\' OR p.name LIKE ? ESCAPE '\\' OR x.bank_account LIKE ? ESCAPE '\\'";
      },
    });
    return runGridQuery<CashRaw, CashRow>(sqlite, {
      select: 'SELECT x.*, p.name AS portfolio_name',
      from: 'FROM cash_activity x JOIN portfolios p ON p.id = x.portfolio_id',
      built,
      asOf: clock.now(),
      map: toCash,
    });
  });
}
