// Order matters: Node globals first, then the API transport, then the unchanged web app.
// The in-page API and the web app load at the same time: the app renders its own loading states
// and its API calls wait until the database is open.
import './polyfills';
import { boot } from './boot';
import { installEventSource, installFetch } from './transport';

const ready = boot();
ready.catch((error: unknown) => console.error(error));
installFetch(ready);
installEventSource(ready);

try {
  await import('../../web/src/main');
} catch (error) {
  console.error(error);
  const status = document.getElementById('boot-status');
  if (status)
    status.textContent = `Ledgerline could not start: ${(error as Error).message}. Reload to try again.`;
}
