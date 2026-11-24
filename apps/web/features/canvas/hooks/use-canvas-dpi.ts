'use client';

import { RefObject, useEffect, useState } from 'react';
import {
  calculateCanvasDimensions,
  CanvasDimensions,
  getDevicePixelRatio,
  setupCanvasDpi,
  watchDevicePixelRatio,
} from '../libs/dpi';

interface UseCanvasDpiOptions {
  containerRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onResize?: (dimensions: CanvasDimensions) => void;
}

export function useCanvasDpi({
  containerRef,
  canvasRef,
  onResize,
}: UseCanvasDpiOptions) {
  const [dimensions, setDimensions] = useState<CanvasDimensions>(() =>
    calculateCanvasDimensions(800, 600, getDevicePixelRatio())
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let currentDpr = getDevicePixelRatio();

    const updateDimensions = (width: number, height: number, dpr: number) => {
      if (width <= 0 || height <= 0) return;
      const nextDimensions = calculateCanvasDimensions(width, height, dpr);
      setupCanvasDpi(canvas, nextDimensions);
      setDimensions(nextDimensions);
      onResize?.(nextDimensions);
    };

    // 1. Observe container size changes
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      const { width, height } = entry.contentRect;
      updateDimensions(width, height, currentDpr);
    });

    resizeObserver.observe(container);

    // 2. Observe DPR changes (multi-monitor move, browser zoom)
    const unsubscribeDpr = watchDevicePixelRatio((newDpr) => {
      currentDpr = newDpr;
      const rect = container.getBoundingClientRect();
      updateDimensions(rect.width, rect.height, newDpr);
    });

    return () => {
      resizeObserver.disconnect();
      unsubscribeDpr();
    };
  }, [containerRef, canvasRef, onResize]);

  return dimensions;
}
