"use client";

import { useCallback, useState } from "react";

const STORAGE_KEY = "aied:3d-hint";
const DISMISSED = "dismissed";

/** Whether the one-time note on moving around the 3D map is still wanted. The map frames itself around it, so its owner needs to know. Client-only: reads localStorage on mount. */
export function useMoveHint() {
  const [showing, setShowing] = useState(() => window.localStorage.getItem(STORAGE_KEY) !== DISMISSED);
  const dismiss = useCallback(() => {
    window.localStorage.setItem(STORAGE_KEY, DISMISSED);
    setShowing(false);
  }, []);
  return { showing, dismiss };
}
