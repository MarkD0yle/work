import type {
  EntityRef,
  FilterCondition,
  GridResponse,
  PortfolioRow,
  PositionRow,
} from '@ledgerline/contracts';
import {
  Badge,
  Button,
  FinancialCell,
  formatPeriod,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TaskChips,
  type TaskChip,
} from '@ledgerline/ui';
import { gridFeatures, LLGrid, type LLColumnDef, type LLDataSource } from '@ledgerline/ui/grid';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { SidePanel } from '../common/SidePanel';
import { fetchPortfolio, problemOf, queryPortfolios, queryPositions, type Me } from '../services';
import { ErrorPanel, LoadingPanel } from '../state-panels';
import { assetClass, PERIOD_STATE, PORTFOLIO_TYPE, RECORD_STATUS } from './labels';

const NOUN = { one: 'portfolio', many: 'portfolios' };

const columns: LLColumnDef<PortfolioRow>[] = [
  {
    field: 'id',
    header: 'Portfolio',
    type: 'text',
    width: 110,
    pinned: 'left',
    mono: true,
    value: (p) => p.id,
  },
  { field: 'name', header: 'Name', type: 'text', width: 300, value: (p) => p.name },
  {
    field: 'type',
    header: 'Type',
    type: 'text',
    width: 150,
    groupable: true,
    value: (p) => PORTFOLIO_TYPE[p.type],
    groupLabel: (key) => PORTFOLIO_TYPE[key as PortfolioRow['type']] ?? key,
  },
  {
    field: 'baseCurrency',
    header: 'Base currency',
    type: 'text',
    width: 120,
    groupable: true,
    value: (p) => p.baseCurrency,
  },
  { field: 'manager', header: 'Manager', type: 'text', width: 260, groupable: true, value: (p) => p.manager },
  {
    field: 'controller',
    header: 'Controller',
    type: 'text',
    width: 200,
    groupable: true,
    value: (p) => p.controller,
  },
  { field: 'holdings', header: 'Holdings', type: 'text', width: 110, value: (p) => String(p.holdings) },
  {
    field: 'openExceptions',
    header: 'Open exceptions',
    type: 'text',
    width: 140,
    value: (p) => String(p.openExceptions),
  },
  {
    field: 'currentPeriod',
    header: 'Current period',
    type: 'text',
    width: 140,
    value: (p) => (p.currentPeriod ? formatPeriod(p.currentPeriod.periodEnd) : 'All closed'),
  },
  {
    field: 'currentPeriodState',
    header: 'Period state',
    type: 'status',
    width: 130,
    groupable: true,
    value: (p) => p.currentPeriod?.state ?? 'closed',
    statuses: PERIOD_STATE,
    groupLabel: (key) => PERIOD_STATE[key as keyof typeof PERIOD_STATE]?.label ?? key,
  },
  {
    field: 'status',
    header: 'Status',
    type: 'status',
    width: 110,
    groupable: true,
    value: (p) => p.status,
    statuses: RECORD_STATUS,
    hiddenByDefault: true,
  },
];

export interface PortfolioListProps {
  me: Me;
  /** Opens Transactions filtered to a portfolio. The app owns navigation. */
  onShowTransactions?: (portfolio: EntityRef) => void;
}

/**
 * Portfolios (Milestone 8): every portfolio in scope with its holdings count, open exceptions and current period.
 * Opening one shows its details, market value per currency and holdings beside the grid.
 */
