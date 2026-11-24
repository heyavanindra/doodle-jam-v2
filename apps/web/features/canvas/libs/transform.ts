import { Bounds, CanvasElement, Point, ResizeHandle } from '../types';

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
 * Resizes an element relative to an active transform handle based on its original snapshot.
 *
 * Implements Excalidraw-grade transform mechanics:
 * - Pure calculation from original element snapshot (`origElement`), preventing frame-over-frame compounding drift.
 * - Defensive validation of `initialBounds` against null/undefined.
 * - Support for all 8 directional handles (corners + midpoints).
 * - Aspect ratio constraint locking when Shift key is pressed.
 * - Multi-element relative positioning within common bounding box.
 * - Graceful flipping across axes when dragging across opposite side.
 * - Proportional point scaling for linear (line, arrow) and freehand (pencil) paths.
 */
export function resizeElement(
  origElement: CanvasElement,
  handle: ResizeHandle,
  currentPoint: Point,
  startPoint: Point,
  initialBounds: Bounds,
  keepAspectRatio = false,
): CanvasElement {
  // Defensive check: guard against undefined/null/invalid initialBounds
  if (!initialBounds || !Array.isArray(initialBounds) || initialBounds.length < 4) {
    return origElement;
  }

  const [origMinX, origMinY, origMaxX, origMaxY] = initialBounds;
  let origW = origMaxX - origMinX;
  let origH = origMaxY - origMinY;
  if (origW === 0) origW = 1;
  if (origH === 0) origH = 1;

  const dx = currentPoint.x - startPoint.x;
  const dy = currentPoint.y - startPoint.y;

  let newMinX = origMinX;
  let newMaxX = origMaxX;
  let newMinY = origMinY;
  let newMaxY = origMaxY;

  // Apply delta according to handle direction
  if (handle.includes('e')) newMaxX += dx;
  if (handle.includes('s')) newMaxY += dy;
  if (handle.includes('w')) newMinX += dx;
  if (handle.includes('n')) newMinY += dy;

  // Aspect Ratio Constraint (Shift key held on handles)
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

  // Linear and freehand pencil shapes: scale internal point offsets
  if (
    origElement.type === 'line' ||
    origElement.type === 'arrow' ||
    origElement.type === 'pencil'
  ) {
    const origElemW = Math.max(1, origElement.width);
    const origElemH = Math.max(1, origElement.height);
    const scaleX = finalW / origElemW;
    const scaleY = finalH / origElemH;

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

  return {
    ...origElement,
    x: finalX,
    y: finalY,
    width: finalW,
    height: finalH,
  };
}
