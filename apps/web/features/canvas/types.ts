/**
 * Shared Canvas domain types, adhering to Interface Segregation Principle.
 */

export interface Point {
  x: number;
  y: number;
}

export type ToolType =
  | 'select'
  | 'hand'
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'pencil'
  | 'text'
  | 'eraser';

export type DrawableTool = Exclude<ToolType, 'select' | 'hand' | 'eraser'>;

export type FillStyle = 'none' | 'solid' | 'hachure' | 'cross-hatch';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type Roughness = 0 | 1 | 2; // 0: architect (straight lines), 1: artist, 2: cartoonist
export type StrokeWidth = 1 | 2 | 4;
export type FontSize = 16 | 20 | 28 | 36;
export type FontFamily = 'Caveat, cursive' | 'sans-serif' | 'monospace';
export type TextAlign = 'left' | 'center' | 'right';

export interface ElementStyle {
  stroke: string;
  fill: string;
  fillStyle: FillStyle;
  strokeWidth: StrokeWidth;
  strokeStyle: StrokeStyle;
  roughness: Roughness;
  roundness: boolean;
  opacity: number;
}

export interface BaseElement extends ElementStyle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  seed: number;
  index: string;
  zIndex?: number;
}

export interface RectangleElement extends BaseElement {
  type: 'rectangle';
}

export interface DiamondElement extends BaseElement {
  type: 'diamond';
}

export interface EllipseElement extends BaseElement {
  type: 'ellipse';
}

export interface LineElement extends BaseElement {
  type: 'line';
  points: Point[];
}

export interface ArrowElement extends BaseElement {
  type: 'arrow';
  points: Point[];
}

export interface PencilElement extends BaseElement {
  type: 'pencil';
  points: Point[];
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize: FontSize;
  fontFamily: FontFamily;
  textAlign: TextAlign;
}

export type CanvasElement =
  | RectangleElement
  | DiamondElement
  | EllipseElement
  | LineElement
  | ArrowElement
  | PencilElement
  | TextElement;

export interface Viewport {
  offsetX: number;
  offsetY: number;
  zoom: number;
}

export type Bounds = [minX: number, minY: number, maxX: number, maxY: number];

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'start' | 'end';
