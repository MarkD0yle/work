import type { LucideIcon } from "lucide-react";

/* Ribbon model — the data a ribbon is drawn from.
 *
 * A ribbon is tabs → groups → commands, the same three levels as Excel.
 * The ribbon component only draws this data; it never knows what a command
 * does. The host screen answers two questions for it: "what state is this
 * command in?" (getState) and "run this command" (onRun). That split is what
 * lets one ribbon serve any screen, like a Figma component with its props
 * wired to different data.
 */

export type MenuOption = { id: string; label: string; hint?: string };

export type RibbonCommand = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Large = icon over label, one column. Small = icon beside label. */
  size?: "large" | "small";
  /** Small button with no visible label (Bold, Italic…). Label stays as the accessible name. */
  iconOnly?: boolean;
  /** Shown in the tooltip, and wired by the host where it makes sense. */
  shortcut?: string;
  description?: string;
  /** Opens a menu instead of running. The chosen option is passed to onRun. */
  menu?: MenuOption[];
};

export type RibbonGroup = {
  id: string;
  label: string;
  /** 1 = most important. When space runs out the highest number folds first. */
  priority: number;
  /** Rows used by small buttons in the classic layout. Default 3. */
  rows?: 2 | 3;
  commands: RibbonCommand[];
};

export type ContextTone = "amber" | "violet" | "sky";

export type RibbonContext = { id: string; label: string; tone: ContextTone };

export type RibbonTab = {
  id: string;
  label: string;
  /** Letter shown when key tips are on (press Alt). */
  keytip: string;
  groups: RibbonGroup[];
  /** Present on contextual tabs only: the object the tab belongs to. */
  context?: RibbonContext;
};

export type CommandState = {
  pressed?: boolean;
  disabled?: boolean;
  /** Why it is disabled — shown in the tooltip so the user knows what to select. */
  reason?: string;
  /** Current option id, for commands with a menu. */
  value?: string;
};

export type RibbonMode = "classic" | "simplified" | "collapsed";
