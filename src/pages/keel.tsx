import KeelShell from "../components/keel/Shell";

export const title = "Keel";
export const section = "operations";
export const fullWidth = true;

/* Keel — an accounting workspace: ribbon, views sidebar, Chrome-style
 * tabs (groups and split view) and Material React Table grids, styled after
 * Linear. Design notes: components/keel/README.md */

export default function KeelPage() {
  return <KeelShell />;
}
