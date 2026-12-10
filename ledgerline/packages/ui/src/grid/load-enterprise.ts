/**
 * Fetches AG Grid Enterprise, once. It has no static AG Grid imports of its own, so an app can call it
 * from `@ledgerline/ui/grid/load-enterprise` at the same moment it asks for a grid screen. Otherwise
 * Enterprise would only start downloading after the grid module had loaded and run.
 */
import type * as Enterprise from 'ag-grid-enterprise';

let pending: Promise<typeof Enterprise> | undefined;

export const loadGridEnterprise = (): Promise<typeof Enterprise> =>
  (pending ??= import('ag-grid-enterprise'));
