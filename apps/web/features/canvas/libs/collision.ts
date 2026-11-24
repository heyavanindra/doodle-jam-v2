import { Bounds, CanvasElement, Point } from '../types';
import { doBoundsIntersect, getElementBounds } from './bounds';

const BASE_TOLERANCE = 8; // Screen pixels tolerance

/**
 * Calculates squared distance between two points.
 */
function distanceSq(p1: Point, p2: Point): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return dx * dx + dy * dy;
}

/**
 * Calculates perpendicular distance from point p to line segment (v, w).
 */
function distanceToSegmentSq(p: Point, v: Point, w: Point): number {
  const l2 = distanceSq(v, w);
  if (l2 === 0) return distanceSq(p, v);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distanceSq(p, {
    x: v.x + t * (w.x - v.x),
    y: v.y + t * (w.y - v.y),
  });
}

function distanceToSegment(p: Point, v: Point, w: Point): number {
  return Math.sqrt(distanceToSegmentSq(p, v, w));
}

/**
 * Checks if a point is inside a polygon using ray casting algorithm.
 */
function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.x;
    const yi = polygon[i]!.y;
    const xj = polygon[j]!.x;
    const yj = polygon[j]!.y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Hit tests a point against a CanvasElement with zoom-scaled tolerance.
 * Handles both filled shapes (interior hit) and unfilled shapes (border hit).
 */
export function isPointInElement(
  point: Point,
  element: CanvasElement,
  zoom: number
): boolean {
  const tolerance = BASE_TOLERANCE / zoom;
  const isFilled = element.fillStyle !== 'none' && element.fill !== 'transparent';

  switch (element.type) {
    case 'rectangle': {
      const [minX, minY, maxX, maxY] = getElementBounds(element);
      const isInside =
        point.x >= minX - tolerance &&
        point.x <= maxX + tolerance &&
        point.y >= minY - tolerance &&
        point.y <= maxY + tolerance;

      if (!isInside) return false;
      if (isFilled) return true;

      // Unfilled: check proximity to any of the 4 borders
      const nearLeft = Math.abs(point.x - minX) <= tolerance;
      const nearRight = Math.abs(point.x - maxX) <= tolerance;
      const nearTop = Math.abs(point.y - minY) <= tolerance;
      const nearBottom = Math.abs(point.y - maxY) <= tolerance;

      return nearLeft || nearRight || nearTop || nearBottom;
    }

    case 'diamond': {
      const [minX, minY, maxX, maxY] = getElementBounds(element);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const vertices: Point[] = [
        { x: midX, y: minY },
        { x: maxX, y: midY },
        { x: midX, y: maxY },
        { x: minX, y: midY },
      ];

      if (isFilled && isPointInPolygon(point, vertices)) {
        return true;
      }

      // Check distance to any edge
      for (let i = 0; i < 4; i++) {
        const p1 = vertices[i]!;
        const p2 = vertices[(i + 1) % 4]!;
        if (distanceToSegment(point, p1, p2) <= tolerance) {
          return true;
        }
      }
      return false;
    }

    case 'ellipse': {
      const [minX, minY, maxX, maxY] = getElementBounds(element);
      const rx = (maxX - minX) / 2;
      const ry = (maxY - minY) / 2;
      if (rx <= 0 || ry <= 0) return false;

      const cx = minX + rx;
      const cy = minY + ry;

      const normalizedDist =
        Math.pow(point.x - cx, 2) / Math.pow(rx, 2) +
        Math.pow(point.y - cy, 2) / Math.pow(ry, 2);

      if (isFilled) {
        return normalizedDist <= 1.05;
      }

      // Unfilled: check ring between outer and inner ellipse
      const outerRatio =
        Math.pow(point.x - cx, 2) / Math.pow(rx + tolerance, 2) +
        Math.pow(point.y - cy, 2) / Math.pow(ry + tolerance, 2);
      const innerRatio =
        Math.pow(point.x - cx, 2) / Math.pow(Math.max(1, rx - tolerance), 2) +
        Math.pow(point.y - cy, 2) / Math.pow(Math.max(1, ry - tolerance), 2);

      return outerRatio <= 1 && innerRatio >= 1;
    }

    case 'line':
    case 'arrow':
    case 'pencil': {
      if (!element.points || element.points.length < 2) return false;
      const worldPts = element.points.map((pt) => ({
        x: element.x + pt.x,
        y: element.y + pt.y,
      }));

      for (let i = 0; i < worldPts.length - 1; i++) {
        const p1 = worldPts[i]!;
        const p2 = worldPts[i + 1]!;
        if (distanceToSegment(point, p1, p2) <= tolerance + element.strokeWidth / 2) {
          return true;
        }
      }
      return false;
    }

    case 'text': {
      const [minX, minY, maxX, maxY] = getElementBounds(element);
      return (
        point.x >= minX - tolerance &&
        point.x <= maxX + tolerance &&
        point.y >= minY - tolerance &&
        point.y <= maxY + tolerance
      );
    }
  }
}

/**
 * Returns the topmost element hit by the world point, testing in reverse z-order.
 */
export function getElementAtPosition(
  elements: CanvasElement[],
  point: Point,
  zoom: number
): CanvasElement | null {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]!;
    if (isPointInElement(point, el, zoom)) {
      return el;
    }
  }
  return null;
}

/**
 * Returns all elements whose bounds intersect with the selection box.
 */
export function getElementsInBox(
  elements: CanvasElement[],
  boxStart: Point,
  boxEnd: Point
): CanvasElement[] {
  const minX = Math.min(boxStart.x, boxEnd.x);
  const maxX = Math.max(boxStart.x, boxEnd.x);
  const minY = Math.min(boxStart.y, boxEnd.y);
  const maxY = Math.max(boxStart.y, boxEnd.y);
  const selectionBounds: Bounds = [minX, minY, maxX, maxY];

  return elements.filter((el) => {
    const elBounds = getElementBounds(el);
    return doBoundsIntersect(elBounds, selectionBounds);
  });
}
