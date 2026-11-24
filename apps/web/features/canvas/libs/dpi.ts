/**
 * High-DPI canvas management.
 *
 * Implements Single Responsibility Principle:
 * - Computes physical vs logical pixel dimensions.
 * - Configures canvas element buffer and 2D context transforms.
 * - Observes screen density changes (window dragging across monitors, browser zoom).
 */

export interface CanvasDimensions {
  cssWidth: number;
  cssHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  dpr: number;
}

/**
 * Returns current devicePixelRatio safely.
 */
export function getDevicePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  return window.devicePixelRatio || 1;
}

/**
 * Calculates both CSS logical dimensions and device backing buffer dimensions.
 */
export function calculateCanvasDimensions(
  cssWidth: number,
  cssHeight: number,
  dpr: number = getDevicePixelRatio(),
): CanvasDimensions {
  const safeDpr = Math.max(1, dpr);
  return {
    cssWidth,
    cssHeight,
    bufferWidth: Math.round(cssWidth * safeDpr),
    bufferHeight: Math.round(cssHeight * safeDpr),
    dpr: safeDpr,
  };
}

/**
 * Synchronizes the HTMLCanvasElement buffer with CSS size and sets up
 * the 2D rendering context transform matrix so all rendering code
 * can work purely in logical CSS coordinates.
 */
export function setupCanvasDpi(
  canvas: HTMLCanvasElement,
  dimensions: CanvasDimensions,
): CanvasRenderingContext2D | null {
  const { cssWidth, cssHeight, bufferWidth, bufferHeight, dpr } = dimensions;

  // Set backing buffer dimensions
  if (canvas.width !== bufferWidth) {
    canvas.width = bufferWidth;
  }
  if (canvas.height !== bufferHeight) {
    canvas.height = bufferHeight;
  }

  // Set CSS display dimensions
  const styleWidth = `${cssWidth}px`;
  const styleHeight = `${cssHeight}px`;
  if (canvas.style.width !== styleWidth) {
    canvas.style.width = styleWidth;
  }
  if (canvas.style.height !== styleHeight) {
    canvas.style.height = styleHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Scale context by DPR to ensure crisp rendering
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return ctx;
}

/**
 * Watches for devicePixelRatio changes (e.g. moving browser window across
 * Retina and Standard monitors, or changing browser page zoom level).
 */
export function watchDevicePixelRatio(callback: (dpr: number) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }

  let mediaQuery: MediaQueryList | null = null;

  const updateListener = () => {
    if (mediaQuery) {
      mediaQuery.removeEventListener('change', updateListener);
    }

    const currentDpr = getDevicePixelRatio();
    callback(currentDpr);

    // Watch for departure from the current DPR
    mediaQuery = window.matchMedia(`(resolution: ${currentDpr}dppx)`);
    mediaQuery.addEventListener('change', updateListener);
  };

  updateListener();

  return () => {
    if (mediaQuery) {
      mediaQuery.removeEventListener('change', updateListener);
    }
  };
}
