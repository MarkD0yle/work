import type { EntityRef, FilterCondition, SecurityRow } from '@ledgerline/contracts';
import { Badge, Button, FinancialCell, formatIsoDate, TaskChips, type TaskChip } from '@ledgerline/ui';
import { gridFeatures, LLGrid, type LLColumnDef, type LLDataSource } from '@ledgerline/ui/grid';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { SidePanel } from '../common/SidePanel';
import { fetchSecurity, problemOf, querySecurities, type Me } from '../services';
import { ErrorPanel, LoadingPanel } from '../state-panels';
import { ASSET_CLASS, assetClass, RECORD_STATUS } from './labels';

const NOUN = { one: 'security', many: 'securities' };

const columns: LLColumnDef<SecurityRow>[] = [
  {
    field: 'id',
    header: 'Security',
    type: 'text',
    width: 120,
    pinned: 'left',
    mono: true,
    value: (s) => s.id,
  },
  { field: 'description', header: 'Description', type: 'text', width: 320, value: (s) => s.description },
  { field: 'isin', header: 'ISIN', type: 'text', width: 150, mono: true, value: (s) => s.identifiers.isin },
  {
    field: 'cusip',
    header: 'CUSIP',
    type: 'text',
    width: 120,
    mono: true,
    value: (s) => s.identifiers.cusip ?? null,
  },
  {
    field: 'sedol',
    header: 'SEDOL',
    type: 'text',
    width: 110,
    mono: true,
    value: (s) => s.identifiers.sedol ?? null,
  },
  {
    field: 'ticker',
    header: 'Ticker',
    type: 'text',
    width: 100,
    mono: true,
    value: (s) => s.identifiers.ticker ?? null,
  },
  {
    field: 'assetClass',
    header: 'Asset class',
    type: 'text',
    width: 130,
    groupable: true,
    value: (s) => assetClass(s.assetClass),
    groupLabel: (key) => ASSET_CLASS[key] ?? key,
  },
  {
    field: 'currency',
    header: 'Currency',
    type: 'text',
    width: 100,
    groupable: true,
    value: (s) => s.currency,
  },
  {
    field: 'issuer',
    header: 'Issuer',
    type: 'text',
    width: 240,
    groupable: true,
    value: (s) => s.issuer,
    hiddenByDefault: true,
  },
  { field: 'market', header: 'Market', type: 'text', width: 100, groupable: true, value: (s) => s.market },
  { field: 'held', header: 'Held', type: 'boolean', width: 90, value: (s) => s.held },
  {
    field: 'status',
    header: 'Status',
    type: 'status',
    width: 110,
    groupable: true,
    value: (s) => s.status,
    statuses: RECORD_STATUS,
  },
];

export interface SecurityMasterProps {
  me: Me;
  /** Opens Transactions filtered to a security. The app owns navigation. */
  onShowTransactions?: (security: EntityRef) => void;
}

/**
 * Security master (Milestone 8): every security with all its identifiers. Quick search takes an ISIN, CUSIP,
 * SEDOL, ticker or words of the description, and uses the full-text index on the server. Opening a security shows
 * its latest price and the portfolios that hold it.
 */
