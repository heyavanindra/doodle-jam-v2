import { Bounds, CanvasElement, FontSize, Point, ResizeHandle } from '../types';

/**
 * Translates an element's world coordinates by (dx, dy).
 */
export function moveElement(element: CanvasElement, dx: number, dy: number): CanvasElement {
  return {
    ...element,
    x: element.x + dx,
    y: element.y + dy,
  };
}

/**
 * Pure function that translates all selected elements by (dx, dy).
 */
export function moveElements(
  elements: CanvasElement[],
  selectedIds: string[],
  dx: number,
  dy: number,
): CanvasElement[] {
  if (dx === 0 && dy === 0) return elements;
  const set = new Set(selectedIds);
  return elements.map((el) => (set.has(el.id) ? moveElement(el, dx, dy) : el));
}

/**
 * Directly repositions the start or end vertex of a 2-point line or arrow (Excalidraw standard).
 */
export function resizeLinearEndpoint(
  element: CanvasElement,
  endpoint: 'start' | 'end',
  currentWorldPoint: Point,
): CanvasElement {
  if (element.type !== 'line' && element.type !== 'arrow') return element;
  const points = element.points ?? [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ];
  const p0 = points[0] ?? { x: 0, y: 0 };
  const p1 = points[1] ?? { x: 0, y: 0 };

  if (endpoint === 'start') {
    // Moving start point:
    // The absolute world coordinate of the end point remains anchored
    const endWorldX = element.x + p1.x;
    const endWorldY = element.y + p1.y;

    const newX = currentWorldPoint.x;
    const newY = currentWorldPoint.y;

    // Vector from new start point to anchored end point
    const newP1 = {
      x: endWorldX - newX,
      y: endWorldY - newY,
    };

    const width = Math.max(1, Math.abs(newP1.x));
    const height = Math.max(1, Math.abs(newP1.y));

    return {
      ...element,
      x: newX,
      y: newY,
      width,
      height,
      points: [{ x: 0, y: 0 }, newP1],
    };
  } else {
    // Moving end point:
    // Start point (element.x, element.y) remains anchored
    const newP1 = {
      x: currentWorldPoint.x - element.x,
      y: currentWorldPoint.y - element.y,
    };

    const width = Math.max(1, Math.abs(newP1.x));
    const height = Math.max(1, Math.abs(newP1.y));

    return {
      ...element,
      width,
      height,
      points: [{ x: 0, y: 0 }, newP1],
    };
  }
}

export interface ResizeOptions {
  keepAspectRatio?: boolean;
  fromCenter?: boolean;
}

/**
 * Resizes an element relative to an active transform handle based on its original snapshot.
 *
 * Implements Excalidraw-grade transform mechanics:
 * - Pure calculation from original snapshot (`origElement`), preventing frame-over-frame drift.
 * - Symmetrical expansion from center when `fromCenter` (Alt key) is active.
 * - Aspect ratio constraint locking when `keepAspectRatio` (Shift key) is active.
 * - Smooth axis-crossing flipping (mirrors dimensions and point sets without jumping).
 * - Proportional text font size scaling on corner handles.
 * - True point coordinate rescaling for freehand pencil strokes.
 */
