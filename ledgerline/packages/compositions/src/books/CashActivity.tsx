import type { CashRow, FilterCondition } from '@ledgerline/contracts';
import { TaskChips, type TaskChip } from '@ledgerline/ui';
import { gridFeatures, LLGrid, type LLColumnDef, type LLDataSource } from '@ledgerline/ui/grid';
import { useMemo, useState } from 'react';
import { queryCash, type Me } from '../services';
import { CASH_STATUS, CASH_TYPE } from './labels';

const NOUN = { one: 'cash item', many: 'cash items' };

const columns: LLColumnDef<CashRow>[] = [
  {
    field: 'id',
    header: 'Cash item',
    type: 'text',
    width: 120,
    pinned: 'left',
    mono: true,
    value: (c) => c.id,
  },
  {
    field: 'portfolio',
    header: 'Portfolio',
    type: 'entity',
    width: 280,
    groupable: true,
    value: (c) => c.portfolio,
  },
  {
    field: 'valueDate',
    header: 'Value date',
    type: 'date',
    dateBasis: 'settle',
    width: 150,
    value: (c) => c.valueDate,
  },
  {
    field: 'type',
    header: 'Type',
    type: 'text',
    width: 130,
    groupable: true,
    value: (c) => CASH_TYPE[c.type],
    groupLabel: (key) => CASH_TYPE[key as CashRow['type']] ?? key,
  },
  {
    field: 'amount',
    header: 'Amount',
    type: 'financial',
    financialKind: 'currencyAmount',
    width: 190,
    aggregate: true,
    value: (c) => c.amount,
  },
  {
    field: 'status',
    header: 'Status',
    type: 'status',
    width: 130,
    groupable: true,
    value: (c) => c.status,
    statuses: CASH_STATUS,
    groupLabel: (key) => CASH_STATUS[key as CashRow['status']]?.label ?? key,
  },
  {
    field: 'bankAccount',
    header: 'Bank account',
    type: 'text',
    width: 160,
    groupable: true,
    value: (c) => c.bankAccount,
  },
  {
    field: 'reference',
    header: 'Reference',
    type: 'text',
    width: 150,
    mono: true,
    value: (c) => c.reference,
  },
];

/**
 * Cash activity (Milestone 8): receipts, disbursements, wires, fees and interest from the custodian. Task chips
 * go straight to the items that need someone: unapplied receipts and outstanding wires. The period-close cash
 * check turns the same items into breaks.
 */
export function CashActivity({ me }: { me: Me }) {
  const [filters, setFilters] = useState<FilterCondition[]>([]);
  const dataSource = useMemo<LLDataSource<CashRow>>(() => ({ kind: 'server', query: queryCash }), []);
  const features = useMemo(() => ({ ...gridFeatures(me.user.segment), selection: false }), [me.user.segment]);
  const chips = useMemo<TaskChip[]>(
    () => [
      {
        id: 'toResolve',
        label: 'To resolve',
        filter: { field: 'status', op: 'in', value: ['unapplied', 'outstanding'] },
      },
      {
        id: 'unapplied',
        label: 'Unapplied receipts',
        filter: { field: 'status', op: 'eq', value: 'unapplied' },
      },
      {
        id: 'wires',
        label: 'Outstanding wires',
        filter: { field: 'status', op: 'eq', value: 'outstanding' },
      },
      {
        id: 'thisPeriod',
        label: 'This period',
        filter: { field: 'valueDate', op: 'relative', period: 'thisPeriod' },
      },
    ],
    [],
  );
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <TaskChips chips={chips} filters={filters} onChange={setFilters} />
      <LLGrid
        gridId="cash"
        label="Cash activity"
        columns={columns}
        dataSource={dataSource}
        rowId={(c) => c.id}
        features={features}
        filters={filters}
        onFiltersChange={setFilters}
        filterLabels={{ portfolioId: 'Portfolio' }}
        noun={NOUN}
      />
    </div>
  );
}