export function SecurityMaster({ me, onShowTransactions }: SecurityMasterProps) {
  const [filters, setFilters] = useState<FilterCondition[]>([{ field: 'held', op: 'eq', value: true }]);
  const [openId, setOpenId] = useState<string | null>(null);
  const dataSource = useMemo<LLDataSource<SecurityRow>>(
    () => ({ kind: 'server', query: querySecurities }),
    [],
  );
  const features = useMemo(() => ({ ...gridFeatures(me.user.segment), selection: false }), [me.user.segment]);
  const chips = useMemo<TaskChip[]>(
    () => [
      { id: 'held', label: 'Held', filter: { field: 'held', op: 'eq', value: true } },
      { id: 'inactive', label: 'Inactive', filter: { field: 'status', op: 'eq', value: 'inactive' } },
      { id: 'noCusip', label: 'No CUSIP', filter: { field: 'cusip', op: 'isNull' } },
    ],
    [],
  );
  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <TaskChips chips={chips} filters={filters} onChange={setFilters} />
        <LLGrid
          gridId="securities"
          label="Securities"
          columns={columns}
          dataSource={dataSource}
          rowId={(s) => s.id}
          features={features}
          filters={filters}
          onFiltersChange={setFilters}
          noun={NOUN}
          onRowOpen={(s) => setOpenId(s.id)}
        />
      </div>
      {openId ? (
        <SecurityPanel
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

function SecurityPanel({
  id,
  me,
  onClose,
  onShowTransactions,
}: {
  id: string;
  me: Me;
  onClose: () => void;
  onShowTransactions?: (security: EntityRef) => void;
}) {
  const detail = useQuery({ queryKey: ['security', me.user.id, id], queryFn: () => fetchSecurity(id) });
  if (detail.isPending)
    return (
      <SidePanel label="Security detail" title={`Security ${id}`} onClose={onClose} wide>
        <LoadingPanel label="Loading security…" />
      </SidePanel>
    );
  if (detail.error)
    return (
      <SidePanel label="Security detail" title={`Security ${id}`} onClose={onClose} wide>
        <ErrorPanel
          messages={problemOf(detail.error)?.messages ?? []}
          onRetry={() => void detail.refetch()}
        />
      </SidePanel>
    );
  const s = detail.data;
  const ids: [string, string | undefined][] = [
    ['Internal id', s.id],
    ['ISIN', s.identifiers.isin],
    ['CUSIP', s.identifiers.cusip],
    ['SEDOL', s.identifiers.sedol],
    ['Ticker', s.identifiers.ticker],
  ];
  return (
    <SidePanel label="Security detail" title={s.description} onClose={onClose} wide>
      <div className="flex flex-col gap-4 overflow-y-auto p-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {ids.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className={value ? 'font-mono' : 'text-muted-foreground'}>{value ?? 'None'}</dd>
            </div>
          ))}
          <dt className="text-muted-foreground">Asset class</dt>
          <dd>{assetClass(s.assetClass)}</dd>
          <dt className="text-muted-foreground">Issuer</dt>
          <dd>{s.issuer}</dd>
          <dt className="text-muted-foreground">Currency and market</dt>
          <dd>
            {s.currency}, {s.market}
          </dd>
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <Badge status={RECORD_STATUS[s.status].tone}>{RECORD_STATUS[s.status].label}</Badge>
          </dd>
        </dl>

        <section aria-labelledby={`${s.id}-price`} className="flex flex-col gap-1">
          <h3 id={`${s.id}-price`} className="font-semibold">
            Latest price
          </h3>
          {s.latestPrice ? (
            <div className="flex flex-wrap items-center gap-3">
              <FinancialCell value={s.latestPrice.price} className="justify-start" />
              <span className="text-muted-foreground">
                {s.latestPrice.priceDate.value ? formatIsoDate(s.latestPrice.priceDate.value) : 'No date'}{' '}
                from {s.latestPrice.source}
              </span>
            </div>
          ) : (
            <p className="text-muted-foreground">
              No price. Prices are kept for held securities only{s.held ? '' : ', and this one is not held'}.
            </p>
          )}
        </section>

        <section aria-labelledby={`${s.id}-holdings`} className="flex flex-col gap-1">
          <h3 id={`${s.id}-holdings`} className="font-semibold">
            Held in
          </h3>
          {s.holdings.length === 0 ? (
            <p className="text-muted-foreground">
              {s.held ? 'Not held in any portfolio you can see.' : 'Not held in any portfolio.'}
            </p>
          ) : (
            <table aria-label="Portfolios holding this security" className="w-full text-body">
              <thead className="bg-muted text-left text-xs">
                <tr>
                  <th scope="col" className="px-2 py-1 font-medium">
                    Portfolio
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
                {s.holdings.map((h) => (
                  <tr key={h.portfolio.id} className="border-t align-top">
                    <th scope="row" className="px-2 py-1 text-left font-normal">
                      {h.portfolio.label}
                      <span className="block font-mono text-xs text-muted-foreground">{h.portfolio.id}</span>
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
          )}
        </section>

        {onShowTransactions ? (
          <div>
            <Button
              variant="secondary"
              onClick={() =>
                onShowTransactions({
                  kind: 'security',
                  id: s.id,
                  label: s.description,
                  altIds: { isin: s.identifiers.isin },
                })
              }
            >
              Show transactions in this security
            </Button>
          </div>
        ) : null}
      </div>
    </SidePanel>
  );
}
