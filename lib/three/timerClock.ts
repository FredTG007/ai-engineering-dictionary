import { Timer } from "three/src/core/Timer.js";

/**
 * A stand-in for `THREE.Clock`, which three.js deprecated in r183, built on
 * its replacement, `THREE.Timer`. React Three Fiber 9 still constructs a
 * `Clock` for its frame loop; `threeWithTimerClock.ts` hands it this class
 * instead, so the loop runs on the Timer API and nothing warns.
 */
export class TimerClock {
  autoStart: boolean;
  startTime = 0;
  oldTime = 0;
  elapsedTime = 0;
  running = false;
  private readonly timer = new Timer();

  constructor(autoStart = true) {
    this.autoStart = autoStart;
  }

  start(): void {
    this.timer.reset();
    this.startTime = performance.now();
    this.oldTime = this.startTime;
    this.elapsedTime = 0;
    this.running = true;
  }

  stop(): void {
    this.getElapsedTime();
    this.running = false;
    this.autoStart = false;
  }

  getElapsedTime(): number {
    this.getDelta();
    return this.elapsedTime;
  }

  /** Seconds since the previous call, like `Clock.getDelta`. */
  getDelta(): number {
    if (this.autoStart && !this.running) {
      this.start();
      return 0;
    }
    if (!this.running) return 0;
    this.timer.update();
    const delta = this.timer.getDelta();
    this.oldTime = performance.now();
    this.elapsedTime += delta;
    return delta;
  }
}
