'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import rough from 'roughjs';
import {
  Viewport,
  Point,
  CanvasElement,
  ToolType,
  DrawableTool,
  ResizeHandle,
  Bounds,
  ElementStyle,
} from '../types';
import { applyViewportTransform, clampZoom, screenToWorld, zoomAtPoint } from '../libs/camera';
import { useCanvasDpi } from '../hooks/use-canvas-dpi';
import { throttleRAF } from '../libs/scheduler';
import {
  DARK_GRID_THEME,
  drawElement,
  drawInfiniteGrid,
  drawMarquee,
  drawSceneElements,
  drawSelection,
  LIGHT_GRID_THEME,
} from '../libs/drawing';
import {
  cloneElement,
  createElement,
  DEFAULT_ELEMENT_STYLE,
  updateDrawingElement,
} from '../libs/elements';
import {
  bringForward,
  bringToFront,
  generateNKeysBetween,
  normalizeFractionalIndices,
  sendBackward,
  sendToBack,
} from '../libs/fractional-indexing';
import { getElementAtPosition, getElementsInBox } from '../libs/collision';
import { moveElements, resizeElement, resizeLinearEndpoint } from '../libs/transform';
import { getCommonBounds, getCursorForHandle, getResizeHandleAtPoint } from '../libs/bounds';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { Toolbar } from './toolbar';
import { StylePanel } from './style-panel';
import { CanvasNav } from './canvas-nav';

interface CanvasProps {
  roomSlug?: string;
  theme?: 'light' | 'dark';
}

type CanvasMode = 'idle' | 'drawing' | 'moving' | 'resizing' | 'boxSelecting' | 'panning';

