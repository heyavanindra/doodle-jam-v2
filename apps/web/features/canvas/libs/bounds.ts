import { Bounds, CanvasElement, Point, ResizeHandle } from '../types';

export const RESIZE_HANDLE_SIZE = 8; // Screen pixels
export const RESIZE_HANDLE_HIT_RADIUS = 14; // Screen pixels tolerance

/**
 * Calculates exact Axis-Aligned Bounding Box (AABB) for any CanvasElement in world coordinates.
 */
export function getElementBounds(element: CanvasElement): Bounds {
  switch (element.type) {
    case 'rectangle':
    case 'diamond':
    case 'ellipse': {
      const minX = Math.min(element.x, element.x + element.width);
      const maxX = Math.max(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const maxY = Math.max(element.y, element.y + element.height);
      return [minX, minY, maxX, maxY];
    }

    case 'line':
    case 'arrow':
    case 'pencil': {
      if (!element.points || element.points.length === 0) {
        return [element.x, element.y, element.x, element.y];
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const pt of element.points) {
        const px = element.x + pt.x;
        const py = element.y + pt.y;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      return [minX, minY, maxX, maxY];
    }

    case 'text': {
      const minX = element.x;
      const minY = element.y;
      const maxX = element.x + Math.max(element.width, 10);
      const maxY = element.y + Math.max(element.height, 10);
      return [minX, minY, maxX, maxY];
    }
  }
}

/**
 * Computes a combined bounding box that encompasses all given elements.
 */
export function getCommonBounds(elements: CanvasElement[]): Bounds | null {
  if (elements.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const [bMinX, bMinY, bMaxX, bMaxY] = getElementBounds(el);
    if (bMinX < minX) minX = bMinX;
    if (bMinY < minY) minY = bMinY;
    if (bMaxX > maxX) maxX = bMaxX;
    if (bMaxY > maxY) maxY = bMaxY;
  }

  return [minX, minY, maxX, maxY];
}

/**
 * Checks whether two bounding boxes intersect.
 */
export function doBoundsIntersect(a: Bounds, b: Bounds): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

/**
 * Returns positions of 8 transform handles in world coordinates around bounds.
 */
export function getResizeHandles(
  bounds: Bounds,
  zoom: number,
): Record<ResizeHandle, { x: number; y: number; size: number }> {
  const [minX, minY, maxX, maxY] = bounds;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const size = RESIZE_HANDLE_SIZE / zoom;

  return {
    nw: { x: minX, y: minY, size },
    n: { x: midX, y: minY, size },
    ne: { x: maxX, y: minY, size },
    e: { x: maxX, y: midY, size },
    se: { x: maxX, y: maxY, size },
    s: { x: midX, y: maxY, size },
    sw: { x: minX, y: maxY, size },
    w: { x: minX, y: midY, size },
  };
}

/**
 * Hit tests a world coordinate point against all 8 resize handles.
 */
export function getResizeHandleAtPoint(
  worldPoint: Point,
  bounds: Bounds,
  zoom: number,
): ResizeHandle | null {
  const handles = getResizeHandles(bounds, zoom);
  const hitRadius = RESIZE_HANDLE_HIT_RADIUS / zoom;

  for (const [key, handle] of Object.entries(handles) as [
    ResizeHandle,
    { x: number; y: number; size: number },
  ][]) {
    const dx = Math.abs(worldPoint.x - handle.x);
    const dy = Math.abs(worldPoint.y - handle.y);
    if (dx <= hitRadius && dy <= hitRadius) {
      return key;
    }
  }

  return null;
}

/**
 * Returns CSS cursor style corresponding to a resize handle.
 */
export function getCursorForHandle(handle: ResizeHandle): string {
  switch (handle) {
    case 'nw':
    case 'se':
      return 'nwse-resize';
    case 'ne':
    case 'sw':
      return 'nesw-resize';
    case 'n':
    case 's':
      return 'ns-resize';
    case 'e':
    case 'w':
      return 'ew-resize';
    default:
      return 'default';
  }
}
