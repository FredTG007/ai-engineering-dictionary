import { createContext } from "react";

/** True inside a scene whose reader asked for less motion: everything jumps instead of gliding. */
export const ReducedMotion = createContext(false);
