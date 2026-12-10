import type { Me } from '@ledgerline/compositions';
import { SecurityMaster } from '@ledgerline/compositions/books';
import { useOutletContext } from 'react-router';
import { useShowTransactions } from '../app/show-transactions';

/** Securities: The security master. Search by ISIN, CUSIP, SEDOL, ticker or description. */
export function Securities() {
  const me = useOutletContext<Me>();
  const showTransactions = useShowTransactions();
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 px-3 py-2">
      <header className="shrink-0">
        <h1 className="text-base font-semibold tracking-tight">Securities</h1>
        <p className="text-muted-foreground">
          The security master. Search by ISIN, CUSIP, SEDOL, ticker or description.
        </p>
      </header>
      <div className="min-h-0 flex-1">
        <SecurityMaster me={me} onShowTransactions={showTransactions} />
      </div>
    </div>
  );
}
