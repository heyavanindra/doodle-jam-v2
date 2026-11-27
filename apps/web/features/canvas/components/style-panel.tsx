'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ChevronLeft,
  ChevronRight,
  Copy,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  CanvasElement,
  ElementStyle,
  FillStyle,
  Roughness,
  StrokeStyle,
  StrokeWidth,
} from '../types';
import { FILL_PALETTE, STROKE_PALETTE } from '../libs/colors';

interface StylePanelProps {
  activeStyle: ElementStyle;
  selectedElements: CanvasElement[];
  onStyleChange: (updates: Partial<ElementStyle>) => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function StylePanel({
  activeStyle,
  selectedElements,
  onStyleChange,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onDuplicate,
  onDelete,
}: StylePanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const hasSelected = selectedElements.length > 0;

  // Only show the style panel when at least one element is selected (Excalidraw standard)
  if (!hasSelected) return null;

  return (
    <div
      className={`fixed top-16 left-3 z-30 transition-all duration-200 select-none sm:top-20 sm:left-4 ${
        isCollapsed ? '-translate-x-[calc(100%-14px)]' : 'translate-x-0'
      }`}
    >
      <div className="relative scrollbar-none flex max-h-[72vh] w-[calc(100vw-24px)] max-w-72 flex-col gap-3.5 overflow-y-auto rounded-2xl border-3 border-black bg-white p-3.5 text-black shadow-[5px_5px_0px_0px_#000] sm:max-h-[82vh] sm:p-4">
        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute top-4 -right-3.5 cursor-pointer rounded-full border-2 border-black bg-[#FEF08A] p-1.5 text-black shadow-[2px_2px_0px_0px_#000] transition-transform hover:translate-x-[1px] hover:translate-y-[1px]"
          title={isCollapsed ? 'Expand panel' : 'Collapse panel'}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Header Indicator Badge */}
        <div className="flex items-center justify-between border-b-2 border-black pb-2">
          <span className="rounded-md border-2 border-black bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-black tracking-wider text-black uppercase shadow-[2px_2px_0px_0px_#000]">
            Selected ({selectedElements.length})
          </span>
          <div className="flex items-center gap-1">
            <Sliders className="h-4 w-4 text-neutral-800" />
          </div>
        </div>

        {/* 1. Stroke Color */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-black tracking-wider text-black uppercase">Stroke</span>
          <div className="grid grid-cols-5 justify-items-center gap-2">
            {STROKE_PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => onStyleChange({ stroke: c })}
                style={{ backgroundColor: c }}
                className={`size-6 cursor-pointer rounded-full border-2 border-black transition-transform ${
                  activeStyle.stroke === c
                    ? 'scale-115 shadow-[3px_3px_0px_0px_#000] ring-3 ring-black'
                    : 'shadow-[2px_2px_0px_0px_#000] hover:scale-110'
                }`}
              />
            ))}
            <label className="relative size-6 cursor-pointer overflow-hidden rounded-full border-2 border-black shadow-[2px_2px_0px_0px_#000] transition-transform hover:scale-110">
              <input
                type="color"
                value={activeStyle.stroke.startsWith('#') ? activeStyle.stroke : '#000000'}
                onChange={(e) => onStyleChange({ stroke: e.target.value })}
                className="absolute -inset-2 h-10 w-10 cursor-pointer opacity-0"
                title="Custom color picker"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-tr from-pink-400 via-amber-300 to-emerald-400 text-[10px] font-black text-black">
                +
              </span>
            </label>
          </div>
        </div>

