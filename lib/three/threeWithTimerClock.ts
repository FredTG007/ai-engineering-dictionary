/**
 * What `import … from "three"` resolves to in the browser bundle (see
 * `next.config.ts`): all of three.js, with the deprecated `Clock` replaced by
 * the Timer-backed one. A local export wins over the star export.
 */
export * from "three/src/Three.js";
export { TimerClock as Clock } from "./timerClock";