export function resizeElement(
  origElement: CanvasElement,
  handle: ResizeHandle,
  currentPoint: Point,
  startPoint: Point,
  initialBounds: Bounds,
  options: ResizeOptions = {},
): CanvasElement {
  // Defensive check: guard against undefined/null/invalid initialBounds
  if (!initialBounds || !Array.isArray(initialBounds) || initialBounds.length < 4) {
    return origElement;
  }

  const { keepAspectRatio = false, fromCenter = false } = options;

  const [origMinX, origMinY, origMaxX, origMaxY] = initialBounds;
  let origW = origMaxX - origMinX;
  let origH = origMaxY - origMinY;
  if (origW === 0) origW = 1;
  if (origH === 0) origH = 1;

  let dx = currentPoint.x - startPoint.x;
  let dy = currentPoint.y - startPoint.y;

  let newMinX = origMinX;
  let newMaxX = origMaxX;
  let newMinY = origMinY;
  let newMaxY = origMaxY;

  // 1. Symmetrical resize from center (Alt key)
  if (fromCenter) {
    const cx = (origMinX + origMaxX) / 2;
    const cy = (origMinY + origMaxY) / 2;

    if (handle.includes('e')) {
      newMaxX = origMaxX + dx;
      newMinX = origMinX - dx;
    } else if (handle.includes('w')) {
      newMinX = origMinX + dx;
      newMaxX = origMaxX - dx;
    }

    if (handle.includes('s')) {
      newMaxY = origMaxY + dy;
      newMinY = origMinY - dy;
    } else if (handle.includes('n')) {
      newMinY = origMinY + dy;
      newMaxY = origMaxY - dy;
    }
  } else {
    // Standard directional resize
    if (handle.includes('e')) newMaxX += dx;
    if (handle.includes('s')) newMaxY += dy;
    if (handle.includes('w')) newMinX += dx;
    if (handle.includes('n')) newMinY += dy;
  }

  // 2. Aspect Ratio Constraint (Shift key held)
  if (keepAspectRatio) {
    const origRatio = origW / origH;
    const currentW = newMaxX - newMinX;
    const currentH = newMaxY - newMinY;

    if (handle.length === 2) {
      // Corner handles: 'nw', 'ne', 'sw', 'se'
      const signX = currentW >= 0 ? 1 : -1;
      const signY = currentH >= 0 ? 1 : -1;
      const absW = Math.abs(currentW);
      const absH = Math.abs(currentH);

      let targetW = absW;
      let targetH = absW / origRatio;
      if (absH > targetH) {
        targetH = absH;
        targetW = absH * origRatio;
      }

      if (handle === 'se') {
        newMaxX = newMinX + targetW * signX;
        newMaxY = newMinY + targetH * signY;
      } else if (handle === 'sw') {
        newMinX = newMaxX - targetW * signX;
        newMaxY = newMinY + targetH * signY;
      } else if (handle === 'ne') {
        newMaxX = newMinX + targetW * signX;
        newMinY = newMaxY - targetH * signY;
      } else if (handle === 'nw') {
        newMinX = newMaxX - targetW * signX;
        newMinY = newMaxY - targetH * signY;
      }
    } else if (handle === 'e' || handle === 'w') {
      const targetH = Math.abs(currentW) / origRatio;
      const midY = (origMinY + origMaxY) / 2;
      newMinY = midY - targetH / 2;
      newMaxY = midY + targetH / 2;
    } else if (handle === 'n' || handle === 's') {
      const targetW = Math.abs(currentH) * origRatio;
      const midX = (origMinX + origMaxX) / 2;
      newMinX = midX - targetW / 2;
      newMaxX = midX + targetW / 2;
    }
  }

  const isFlippedX = newMaxX < newMinX;
  const isFlippedY = newMaxY < newMinY;

  const boxX = Math.min(newMinX, newMaxX);
  const boxY = Math.min(newMinY, newMaxY);
  const boxW = Math.max(5, Math.abs(newMaxX - newMinX));
  const boxH = Math.max(5, Math.abs(newMaxY - newMinY));

  // Determine element's relative normalized bounds within original common bounds
  const relX = (origElement.x - origMinX) / origW;
  const relY = (origElement.y - origMinY) / origH;
  const relW = origElement.width / origW;
  const relH = origElement.height / origH;

  const finalX = isFlippedX ? boxX + (1 - relX - relW) * boxW : boxX + relX * boxW;
  const finalY = isFlippedY ? boxY + (1 - relY - relH) * boxH : boxY + relY * boxH;
  const finalW = Math.max(5, relW * boxW);
  const finalH = Math.max(5, relH * boxH);

  // 3. Text element: scale font size proportionally on corner handle resize
  if (origElement.type === 'text') {
    let fontSize = origElement.fontSize;
    if (handle.length === 2) {
      const scale = finalW / Math.max(1, origElement.width);
      const scaledSize = Math.round(origElement.fontSize * scale);
      // Clamp to supported font sizes
      if (scaledSize <= 18) fontSize = 16;
      else if (scaledSize <= 24) fontSize = 20;
      else if (scaledSize <= 32) fontSize = 28;
      else fontSize = 36;
    }
    return {
      ...origElement,
      x: finalX,
      y: finalY,
      width: finalW,
      height: finalH,
      fontSize,
    };
  }

  // 4. Linear and freehand pencil shapes: scale internal point offsets with true bounds
  if (
    origElement.type === 'line' ||
    origElement.type === 'arrow' ||
    origElement.type === 'pencil'
  ) {
    const xs = (origElement.points || []).map((pt) => pt.x);
    const ys = (origElement.points || []).map((pt) => pt.y);
    const origPtsW = Math.max(
      1,
      xs.length > 0 ? Math.max(...xs) - Math.min(...xs) : origElement.width,
    );
    const origPtsH = Math.max(
      1,
      ys.length > 0 ? Math.max(...ys) - Math.min(...ys) : origElement.height,
    );

    const scaleX = finalW / origPtsW;
    const scaleY = finalH / origPtsH;

    const scaledPoints = (origElement.points || []).map((pt) => ({
      x: isFlippedX ? finalW - pt.x * scaleX : pt.x * scaleX,
      y: isFlippedY ? finalH - pt.y * scaleY : pt.y * scaleY,
    }));

    return {
      ...origElement,
      x: finalX,
      y: finalY,
      width: finalW,
      height: finalH,
      points: scaledPoints,
    };
  }

  // 5. Standard 2D shapes: rectangle, diamond, ellipse
  return {
    ...origElement,
    x: finalX,
    y: finalY,
    width: finalW,
    height: finalH,
  };
}
