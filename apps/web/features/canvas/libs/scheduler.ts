/**
 * RAF Scheduler for high-performance canvas rendering.
 *
 * Adheres to Single Responsibility and Open/Closed principles:
 * Coalesces rapid input events (pointermove, wheel, gestures, resize)
 * into a single execution per display refresh (vsync), passing the latest arguments.
 */

export interface ThrottledRAF<T extends unknown[]> {
  (...args: T): void;
  cancel: () => void;
  flush: () => void;
  isPending: () => boolean;
}

export function throttleRAF<T extends unknown[]>(
  fn: (...args: T) => void,
  targetWindow: Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'> = typeof window !==
  'undefined'
    ? window
    : ({} as Window),
): ThrottledRAF<T> {
  let rafId: number | null = null;
  let latestArgs: T | null = null;

  const getWindow = () => targetWindow;

  const schedule = () => {
    rafId = getWindow().requestAnimationFrame(() => {
      rafId = null;
      const argsToRun = latestArgs;
      latestArgs = null;

      if (argsToRun) {
        fn(...argsToRun);
      }
    });
  };

  const throttled = (...args: T) => {
    latestArgs = args;
    if (rafId === null) {
      schedule();
    }
  };

  throttled.cancel = () => {
    latestArgs = null;
    if (rafId !== null) {
      getWindow().cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  throttled.flush = () => {
    if (rafId !== null) {
      getWindow().cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (latestArgs) {
      fn(...latestArgs);
      latestArgs = null;
    }
  };

  throttled.isPending = () => rafId !== null;

  return throttled;
}
