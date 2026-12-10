import type { EntityRef } from '@ledgerline/contracts';
import { encodeViewDiff } from '@ledgerline/ui';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { rememberEntity } from '../api/client';

/** Opens Transactions filtered to a portfolio or security. The filter shows as a removable tag. */
export function useShowTransactions(): (ref: EntityRef) => void {
  const navigate = useNavigate();
  return useCallback(
    (ref: EntityRef) => {
      void rememberEntity(ref);
      const field = ref.kind === 'portfolio' ? 'portfolioId' : 'securityId';
      const d = encodeViewDiff({ filters: [{ field, op: 'eq', value: ref.id }] });
      // The nonce makes Transactions re-read the link even when it is already open.
      void navigate(`/transactions?view=V-transactions-default&d=${d}`, {
        state: { nonce: `${ref.id}-${Date.now()}` },
      });
    },
    [navigate],
  );
}