        {/* 2. Background / Fill Color */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-black tracking-wider text-black uppercase">Background</span>
          <div className="grid grid-cols-5 justify-items-center gap-2">
            {FILL_PALETTE.map((c) => {
              const isTransparent = c === 'transparent';
              return (
                <button
                  key={c}
                  onClick={() =>
                    onStyleChange({
                      fill: c,
                      fillStyle: isTransparent
                        ? 'none'
                        : activeStyle.fillStyle === 'none'
                          ? 'solid'
                          : activeStyle.fillStyle,
                    })
                  }
                  style={{ backgroundColor: isTransparent ? '#ffffff' : c }}
                  className={`relative size-6 cursor-pointer rounded-full border-2 border-black transition-transform ${
                    activeStyle.fill === c
                      ? 'scale-115 shadow-[3px_3px_0px_0px_#000] ring-3 ring-black'
                      : 'shadow-[2px_2px_0px_0px_#000] hover:scale-110'
                  }`}
                >
                  {isTransparent && (
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-red-600">
                      /
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Fill Style (Visible when background is not transparent) */}
        {activeStyle.fill !== 'transparent' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-black tracking-wider text-black uppercase">
              Fill pattern
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-black bg-neutral-100 p-1">
              {(['solid', 'hachure', 'cross-hatch'] as FillStyle[]).map((style) => (
                <button
                  key={style}
                  onClick={() => onStyleChange({ fillStyle: style })}
                  className={`cursor-pointer rounded-lg px-1.5 py-1 text-center text-xs font-black capitalize transition-all ${
                    activeStyle.fillStyle === style
                      ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                      : 'text-neutral-700 hover:bg-white hover:text-black'
                  }`}
                >
                  {style === 'cross-hatch' ? 'Cross' : style}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4. Stroke Width */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black tracking-wider text-black uppercase">
            Stroke width
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-black bg-neutral-100 p-1">
            {([1, 2, 4] as StrokeWidth[]).map((width) => (
              <button
                key={width}
                onClick={() => onStyleChange({ strokeWidth: width })}
                className={`flex cursor-pointer items-center justify-center rounded-lg py-1.5 transition-all ${
                  activeStyle.strokeWidth === width
                    ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:bg-white hover:text-black'
                }`}
              >
                <span
                  className="w-5 rounded-full bg-black"
                  style={{ height: `${Math.max(2, width * 1.5)}px` }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* 5. Stroke Style */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black tracking-wider text-black uppercase">
            Stroke style
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-black bg-neutral-100 p-1">
            {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => onStyleChange({ strokeStyle: style })}
                className={`cursor-pointer rounded-lg px-1 py-1 text-center text-[11px] font-black capitalize transition-all ${
                  activeStyle.strokeStyle === style
                    ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:bg-white hover:text-black'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* 6. Sloppiness / Roughness */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black tracking-wider text-black uppercase">Sloppiness</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-black bg-neutral-100 p-1">
            {[
              { val: 0 as Roughness, label: 'Architect' },
              { val: 1 as Roughness, label: 'Artist' },
              { val: 2 as Roughness, label: 'Cartoon' },
            ].map((item) => (
              <button
                key={item.val}
                onClick={() => onStyleChange({ roughness: item.val })}
                className={`cursor-pointer rounded-lg px-1 py-1 text-center text-[10px] font-black transition-all ${
                  activeStyle.roughness === item.val
                    ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:bg-white hover:text-black'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7. Edges (Sharp vs Round for rectangles) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black tracking-wider text-black uppercase">Corners</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl border-2 border-black bg-neutral-100 p-1">
            <button
              onClick={() => onStyleChange({ roundness: false })}
              className={`cursor-pointer rounded-lg py-1 text-center text-xs font-black transition-all ${
                !activeStyle.roundness
                  ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                  : 'text-neutral-700 hover:bg-white hover:text-black'
              }`}
            >
              Sharp
            </button>
            <button
              onClick={() => onStyleChange({ roundness: true })}
              className={`cursor-pointer rounded-lg py-1 text-center text-xs font-black transition-all ${
                activeStyle.roundness
                  ? 'bg-main border-2 border-black text-black shadow-[2px_2px_0px_0px_#000]'
                  : 'text-neutral-700 hover:bg-white hover:text-black'
              }`}
            >
              Round
            </button>
          </div>
        </div>

        {/* 8. Opacity */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-black tracking-wider text-black uppercase">
            <span>Opacity</span>
            <span className="font-mono">{Math.round(activeStyle.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={activeStyle.opacity}
            onChange={(e) => onStyleChange({ opacity: parseFloat(e.target.value) })}
            className="h-2.5 w-full cursor-pointer appearance-none rounded-lg border-2 border-black bg-neutral-200 accent-[#05E17A]"
          />
        </div>

        {/* 9. Layering & Item Actions (Only when elements selected) */}
        {hasSelected && (
          <div className="flex flex-col gap-2.5 border-t-2 border-black pt-2.5">
            <span className="text-xs font-black tracking-wider text-black uppercase">Layers</span>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={onBringForward}
                className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-black bg-white p-2 text-xs font-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-neutral-100 hover:shadow-none"
                title="Bring forward (Ctrl + ])"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onSendBackward}
                className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-black bg-white p-2 text-xs font-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-neutral-100 hover:shadow-none"
                title="Send backward (Ctrl + [)"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onBringToFront}
                className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-black bg-white p-2 text-xs font-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-neutral-100 hover:shadow-none"
                title="Bring to front (Ctrl + Shift + ])"
              >
                <ArrowUpToLine className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onSendToBack}
                className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-black bg-white p-2 text-xs font-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-neutral-100 hover:shadow-none"
                title="Send to back (Ctrl + Shift + [)"
              >
                <ArrowDownToLine className="h-4 w-4" />
              </button>
            </div>

            <span className="text-xs font-black tracking-wider text-black uppercase">Actions</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onDuplicate}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#FEF08A] px-2 py-1.5 text-xs font-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#FDE047] hover:shadow-none"
                title="Duplicate (Ctrl+D)"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#FEE2E2] px-2 py-1.5 text-xs font-black text-red-700 shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-red-500 hover:text-white hover:shadow-none"
                title="Delete (Del)"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
