/** Names for the stored codes of portfolios, securities and cash. Status is always readable from the label. */
import type { CashStatus, CashType, PeriodState, PortfolioType } from '@ledgerline/contracts';

export const ASSET_CLASS: Record<string, string> = {
  govt: 'Government',
  corporate: 'Corporate',
  muni: 'Municipal',
  mbs: 'MBS',
  tba: 'TBA',
  equity: 'Equity',
  future: 'Future',
  swap: 'Swap',
  fxForward: 'FX forward',
};
export const assetClass = (code: string) => ASSET_CLASS[code] ?? code;

export const PORTFOLIO_TYPE: Record<PortfolioType, string> = {
  generalAccount: 'General account',
  separateAccount: 'Separate account',
  fund: 'Fund',
};

export const RECORD_STATUS = {
  active: { label: 'Active', tone: 'good' },
  inactive: { label: 'Inactive', tone: 'neutral' },
} as const;

export const PERIOD_STATE: Record<PeriodState, { label: string; tone: 'info' | 'warning' | 'neutral' }> = {
  open: { label: 'Open', tone: 'info' },
  closing: { label: 'Closing', tone: 'warning' },
  reopened: { label: 'Reopened', tone: 'warning' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export const CASH_TYPE: Record<CashType, string> = {
  receipt: 'Receipt',
  disbursement: 'Disbursement',
  wire: 'Wire',
  fee: 'Fee',
  interest: 'Interest',
};

export const CASH_STATUS = {
  applied: { label: 'Applied', tone: 'good' },
  unapplied: { label: 'Unapplied', tone: 'warning' },
  outstanding: { label: 'Outstanding', tone: 'warning' },
} as const satisfies Record<CashStatus, { label: string; tone: string }>;
