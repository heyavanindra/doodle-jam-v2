import { Point, Viewport } from '../types';

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 5.0;

/**
 * Clamps zoom value within safe min/max limits.
 */
export function clampZoom(zoom: number, min = MIN_ZOOM, max = MAX_ZOOM): number {
  return Math.min(Math.max(zoom, min), max);
}

/**
 * Converts screen/pointer coordinates (CSS pixels relative to canvas) to world coordinates.
 */
export function screenToWorld(screen: Point, viewport: Viewport): Point {
  return {
    x: (screen.x - viewport.offsetX) / viewport.zoom,
    y: (screen.y - viewport.offsetY) / viewport.zoom,
  };
}

/**
 * Converts world coordinates to screen/pointer coordinates (CSS pixels relative to canvas).
 */
export function worldToScreen(world: Point, viewport: Viewport): Point {
  return {
    x: world.x * viewport.zoom + viewport.offsetX,
    y: world.y * viewport.zoom + viewport.offsetY,
  };
}

/**
 * Smoothly zooms in or out around an anchor point on the screen (such as cursor pointer position).
 * Keeps the world point under the cursor in the exact same screen location after zoom.
 */
export function zoomAtPoint(
  targetZoom: number,
  screenAnchor: Point,
  viewport: Viewport
): Viewport {
  const nextZoom = clampZoom(targetZoom);
  if (nextZoom === viewport.zoom) return viewport;

  // Calculate the world point under the cursor before zoom
  const worldPoint = screenToWorld(screenAnchor, viewport);

  // Compute new offsets so that screenAnchor = worldPoint * nextZoom + nextOffset
  const nextOffsetX = screenAnchor.x - worldPoint.x * nextZoom;
  const nextOffsetY = screenAnchor.y - worldPoint.y * nextZoom;

  return {
    offsetX: nextOffsetX,
    offsetY: nextOffsetY,
    zoom: nextZoom,
  };
}

/**
 * Applies DPR and viewport transforms to the canvas 2D context.
 *
 * Transform matrix:
 * [ dpr * zoom,    0,          0 ]
 * [ 0,             dpr * zoom, 0 ]
 * [ dpr * offsetX, dpr * offsetY, 1 ]
 */
export function applyViewportTransform(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  dpr: number
) {
  ctx.setTransform(
    dpr * viewport.zoom,
    0,
    0,
    dpr * viewport.zoom,
    dpr * viewport.offsetX,
    dpr * viewport.offsetY
  );
}
