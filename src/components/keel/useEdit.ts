/* Keel — the edit state every record shares (see FRAMEWORK.md, States).
 *
 * A record is read, then edited, then changed. Cancel leaves at once when
 * nothing was changed, and asks first when something was. */

import { useState } from "react";

export function useEdit(startEditing = false) {
  const [editing, setEditing] = useState(startEditing);
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  const stop = () => {
    setEditing(false);
    setChanged(false);
    setAsking(false);
  };
  return {
    editing,
    /** Something was entered since editing began or since the last save. */
    changed,
    /** Cancel was chosen with changes: the screen shows the discard dialog. */
    asking,
    start: () => setEditing(true),
    /** Call from the record's change handler, and after a lookup pick. */
    touch: () => setChanged(true),
    /** The changes were saved. `keep` stays in edit mode. */
    saved: (keep = false) => (keep ? setChanged(false) : stop()),
    cancel: () => (changed ? setAsking(true) : stop()),
    keepEditing: () => setAsking(false),
    discard: stop,
  };
}
