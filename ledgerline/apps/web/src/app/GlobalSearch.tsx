import type { EntityRef } from '@ledgerline/contracts';
import { EntityPicker } from '@ledgerline/ui';
import { useCallback } from 'react';
import { searchEntities } from '../api/client';
import { useShowTransactions } from './show-transactions';

/**
 * Global entity search in the top bar: the Entity Picker in search mode (SPEC 6, 7.3).
 * Choosing a portfolio or security opens Transactions filtered to it. The filter shows as a removable tag.
 */
export function GlobalSearch() {
  const showTransactions = useShowTransactions();
  const search = useCallback(async (q: string, options: { includeInactive: boolean }) => {
    const [portfolios, securities] = await Promise.all([
      searchEntities('portfolio', q, options),
      searchEntities('security', q, options),
    ]);
    // Exact identifier matches first, whatever the kind.
    return [...portfolios, ...securities].sort(
      (a, b) => Number(Boolean(b.matchedOn)) - Number(Boolean(a.matchedOn)),
    );
  }, []);

  const open = (ref: EntityRef | null) => {
    if (ref) showTransactions(ref);
  };

  return (
    <EntityPicker
      label="Search portfolios and securities"
      hideLabel
      clearOnSelect
      className="w-80"
      value={null}
      onChange={open}
      search={search}
      placeholder="Search portfolios and securities"
    />
  );
}
