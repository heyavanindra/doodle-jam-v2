import { CanvasElement, DrawableTool, ElementStyle, Point } from '../types';

export const DEFAULT_ELEMENT_STYLE: ElementStyle = {
  stroke: '#000000',
  fill: 'transparent',
  fillStyle: 'none',
  strokeWidth: 2,
  strokeStyle: 'solid',
  roughness: 1,
  roundness: true,
  opacity: 1,
};

/**
 * Creates a deep copy of a CanvasElement, duplicating points arrays cleanly.
 */
export function cloneElement(el: CanvasElement): CanvasElement {
  if ('points' in el && el.points) {
    return {
      ...el,
      points: el.points.map((p) => ({ ...p })),
    } as CanvasElement;
  }
  return { ...el };
}

/**
 * Creates a brand new element at the starting world coordinates.
 */
export function createElement(
  type: DrawableTool,
  startPoint: Point,
  style: ElementStyle = DEFAULT_ELEMENT_STYLE,
  zIndex = 0,
): CanvasElement {
  const seed = Math.floor(Math.random() * 2147483647);
  const id = crypto.randomUUID();

  switch (type) {
    case 'rectangle':
    case 'diamond':
    case 'ellipse':
      return {
        id,
        type,
        x: startPoint.x,
        y: startPoint.y,
        width: 1,
        height: 1,
        seed,
        zIndex,
        ...style,
      };

    case 'line':
    case 'arrow':
      return {
        id,
        type,
        x: startPoint.x,
        y: startPoint.y,
        width: 1,
        height: 1,
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        seed,
        zIndex,
        ...style,
      };

    case 'pencil':
      return {
        id,
        type: 'pencil',
        x: startPoint.x,
        y: startPoint.y,
        width: 1,
        height: 1,
        points: [{ x: 0, y: 0 }],
        seed,
        zIndex,
        ...style,
      };

    case 'text':
      return {
        id,
        type: 'text',
        x: startPoint.x,
        y: startPoint.y,
        width: 120,
        height: 30,
        text: '',
        fontSize: 20,
        fontFamily: 'Caveat, cursive',
        textAlign: 'left',
        seed,
        zIndex,
        ...style,
      };
  }
}

/**
 * Pure function that updates an element in progress based on current pointer position.
 */
export function updateDrawingElement(
  element: CanvasElement,
  startPoint: Point,
  currentPoint: Point,
  shiftKey: boolean,
): CanvasElement {
  switch (element.type) {
    case 'rectangle':
    case 'diamond':
    case 'ellipse': {
      let width = Math.abs(currentPoint.x - startPoint.x);
      let height = Math.abs(currentPoint.y - startPoint.y);

      if (shiftKey) {
        const side = Math.max(width, height);
        width = side;
        height = side;
      }

      const x = Math.min(startPoint.x, currentPoint.x);
      const y = Math.min(startPoint.y, currentPoint.y);

      return {
        ...element,
        x,
        y,
        width: Math.max(2, width),
        height: Math.max(2, height),
      };
    }

    case 'line':
    case 'arrow': {
      const dx = currentPoint.x - startPoint.x;
      const dy = currentPoint.y - startPoint.y;

      return {
        ...element,
        points: [
          { x: 0, y: 0 },
          { x: dx, y: dy },
        ],
      };
    }

    case 'pencil': {
      const dx = currentPoint.x - element.x;
      const dy = currentPoint.y - element.y;

      return {
        ...element,
        points: [...element.points, { x: dx, y: dy }],
      };
    }

    case 'text':
      return element;
  }
}
