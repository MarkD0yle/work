import type { Me } from '@ledgerline/compositions';
import { CashActivity } from '@ledgerline/compositions/books';
import { useOutletContext } from 'react-router';

/** Cash: Cash activity from the custodian, and the items that still need someone. */
export function Cash() {
  const me = useOutletContext<Me>();

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 px-3 py-2">
      <header className="shrink-0">
        <h1 className="text-base font-semibold tracking-tight">Cash</h1>
        <p className="text-muted-foreground">
          Cash activity from the custodian, and the items that still need someone.
        </p>
      </header>
      <div className="min-h-0 flex-1">
        <CashActivity me={me} />
      </div>
    </div>
  );
}
