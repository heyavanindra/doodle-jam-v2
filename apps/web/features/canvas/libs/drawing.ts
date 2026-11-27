import { RoughCanvas } from 'roughjs/bin/canvas';
import { Options } from 'roughjs/bin/core';
import { CanvasDimensions } from './dpi';
import { CanvasElement, Point, Viewport } from '../types';
import { getCommonBounds, getSelectionHandles } from './bounds';

export interface GridTheme {
  backgroundColor: string;
  dotColor: string;
}

export const LIGHT_GRID_THEME: GridTheme = {
  backgroundColor: '#FAF9F6',
  dotColor: 'rgba(0, 0, 0, 0.16)',
};

export const DARK_GRID_THEME: GridTheme = {
  backgroundColor: '#121826',
  dotColor: 'rgba(255, 255, 255, 0.15)',
};

export const BASE_GRID_SIZE = 24; // CSS pixels between dots

/**
 * Draws the infinite background grid.
 *
 * Performance optimizations:
 * - Operates in screen space to avoid fractional pixel blurriness on dots.
 * - Uses modulo offset so calculations are O(width * height / step^2) regardless of viewport position.
 * - Skips drawing dots when zoomed out below readability threshold.
 */
export function drawInfiniteGrid(
  ctx: CanvasRenderingContext2D,
  dimensions: CanvasDimensions,
  viewport: Viewport,
  theme: GridTheme = LIGHT_GRID_THEME,
) {
  const { cssWidth, cssHeight, dpr } = dimensions;

  ctx.save();
  // Reset transform to physical screen space for background & dot rendering
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Clear & paint background
  ctx.fillStyle = theme.backgroundColor;
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  // 2. Compute dynamic grid step in screen pixels
  const scaledGrid = BASE_GRID_SIZE * viewport.zoom;

  // Don't draw dots if they would be too dense and cause moiré artifacts
  if (scaledGrid >= 8) {
    const offsetX = viewport.offsetX % scaledGrid;
    const offsetY = viewport.offsetY % scaledGrid;

    ctx.fillStyle = theme.dotColor;
    const dotRadius = Math.max(0.75, Math.min(2.0, 1.0 * viewport.zoom));

    // Align to pixel boundary
    const startX = offsetX < 0 ? offsetX + scaledGrid : offsetX;
    const startY = offsetY < 0 ? offsetY + scaledGrid : offsetY;

    ctx.beginPath();
    for (let x = startX - scaledGrid; x <= cssWidth + scaledGrid; x += scaledGrid) {
      for (let y = startY - scaledGrid; y <= cssHeight + scaledGrid; y += scaledGrid) {
        ctx.moveTo(x + dotRadius, y);
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Builds RoughJS Options matching an element's style and deterministic seed.
 * Inspired by Excalidraw's ShapeCache / generateRoughOptions pattern.
 */
export function getRoughOptions(element: CanvasElement): Options {
  const options: Options = {
    seed: element.seed || 1,
    stroke: element.stroke,
    strokeWidth: element.strokeWidth,
    roughness: element.roughness,
  };

  if (element.strokeStyle === 'dashed') {
    options.strokeLineDash = [8, 8];
  } else if (element.strokeStyle === 'dotted') {
    options.strokeLineDash = [2, 6];
  }

  if (element.fillStyle !== 'none' && element.fill !== 'transparent') {
    options.fill = element.fill;
    if (element.fillStyle === 'solid') {
      options.fillStyle = 'solid';
    } else if (element.fillStyle === 'hachure') {
      options.fillStyle = 'hachure';
      options.hachureAngle = 60;
      options.hachureGap = 4;
    } else if (element.fillStyle === 'cross-hatch') {
      options.fillStyle = 'cross-hatch';
      options.hachureAngle = 60;
      options.hachureGap = 5;
    }
  }

  return options;
}

/**
 * Draws a hand-drawn arrowhead at the tip of an arrow.
 */
function drawArrowhead(rc: RoughCanvas, p1: Point, p2: Point, options: Options, size = 14) {
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  const leftX = p2.x - size * Math.cos(angle - Math.PI / 6);
  const leftY = p2.y - size * Math.sin(angle - Math.PI / 6);
  const rightX = p2.x - size * Math.cos(angle + Math.PI / 6);
  const rightY = p2.y - size * Math.sin(angle + Math.PI / 6);

  rc.linearPath(
    [
      [leftX, leftY],
      [p2.x, p2.y],
      [rightX, rightY],
    ],
    {
      ...options,
      fillStyle: 'solid',
      strokeWidth: options.strokeWidth || 2,
    },
  );
}

/**
 * Renders a single CanvasElement using Rough.js and standard 2D Canvas APIs.
 */
export function drawElement(
  rc: RoughCanvas,
  ctx: CanvasRenderingContext2D,
  element: CanvasElement,
) {
  ctx.save();
  ctx.globalAlpha = element.opacity;
  const options = getRoughOptions(element);

  switch (element.type) {
    case 'rectangle': {
      if (element.roundness) {
        const r = Math.min(16, Math.min(element.width, element.height) / 4);
        const w = element.width;
        const h = element.height;
        const x = element.x;
        const y = element.y;
        const path = `M ${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y}, ${x + w} ${y + r} L ${x + w} ${y + h - r} Q ${x + w} ${y + h}, ${x + w - r} ${y + h} L ${x + r} ${y + h} Q ${x} ${y + h}, ${x} ${y + h - r} L ${x} ${y + r} Q ${x} ${y}, ${x + r} ${y}`;
        rc.path(path, options);
      } else {
        rc.rectangle(element.x, element.y, element.width, element.height, options);
      }
      break;
    }

    case 'diamond': {
      const w = element.width;
      const h = element.height;
      const x = element.x;
      const y = element.y;
      rc.polygon(
        [
          [x + w / 2, y],
          [x + w, y + h / 2],
          [x + w / 2, y + h],
          [x, y + h / 2],
        ],
        options,
      );
      break;
    }

    case 'ellipse': {
      rc.ellipse(
        element.x + element.width / 2,
        element.y + element.height / 2,
        element.width,
        element.height,
        options,
      );
      break;
    }

    case 'line': {
      if (element.points && element.points.length >= 2) {
        const pts: [number, number][] = element.points.map((p) => [
          element.x + p.x,
          element.y + p.y,
        ]);
        rc.linearPath(pts, options);
      }
      break;
    }

    case 'arrow': {
      if (element.points && element.points.length >= 2) {
        const pts: [number, number][] = element.points.map((p) => [
          element.x + p.x,
          element.y + p.y,
        ]);
        rc.linearPath(pts, options);

        const pLast = pts[pts.length - 1]!;
        const pPrev = pts[pts.length - 2]!;
        drawArrowhead(
          rc,
          { x: pPrev[0], y: pPrev[1] },
          { x: pLast[0], y: pLast[1] },
          options,
          Math.max(12, element.strokeWidth * 6),
        );
      }
      break;
    }

    case 'pencil': {
      if (element.points && element.points.length > 0) {
        const pts: [number, number][] = element.points.map((p) => [
          element.x + p.x,
          element.y + p.y,
        ]);
        if (pts.length === 1) {
          rc.circle(pts[0]![0], pts[0]![1], element.strokeWidth, options);
        } else {
          rc.curve(pts, options);
        }
      }
      break;
    }

    case 'text': {
      ctx.font = `${element.fontSize}px ${element.fontFamily}`;
      ctx.fillStyle = element.stroke;
      ctx.textAlign = element.textAlign;
      ctx.textBaseline = 'top';

      const lines = (element.text || '').split('\n');
      const lineHeight = element.fontSize * 1.35;

      let drawX = element.x;
      if (element.textAlign === 'center') {
        drawX = element.x + element.width / 2;
      } else if (element.textAlign === 'right') {
        drawX = element.x + element.width;
      }

      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i]!, drawX, element.y + i * lineHeight);
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws all scene elements in order.
 */
export function drawSceneElements(
  rc: RoughCanvas,
  ctx: CanvasRenderingContext2D,
  elements: CanvasElement[],
) {
  for (const element of elements) {
    drawElement(rc, ctx, element);
  }
}

/**
 * Draws selection bounding box and all 8 resize handles around selected elements in world space.
 * Follows DoodleJam's architectural high-contrast sketchbook style.
 */
export function drawSelection(
  ctx: CanvasRenderingContext2D,
  selectedElements: CanvasElement[],
  zoom: number,
  selectionColor = '#000000',
) {
  if (selectedElements.length === 0) return;

  const isSingleLinear =
    selectedElements.length === 1 &&
    (selectedElements[0]?.type === 'line' || selectedElements[0]?.type === 'arrow') &&
    selectedElements[0]?.points?.length === 2;

  ctx.save();

  if (isSingleLinear) {
    // Render dedicated circular vertex handles for single line or arrow endpoints
    const handles = getSelectionHandles(selectedElements, zoom);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2 / zoom;

    for (const handle of Object.values(handles)) {
      if (!handle) continue;
      const radius = handle.size / 2 + 1 / zoom;
      ctx.beginPath();
      ctx.arc(handle.x, handle.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  const bounds = getCommonBounds(selectedElements);
  if (!bounds) {
    ctx.restore();
    return;
  }

  const [minX, minY, maxX, maxY] = bounds;
  const padding = 6 / zoom;
  const x = minX - padding;
  const y = minY - padding;
  const w = maxX - minX + padding * 2;
  const h = maxY - minY + padding * 2;

  ctx.strokeStyle = selectionColor;
  ctx.lineWidth = 1.8 / zoom;
  ctx.setLineDash([5 / zoom, 4 / zoom]);
  ctx.strokeRect(x, y, w, h);

  // Render active Resize Handles (adaptive: hides sides on small shapes)
  const handles = getSelectionHandles(selectedElements, zoom);
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2 / zoom;

  for (const handle of Object.values(handles)) {
    if (!handle) continue;
    const half = handle.size / 2;
    ctx.beginPath();
    ctx.rect(handle.x - half, handle.y - half, handle.size, handle.size);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a marquee selection box in world space using DoodleJam brand green tint.
 */
export function drawMarquee(
  ctx: CanvasRenderingContext2D,
  start: Point,
  current: Point,
  zoom: number,
  fillColor = 'rgba(5, 225, 122, 0.16)',
  strokeColor = '#000000',
) {
  const x = Math.min(start.x, current.x);
  const y = Math.min(start.y, current.y);
  const w = Math.abs(current.x - start.x);
  const h = Math.abs(current.y - start.y);

  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6 / zoom;
  ctx.setLineDash([4 / zoom, 4 / zoom]);

  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}
