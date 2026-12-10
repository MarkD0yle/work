import type { Me } from '@ledgerline/compositions';
import { PortfolioList } from '@ledgerline/compositions/books';
import { useOutletContext } from 'react-router';
import { useShowTransactions } from '../app/show-transactions';

/** Portfolios: Every portfolio you can see, with its holdings, open exceptions and current period. */
export function Portfolios() {
  const me = useOutletContext<Me>();
  const showTransactions = useShowTransactions();
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 px-3 py-2">
      <header className="shrink-0">
        <h1 className="text-base font-semibold tracking-tight">Portfolios</h1>
        <p className="text-muted-foreground">
          Every portfolio you can see, with its holdings, open exceptions and current period.
        </p>
      </header>
      <div className="min-h-0 flex-1">
        <PortfolioList me={me} onShowTransactions={showTransactions} />
      </div>
    </div>
  );
}
