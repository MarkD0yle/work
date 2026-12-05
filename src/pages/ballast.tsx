import BallastApp from "../components/ballast/Shell";

export const title = "Ballast";
export const section = "trading";
export const fullWidth = true;

/* Ballast — a collateral desk. Margin calls arrive, the analyst agrees or
 * disputes them, and sends the cheapest eligible collateral before each
 * cut-off. One dataset and one path, built from the shared pattern
 * library. Product notes and the demo script: components/ballast/README.md */

export default function BallastPage() {
  return <BallastApp />;
}