export default function Canvas({ roomSlug, theme = 'light' }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Active Tool & Mode state
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [mode, setMode] = useState<CanvasMode>('idle');

  // Element Styling state (mirrors selection or sets default for new elements)
  const [activeStyle, setActiveStyle] = useState<ElementStyle>(DEFAULT_ELEMENT_STYLE);

  // Viewport state: offsets (in CSS pixels) and zoom scale factor
  const [viewport, setViewport] = useState<Viewport>({
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
  });

  // Scene Elements & Selection
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Keep activeStyle synchronized when a single element is selected
  useEffect(() => {
    if (selectedIds.length === 1) {
      const selected = elements.find((el) => el.id === selectedIds[0]);
      if (selected) {
        setActiveStyle({
          stroke: selected.stroke,
          fill: selected.fill,
          fillStyle: selected.fillStyle,
          strokeWidth: selected.strokeWidth,
          strokeStyle: selected.strokeStyle,
          roughness: selected.roughness,
          roundness: selected.roundness,
          opacity: selected.opacity,
        });
      }
    }
  }, [selectedIds, elements]);

  // Resize Handle state
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<ResizeHandle | null>(null);
  const initialResizeBoundsRef = useRef<Bounds | null>(null);
  const originalElementsMapRef = useRef<Map<string, CanvasElement>>(new Map());

  // In-progress interactions
  const [drawingElement, setDrawingElement] = useState<CanvasElement | null>(null);
  const [selectionBox, setSelectionBox] = useState<{ start: Point; current: Point } | null>(null);

  // Drag tracking refs
  const dragStartPointRef = useRef<Point | null>(null);
  const lastWorldPointRef = useRef<Point | null>(null);
  const lastScreenPointRef = useRef<Point | null>(null);
  const isSpacePressedRef = useRef(false);

  // High-DPI hook: synchronizes backing store buffer and observes Resize + DPR changes
  const dimensions = useCanvasDpi({
    containerRef,
    canvasRef,
  });

  // Core Render Function: Paints infinite grid + elements + selection overlays
  const renderScene = useCallback(
    (
      currentViewport: Viewport,
      currentElements: CanvasElement[],
      currentDrawing: CanvasElement | null,
      currentSelectedIds: string[],
      currentSelectionBox: { start: Point; current: Point } | null,
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const activeTheme = theme === 'dark' ? DARK_GRID_THEME : LIGHT_GRID_THEME;

      // 1. Draw Infinite Grid in screen space
      drawInfiniteGrid(ctx, dimensions, currentViewport, activeTheme);

      // 2. Apply Viewport & Camera Transform for World Space elements
      ctx.save();
      applyViewportTransform(ctx, currentViewport, dimensions.dpr);

      // 3. Initialize Rough.js canvas
      const rc = rough.canvas(canvas);

      // 4. Render committed scene elements
      drawSceneElements(rc, ctx, currentElements);

      // 5. Render in-progress drawing shape
      if (currentDrawing) {
        drawElement(rc, ctx, currentDrawing);
      }

      // 6. Render Selection Bounding Box & 8 Resize Handles
      const selectedElements = currentElements.filter((el) => currentSelectedIds.includes(el.id));
      drawSelection(ctx, selectedElements, currentViewport.zoom);

      // 7. Render Marquee Box Selection
      if (currentSelectionBox) {
        drawMarquee(
          ctx,
          currentSelectionBox.start,
          currentSelectionBox.current,
          currentViewport.zoom,
        );
      }

      ctx.restore();
    },
    [dimensions, theme],
  );

  // RAF Scheduler: Throttles repaints to match display refresh rate (vsync)
  const scheduledRenderRef =
    useRef<
      ReturnType<
        typeof throttleRAF<
          [
            Viewport,
            CanvasElement[],
            CanvasElement | null,
            string[],
            { start: Point; current: Point } | null,
          ]
        >
      >
    >(null);

  useEffect(() => {
    scheduledRenderRef.current = throttleRAF((vp, els, drawing, selIds, selBox) => {
      renderScene(vp, els, drawing, selIds, selBox);
    });

    return () => {
      scheduledRenderRef.current?.cancel();
    };
  }, [renderScene]);

  // Request render whenever any visual state changes
  useEffect(() => {
    if (scheduledRenderRef.current) {
      scheduledRenderRef.current(viewport, elements, drawingElement, selectedIds, selectionBox);
    }
  }, [viewport, elements, drawingElement, selectedIds, selectionBox, dimensions]);

  // Pointer Down: Determine interaction mode (Pan, Resize, Move, Select, or Draw)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenPoint: Point = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const worldPoint = screenToWorld(screenPoint, viewport);

    dragStartPointRef.current = worldPoint;
    lastWorldPointRef.current = worldPoint;
    lastScreenPointRef.current = screenPoint;

    // Middle-click, Spacebar, or Hand tool -> Pan
    if (e.button === 1 || isSpacePressedRef.current || activeTool === 'hand') {
      e.preventDefault();
      setMode('panning');
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    // Left click on an active resize handle takes precedence regardless of active tool
    if (e.button === 0 && selectedIds.length > 0) {
      const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
      const hitHandle = getResizeHandleAtPoint(worldPoint, selectedElements, viewport.zoom);

      if (hitHandle) {
        setMode('resizing');
        setActiveHandle(hitHandle);
        const commonBounds = getCommonBounds(selectedElements);
        if (commonBounds) {
          initialResizeBoundsRef.current = [...commonBounds];
        }
        originalElementsMapRef.current = new Map(
          selectedElements.map((el) => [el.id, cloneElement(el)]),
        );
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
    }

    // Left click with Selection tool
    if (e.button === 0 && activeTool === 'select') {
      // Hit test individual elements
      const hitElement = getElementAtPosition(elements, worldPoint, viewport.zoom);

      if (hitElement) {
        if (e.shiftKey) {
          // Toggle selection
          setSelectedIds((prev) =>
            prev.includes(hitElement.id)
              ? prev.filter((id) => id !== hitElement.id)
              : [...prev, hitElement.id],
          );
        } else {
          // If not already selected, select only this element
          if (!selectedIds.includes(hitElement.id)) {
            setSelectedIds([hitElement.id]);
          }
        }
        setMode('moving');
      } else {
        // Clicked empty space -> start marquee box selection
        if (!e.shiftKey) {
          setSelectedIds([]);
        }
        setMode('boxSelecting');
        setSelectionBox({ start: worldPoint, current: worldPoint });
      }

      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    // Left click with a drawable shape tool
    if (e.button === 0 && activeTool !== 'select' && activeTool !== 'eraser') {
      setMode('drawing');

      const lastElement = elements[elements.length - 1];
      const newElement = createElement(
        activeTool as DrawableTool,
        worldPoint,
        activeStyle,
        lastElement?.index ?? null,
      );

      setDrawingElement(newElement);
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  // Pointer Move: Update pan, resize, move, marquee, or drawing shape
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenPoint: Point = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const worldPoint = screenToWorld(screenPoint, viewport);

    // 1. Handle Panning
    if (mode === 'panning' && lastScreenPointRef.current) {
      const dx = screenPoint.x - lastScreenPointRef.current.x;
      const dy = screenPoint.y - lastScreenPointRef.current.y;
      lastScreenPointRef.current = screenPoint;

      setViewport((prev) => ({
        ...prev,
        offsetX: prev.offsetX + dx,
        offsetY: prev.offsetY + dy,
      }));
      return;
    }

    // 2. Handle Resizing (Endpoints for linear elements, or Bounding-Box with Shift/Alt modifiers)
    if (mode === 'resizing' && activeHandle && dragStartPointRef.current) {
      const origMap = originalElementsMapRef.current;
      const currentHandle = activeHandle;

      if (currentHandle === 'start' || currentHandle === 'end') {
        setElements((prev) =>
          prev.map((el) => {
            if (selectedIds.includes(el.id)) {
              const origElement = origMap.get(el.id) ?? el;
              return resizeLinearEndpoint(origElement, currentHandle, worldPoint);
            }
            return el;
          }),
        );
        return;
      }

      if (initialResizeBoundsRef.current) {
        const origBounds = initialResizeBoundsRef.current;
        const startPoint = dragStartPointRef.current;
        const keepAspectRatio = e.shiftKey;
        const fromCenter = e.altKey;

        setElements((prev) =>
          prev.map((el) => {
            if (selectedIds.includes(el.id)) {
              const origElement = origMap.get(el.id) ?? el;
              return resizeElement(origElement, currentHandle, worldPoint, startPoint, origBounds, {
                keepAspectRatio,
                fromCenter,
              });
            }
            return el;
          }),
        );
        return;
      }
    }

    // 3. Handle Moving Selected Elements
    if (mode === 'moving' && lastWorldPointRef.current) {
      const dx = worldPoint.x - lastWorldPointRef.current.x;
      const dy = worldPoint.y - lastWorldPointRef.current.y;
      lastWorldPointRef.current = worldPoint;

      setElements((prev) => moveElements(prev, selectedIds, dx, dy));
      return;
    }

    // 4. Handle Marquee Box Selection
    if (mode === 'boxSelecting' && selectionBox) {
      setSelectionBox({ ...selectionBox, current: worldPoint });
      const insideElements = getElementsInBox(elements, selectionBox.start, worldPoint);
      setSelectedIds(insideElements.map((el) => el.id));
      return;
    }

    // 5. Handle Shape Drawing
    if (mode === 'drawing' && drawingElement && dragStartPointRef.current) {
      const updated = updateDrawingElement(
        drawingElement,
        dragStartPointRef.current,
        worldPoint,
        e.shiftKey,
      );
      setDrawingElement(updated);
      return;
    }

    // 6. Idle Hover Check: Update hovered resize handle for dynamic cursor icon
    if (mode === 'idle' && selectedIds.length > 0) {
      const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
      const hitHandle = getResizeHandleAtPoint(worldPoint, selectedElements, viewport.zoom);
      setHoveredHandle(hitHandle);
    } else if (mode === 'idle') {
      setHoveredHandle(null);
    }
  };

  // Pointer Up: Commit state and reset interaction mode
  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'drawing' && drawingElement) {
      setElements((prev) => [...prev, drawingElement]);
      // Auto-select newly created element and switch to select tool (Excalidraw standard)
      setSelectedIds([drawingElement.id]);
      setActiveTool('select');
      setDrawingElement(null);
    }

    if (mode === 'resizing') {
      originalElementsMapRef.current.clear();
      initialResizeBoundsRef.current = null;
      setActiveHandle(null);
    }

    setMode('idle');
    setSelectionBox(null);
    dragStartPointRef.current = null;
    lastWorldPointRef.current = null;
    lastScreenPointRef.current = null;

    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  // Wheel event: Trackpad two-finger pan or Ctrl/Cmd pinch-to-zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenAnchor: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    if (e.ctrlKey || e.metaKey) {
      // Zoom centered at cursor
      const zoomFactor = Math.pow(0.995, e.deltaY);
      const nextZoom = clampZoom(viewport.zoom * zoomFactor);
      setViewport((prev) => zoomAtPoint(nextZoom, screenAnchor, prev));
    } else {
      // Pan
      setViewport((prev) => ({
        ...prev,
        offsetX: prev.offsetX - e.deltaX,
        offsetY: prev.offsetY - e.deltaY,
      }));
    }
  };

  // Style change handler (updates active style & selected shapes)
  const handleStyleChange = (updates: Partial<ElementStyle>) => {
    setActiveStyle((prev) => ({ ...prev, ...updates }));

    if (selectedIds.length > 0) {
      setElements((prev) =>
        prev.map((el) => (selectedIds.includes(el.id) ? { ...el, ...updates } : el)),
      );
    }
  };

  // Layer ordering & actions
  const handleBringToFront = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => bringToFront(prev, selectedIds));
  };

  const handleSendToBack = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => sendToBack(prev, selectedIds));
  };

  const handleBringForward = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => bringForward(prev, selectedIds));
  };

  const handleSendBackward = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => sendBackward(prev, selectedIds));
  };

  const handleDuplicate = () => {
    if (selectedIds.length === 0) return;
    const selected = elements.filter((el) => selectedIds.includes(el.id));
    const lastEl = elements[elements.length - 1];
    const newKeys = generateNKeysBetween(lastEl?.index ?? null, null, selected.length);
    const newCopies: CanvasElement[] = selected.map((el, idx) => ({
      ...el,
      id: crypto.randomUUID(),
      x: el.x + 20,
      y: el.y + 20,
      seed: Math.floor(Math.random() * 2147483647),
      index: newKeys[idx] ?? el.index,
    }));
    setElements((prev) => [...prev, ...newCopies]);
    setSelectedIds(newCopies.map((el) => el.id));
  };

  const handleDelete = () => {
    if (selectedIds.length === 0) return;
    setElements((prev) => prev.filter((el) => !selectedIds.includes(el.id)));
    setSelectedIds([]);
  };

  // Keyboard Shortcuts: Tool switching, spacebar pan, select-all, delete, duplicate, escape, layers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        isSpacePressedRef.current = true;
      }

      if (!e.ctrlKey && !e.metaKey) {
        if (e.key === 'v' || e.key === 'V' || e.key === '0') setActiveTool('select');
        if (e.key === 'h' || e.key === 'H') setActiveTool('hand');
        if (e.key === 'r' || e.key === 'R' || e.key === '1') setActiveTool('rectangle');
        if (e.key === 'd' || e.key === 'D' || e.key === '2') setActiveTool('diamond');
        if (e.key === 'o' || e.key === 'O' || e.key === '3') setActiveTool('ellipse');
        if (e.key === 'a' || e.key === 'A' || e.key === '4') setActiveTool('arrow');
        if (e.key === 'l' || e.key === 'L' || e.key === '5') setActiveTool('line');
        if (e.key === 'p' || e.key === 'P' || e.key === '6') setActiveTool('pencil');

        // Delete selected elements
        if (e.key === 'Backspace' || e.key === 'Delete') {
          handleDelete();
        }

        // Escape: clear selection or reset tool
        if (e.key === 'Escape') {
          if (selectedIds.length > 0) {
            setSelectedIds([]);
          } else {
            setActiveTool('select');
          }
        }
      }

      // Ctrl/Cmd + A: Select all
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setSelectedIds(elements.map((el) => el.id));
      }

      // Ctrl/Cmd + D: Duplicate
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        handleDuplicate();
      }

      // Layer shortcuts:
      // Ctrl/Cmd + ] : Bring Forward
      // Ctrl/Cmd + [ : Send Backward
      // Ctrl/Cmd + Shift + ] (or Alt + ]) : Bring to Front
      // Ctrl/Cmd + Shift + [ (or Alt + [) : Send to Back
      if ((e.ctrlKey || e.metaKey) && (e.key === ']' || e.key === '[')) {
        e.preventDefault();
        if (e.key === ']') {
          if (e.shiftKey || e.altKey) {
            handleBringToFront();
          } else {
            handleBringForward();
          }
        } else if (e.key === '[') {
          if (e.shiftKey || e.altKey) {
            handleSendToBack();
          } else {
            handleSendBackward();
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        if (mode === 'panning') {
          setMode('idle');
          lastScreenPointRef.current = null;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [elements, selectedIds, mode]);

  const handleClear = () => {
    if (elements.length === 0) return;
    if (confirm('Are you sure you want to clear all shapes?')) {
      setElements([]);
      setSelectedIds([]);
      setDrawingElement(null);
    }
  };

  // Zoom helper actions
  const handleZoomIn = () => {
    if (!containerRef.current) return;
    const center = {
      x: containerRef.current.clientWidth / 2,
      y: containerRef.current.clientHeight / 2,
    };
    setViewport((prev) => zoomAtPoint(prev.zoom * 1.2, center, prev));
  };

  const handleZoomOut = () => {
    if (!containerRef.current) return;
    const center = {
      x: containerRef.current.clientWidth / 2,
      y: containerRef.current.clientHeight / 2,
    };
    setViewport((prev) => zoomAtPoint(prev.zoom / 1.2, center, prev));
  };

  const handleResetZoom = () => {
    setViewport((prev) => ({
      ...prev,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    }));
  };

  // Dynamic Cursor Selection
  const getCursor = () => {
    if (mode === 'panning') return 'grabbing';
    if (isSpacePressedRef.current || activeTool === 'hand') return 'grab';
    if (mode === 'resizing' && activeHandle) {
      return getCursorForHandle(activeHandle);
    }
    if (mode === 'idle' && hoveredHandle) {
      return getCursorForHandle(hoveredHandle);
    }
    if (activeTool === 'select') {
      return mode === 'moving' ? 'grabbing' : 'default';
    }
    return 'crosshair';
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#FAF9F6] select-none"
    >
      {/* Top Navigation Bar: Brand, Room Slug, Live Status & Share */}
      <CanvasNav roomSlug={roomSlug} />

      {/* Top-Center Floating Neo-Brutalist Toolbar */}
      <Toolbar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        onClear={handleClear}
        elementCount={elements.length}
      />

      {/* Left Floating Style Panel */}
      <StylePanel
        activeStyle={activeStyle}
        selectedElements={elements.filter((el) => selectedIds.includes(el.id))}
        onStyleChange={handleStyleChange}
        onBringForward={handleBringForward}
        onSendBackward={handleSendBackward}
        onBringToFront={handleBringToFront}
        onSendToBack={handleSendToBack}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
      />

      {/* High-DPI Sketchbook Canvas */}
      <canvas
        ref={canvasRef}
        id="canvas"
        style={{ cursor: getCursor() }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setHoveredHandle(null)}
        onWheel={handleWheel}
        className="block touch-none"
      />

      {/* Bottom-Left Viewport Controls (Desktop) */}
      {mounted && (
        <div className="fixed bottom-4 left-16 z-20 hidden items-center gap-1.5 rounded-xl border-2 border-black bg-white p-1 text-xs font-black shadow-[3px_3px_0px_0px_#000] select-none lg:flex">
          <button
            onClick={handleZoomOut}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white shadow-[1px_1px_0px_0px_#000] transition-all hover:bg-[#FEF08A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            title="Zoom out"
          >
            <Minus className="h-3.5 w-3.5 text-black" />
          </button>
          <button
            onClick={handleResetZoom}
            className="flex h-7 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white px-2 font-mono text-xs shadow-[1px_1px_0px_0px_#000] transition-all hover:bg-[#FEF08A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            title="Reset zoom to 100%"
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            onClick={handleZoomIn}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white shadow-[1px_1px_0px_0px_#000] transition-all hover:bg-[#FEF08A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            title="Zoom in"
          >
            <Plus className="h-3.5 w-3.5 text-black" />
          </button>
          <div className="mx-0.5 h-4 w-[1px] bg-black/20" />
          <button
            onClick={handleResetZoom}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border-2 border-black bg-white shadow-[1px_1px_0px_0px_#000] transition-all hover:bg-[#FEF08A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            title="Reset origin & zoom"
          >
            <RotateCcw className="h-3.5 w-3.5 text-black" />
          </button>
        </div>
      )}

      {/* Bottom-Right Neo-Brutalist HUD */}
      {mounted && (
        <div className="pointer-events-none fixed right-4 bottom-4 z-20 flex items-center gap-2 rounded-xl border-2 border-black bg-white px-3.5 py-1.5 text-xs font-black text-black shadow-[3px_3px_0px_0px_#000] select-none">
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">Shapes:</span>
            <span className="py-0.2 rounded border border-black bg-[#FEF08A] px-1.5 font-mono text-[11px]">
              {elements.length}
            </span>
          </div>
          <span className="text-black/30">|</span>
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">Selected:</span>
            <span className="py-0.2 rounded border border-black bg-[#DCFCE7] px-1.5 font-mono text-[11px]">
              {selectedIds.length}
            </span>
          </div>
          <span className="text-black/30">|</span>
          <div className="flex items-center gap-1">
            <span className="text-neutral-500">DPR:</span>
            <span className="font-mono text-neutral-800">{dimensions.dpr}x</span>
          </div>
        </div>
      )}
    </div>
  );
}
