'use client';

import React, { useState } from 'react';
import {
  ArrowDownToLine,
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
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function StylePanel({
  activeStyle,
  selectedElements,
  onStyleChange,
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
      className={`fixed top-16 sm:top-20 left-3 sm:left-4 z-30 transition-all duration-200 select-none ${
        isCollapsed ? '-translate-x-[calc(100%-14px)]' : 'translate-x-0'
      }`}
    >
      <div className="relative flex flex-col gap-3.5 p-3.5 sm:p-4 w-[calc(100vw-24px)] max-w-72 bg-white rounded-2xl border-3 border-black shadow-[5px_5px_0px_0px_#000] text-black max-h-[72vh] sm:max-h-[82vh] overflow-y-auto scrollbar-none">
        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3.5 top-4 p-1.5 rounded-full bg-[#FEF08A] border-2 border-black shadow-[2px_2px_0px_0px_#000] text-black hover:translate-x-[1px] hover:translate-y-[1px] transition-transform cursor-pointer"
          title={isCollapsed ? 'Expand panel' : 'Collapse panel'}
        >
          {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>

        {/* Header Indicator Badge */}
        <div className="flex items-center justify-between pb-2 border-b-2 border-black">
          <span className="text-[11px] font-black uppercase tracking-wider text-black bg-[#E0F2FE] border-2 border-black px-2.5 py-0.5 rounded-md shadow-[2px_2px_0px_0px_#000]">
            Selected ({selectedElements.length})
          </span>
          <div className="flex items-center gap-1">
            <Sliders className="h-4 w-4 text-neutral-800" />
          </div>
        </div>

        {/* 1. Stroke Color */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-black">Stroke</span>
          <div className="grid grid-cols-5 gap-2 justify-items-center">
            {STROKE_PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => onStyleChange({ stroke: c })}
                style={{ backgroundColor: c }}
                className={`size-6 rounded-full border-2 border-black transition-transform cursor-pointer ${
                  activeStyle.stroke === c
                    ? 'ring-3 ring-black scale-115 shadow-[3px_3px_0px_0px_#000]'
                    : 'shadow-[2px_2px_0px_0px_#000] hover:scale-110'
                }`}
              />
            ))}
            <label className="relative size-6 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_#000] overflow-hidden cursor-pointer hover:scale-110 transition-transform">
              <input
                type="color"
                value={activeStyle.stroke.startsWith('#') ? activeStyle.stroke : '#000000'}
                onChange={(e) => onStyleChange({ stroke: e.target.value })}
                className="absolute -inset-2 w-10 h-10 cursor-pointer opacity-0"
                title="Custom color picker"
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black bg-gradient-to-tr from-pink-400 via-amber-300 to-emerald-400 text-black">
                +
              </span>
            </label>
          </div>
        </div>

        {/* 2. Background / Fill Color */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-black">Background</span>
          <div className="grid grid-cols-5 gap-2 justify-items-center">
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
                  className={`relative size-6 rounded-full border-2 border-black transition-transform cursor-pointer ${
                    activeStyle.fill === c
                      ? 'ring-3 ring-black scale-115 shadow-[3px_3px_0px_0px_#000]'
                      : 'shadow-[2px_2px_0px_0px_#000] hover:scale-110'
                  }`}
                >
                  {isTransparent && (
                    <span className="absolute inset-0 flex items-center justify-center text-red-600 text-xs font-black">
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
            <span className="text-xs font-black uppercase tracking-wider text-black">Fill pattern</span>
            <div className="grid grid-cols-3 gap-1 bg-neutral-100 p-1 rounded-xl border-2 border-black">
              {(['solid', 'hachure', 'cross-hatch'] as FillStyle[]).map((style) => (
                <button
                  key={style}
                  onClick={() => onStyleChange({ fillStyle: style })}
                  className={`py-1 px-1.5 rounded-lg text-center capitalize text-xs font-black transition-all cursor-pointer ${
                    activeStyle.fillStyle === style
                      ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                      : 'text-neutral-700 hover:text-black hover:bg-white'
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
          <span className="text-xs font-black uppercase tracking-wider text-black">Stroke width</span>
          <div className="grid grid-cols-3 gap-1 bg-neutral-100 p-1 rounded-xl border-2 border-black">
            {([1, 2, 4] as StrokeWidth[]).map((width) => (
              <button
                key={width}
                onClick={() => onStyleChange({ strokeWidth: width })}
                className={`py-1.5 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                  activeStyle.strokeWidth === width
                    ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:text-black hover:bg-white'
                }`}
              >
                <span
                  className="w-5 bg-black rounded-full"
                  style={{ height: `${Math.max(2, width * 1.5)}px` }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* 5. Stroke Style */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-black">Stroke style</span>
          <div className="grid grid-cols-3 gap-1 bg-neutral-100 p-1 rounded-xl border-2 border-black">
            {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => onStyleChange({ strokeStyle: style })}
                className={`py-1 px-1 rounded-lg text-center capitalize text-[11px] font-black transition-all cursor-pointer ${
                  activeStyle.strokeStyle === style
                    ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:text-black hover:bg-white'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* 6. Sloppiness / Roughness */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-black">Sloppiness</span>
          <div className="grid grid-cols-3 gap-1 bg-neutral-100 p-1 rounded-xl border-2 border-black">
            {[
              { val: 0 as Roughness, label: 'Architect' },
              { val: 1 as Roughness, label: 'Artist' },
              { val: 2 as Roughness, label: 'Cartoon' },
            ].map((item) => (
              <button
                key={item.val}
                onClick={() => onStyleChange({ roughness: item.val })}
                className={`py-1 px-1 rounded-lg text-center text-[10px] font-black transition-all cursor-pointer ${
                  activeStyle.roughness === item.val
                    ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                    : 'text-neutral-700 hover:text-black hover:bg-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7. Edges (Sharp vs Round for rectangles) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-black">Corners</span>
          <div className="grid grid-cols-2 gap-1 bg-neutral-100 p-1 rounded-xl border-2 border-black">
            <button
              onClick={() => onStyleChange({ roundness: false })}
              className={`py-1 rounded-lg text-center text-xs font-black transition-all cursor-pointer ${
                !activeStyle.roundness
                  ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                  : 'text-neutral-700 hover:text-black hover:bg-white'
              }`}
            >
              Sharp
            </button>
            <button
              onClick={() => onStyleChange({ roundness: true })}
              className={`py-1 rounded-lg text-center text-xs font-black transition-all cursor-pointer ${
                activeStyle.roundness
                  ? 'bg-main text-black border-2 border-black shadow-[2px_2px_0px_0px_#000]'
                  : 'text-neutral-700 hover:text-black hover:bg-white'
              }`}
            >
              Round
            </button>
          </div>
        </div>

        {/* 8. Opacity */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-black">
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
            className="w-full h-2.5 bg-neutral-200 border-2 border-black rounded-lg appearance-none cursor-pointer accent-[#05E17A]"
          />
        </div>

        {/* 9. Layering & Item Actions (Only when elements selected) */}
        {hasSelected && (
          <div className="flex flex-col gap-2 pt-2 border-t-2 border-black">
            <span className="text-xs font-black uppercase tracking-wider text-black">Actions</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onBringToFront}
                className="py-1.5 px-2 bg-white hover:bg-neutral-100 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="Bring to front"
              >
                <ArrowUpToLine className="h-3.5 w-3.5" />
                <span>Front</span>
              </button>
              <button
                onClick={onSendToBack}
                className="py-1.5 px-2 bg-white hover:bg-neutral-100 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="Send to back"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <button
                onClick={onDuplicate}
                className="py-1.5 px-2 bg-[#FEF08A] hover:bg-[#FDE047] rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                title="Duplicate (Ctrl+D)"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                onClick={onDelete}
                className="py-1.5 px-2 bg-[#FEE2E2] hover:bg-red-500 hover:text-white text-red-700 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer"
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