export function PortfolioList({ me, onShowTransactions }: PortfolioListProps) {
  const [filters, setFilters] = useState<FilterCondition[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const dataSource = useMemo<LLDataSource<PortfolioRow>>(
    () => ({ kind: 'server', query: queryPortfolios }),
    [],
  );
  const features = useMemo(() => ({ ...gridFeatures(me.user.segment), selection: false }), [me.user.segment]);
  const chips = useMemo<TaskChip[]>(
    () => [
      {
        id: 'exceptions',
        label: 'With open exceptions',
        filter: { field: 'openExceptions', op: 'gt', value: '0' },
      },
      {
        id: 'reopened',
        label: 'Reopened period',
        filter: { field: 'currentPeriodState', op: 'eq', value: 'reopened' },
      },
    ],
    [],
  );
  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <TaskChips chips={chips} filters={filters} onChange={setFilters} />
        <LLGrid
          gridId="portfolios"
          label="Portfolios"
          columns={columns}
          dataSource={dataSource}
          rowId={(p) => p.id}
          features={features}
          filters={filters}
          onFiltersChange={setFilters}
          filterLabels={{ openExceptions: 'Open exceptions', currentPeriodState: 'Period state' }}
          noun={NOUN}
          onRowOpen={(p) => setOpenId(p.id)}
        />
      </div>
      {openId ? (
        <PortfolioPanel
          key={openId}
          id={openId}
          me={me}
          onClose={() => setOpenId(null)}
          {...(onShowTransactions ? { onShowTransactions } : {})}
        />
      ) : null}
    </div>
  );
}

function PortfolioPanel({
  id,
  me,
  onClose,
  onShowTransactions,
}: {
  id: string;
  me: Me;
  onClose: () => void;
  onShowTransactions?: (portfolio: EntityRef) => void;
}) {
  const detail = useQuery({ queryKey: ['portfolio', me.user.id, id], queryFn: () => fetchPortfolio(id) });
  const holdings = useQuery({
    queryKey: ['portfolio-holdings', me.user.id, id],
    queryFn: () =>
      queryPositions({
        startRow: 0,
        endRow: 1000,
        filters: [{ field: 'portfolioId', op: 'eq', value: id }],
        sort: [{ field: 'security', dir: 'asc' }],
      }),
  });
  if (detail.isPending)
    return (
      <SidePanel label="Portfolio detail" title={`Portfolio ${id}`} onClose={onClose} wide>
        <LoadingPanel label="Loading portfolio…" />
      </SidePanel>
    );
  if (detail.error)
    return (
      <SidePanel label="Portfolio detail" title={`Portfolio ${id}`} onClose={onClose} wide>
        <ErrorPanel
          messages={problemOf(detail.error)?.messages ?? []}
          onRetry={() => void detail.refetch()}
        />
      </SidePanel>
    );
  const p = detail.data;
  const ref: EntityRef = { kind: 'portfolio', id: p.id, label: p.name };
  return (
    <SidePanel label="Portfolio detail" title={p.name} onClose={onClose} wide>
      <Tabs defaultValue="summary" className="min-h-0 flex-1">
        <TabsList aria-label="Portfolio sections">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="holdings">Holdings ({p.holdings})</TabsTrigger>
        </TabsList>
        <TabsContent value="summary" className="flex flex-col gap-4 overflow-y-auto p-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">Portfolio</dt>
            <dd className="font-mono">{p.id}</dd>
            <dt className="text-muted-foreground">Type</dt>
            <dd>{PORTFOLIO_TYPE[p.type]}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <Badge status={RECORD_STATUS[p.status].tone}>{RECORD_STATUS[p.status].label}</Badge>
            </dd>
            <dt className="text-muted-foreground">Base currency</dt>
            <dd>{p.baseCurrency}</dd>
            <dt className="text-muted-foreground">Calendar</dt>
            <dd>{p.calendar}</dd>
            <dt className="text-muted-foreground">Manager</dt>
            <dd>{p.manager}</dd>
            <dt className="text-muted-foreground">Controller</dt>
            <dd>{p.controller}</dd>
            <dt className="text-muted-foreground">Current period</dt>
            <dd className="flex items-center gap-2">
              {p.currentPeriod ? (
                <>
                  {formatPeriod(p.currentPeriod.periodEnd)}
                  <Badge status={PERIOD_STATE[p.currentPeriod.state].tone}>
                    {PERIOD_STATE[p.currentPeriod.state].label}
                  </Badge>
                </>
              ) : (
                'Every period is closed'
              )}
            </dd>
          </dl>

          <section aria-labelledby={`${p.id}-attention`} className="flex flex-col gap-1">
            <h3 id={`${p.id}-attention`} className="font-semibold">
              Needs attention
            </h3>
            <p>
              {p.openExceptions === 0
                ? 'No open exceptions.'
                : `${p.openExceptions} open ${p.openExceptions === 1 ? 'exception' : 'exceptions'}.`}{' '}
              {p.cashToResolve === 0
                ? 'No cash to resolve.'
                : `${p.cashToResolve} cash ${p.cashToResolve === 1 ? 'item' : 'items'} unapplied or outstanding.`}
            </p>
          </section>

          <section aria-labelledby={`${p.id}-value`} className="flex flex-col gap-1">
            <h3 id={`${p.id}-value`} className="font-semibold">
              Market value by currency
            </h3>
            {p.marketValueByCurrency.length === 0 ? (
              <p className="text-muted-foreground">This portfolio holds no positions.</p>
            ) : (
              <table aria-label="Market value by currency" className="w-full text-body">
                <thead className="bg-muted text-left text-xs">
                  <tr>
                    <th scope="col" className="px-2 py-1 font-medium">
                      Currency
                    </th>
                    <th scope="col" className="px-2 py-1 font-medium">
                      Positions
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-medium">
                      Market value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {p.marketValueByCurrency.map((t) => (
                    <tr key={t.currency} className="border-t">
                      <th scope="row" className="px-2 py-1 text-left font-normal">
                        {t.currency}
                        {t.currency === p.baseCurrency ? (
                          <span className="text-muted-foreground"> (base)</span>
                        ) : null}
                      </th>
                      <td className="px-2 py-1">{t.positions}</td>
                      <td className="px-2 py-1">
                        <FinancialCell value={t.marketValue} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="text-xs text-muted-foreground">
              Shown per currency. Values in different currencies are not added together.
            </p>
          </section>

          {onShowTransactions ? (
            <div>
              <Button variant="secondary" onClick={() => onShowTransactions(ref)}>
                Show transactions for this portfolio
              </Button>
            </div>
          ) : null}
        </TabsContent>
        <TabsContent value="holdings" className="overflow-y-auto p-4">
          <HoldingsTable query={holdings} />
        </TabsContent>
      </Tabs>
    </SidePanel>
  );
}

function HoldingsTable({ query }: { query: UseQueryResult<GridResponse<PositionRow>> }) {
  if (query.isPending) return <LoadingPanel label="Loading holdings…" />;
  if (query.error)
    return (
      <ErrorPanel messages={problemOf(query.error)?.messages ?? []} onRetry={() => void query.refetch()} />
    );
  if (query.data.rows.length === 0)
    return <p className="text-muted-foreground">This portfolio holds no positions.</p>;
  return (
    <table aria-label="Holdings" className="w-full text-body">
      <thead className="bg-muted text-left text-xs">
        <tr>
          <th scope="col" className="px-2 py-1 font-medium">
            Security
          </th>
          <th scope="col" className="px-2 py-1 text-right font-medium">
            Quantity
          </th>
          <th scope="col" className="px-2 py-1 text-right font-medium">
            Market value
          </th>
        </tr>
      </thead>
      <tbody>
        {query.data.rows.map((h) => (
          <tr key={h.id} className="border-t align-top">
            <th scope="row" className="px-2 py-1 text-left font-normal">
              {h.security.label}
              <span className="block font-mono text-xs text-muted-foreground">
                {h.security.id} · {assetClass(h.assetClass)}
              </span>
            </th>
            <td className="px-2 py-1">
              <FinancialCell value={h.quantity} />
            </td>
            <td className="px-2 py-1">
              <FinancialCell value={h.marketValue} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
