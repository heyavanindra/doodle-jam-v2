'use client';

import React from 'react';
import {
  ArrowRight,
  Circle,
  Diamond,
  Hand,
  Minus,
  MousePointer2,
  Pencil,
  Square,
  Trash2,
} from 'lucide-react';
import { ToolType } from '../types';

interface ToolbarProps {
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  onClear: () => void;
  elementCount: number;
}

export function Toolbar({
  activeTool,
  setActiveTool,
  onClear,
  elementCount,
}: ToolbarProps) {
  const tools: { type: ToolType; icon: React.ReactNode; label: string; shortcut: string }[] = [
    {
      type: 'hand',
      icon: <Hand className="h-4 w-4" />,
      label: 'Hand (Pan)',
      shortcut: 'H',
    },
    {
      type: 'select',
      icon: <MousePointer2 className="h-4 w-4" />,
      label: 'Selection',
      shortcut: 'V / 0',
    },
    {
      type: 'rectangle',
      icon: <Square className="h-4 w-4" />,
      label: 'Rectangle',
      shortcut: 'R / 1',
    },
    {
      type: 'diamond',
      icon: <Diamond className="h-4 w-4" />,
      label: 'Diamond',
      shortcut: 'D / 2',
    },
    {
      type: 'ellipse',
      icon: <Circle className="h-4 w-4" />,
      label: 'Ellipse',
      shortcut: 'O / 3',
    },
    {
      type: 'arrow',
      icon: <ArrowRight className="h-4 w-4" />,
      label: 'Arrow',
      shortcut: 'A / 4',
    },
    {
      type: 'line',
      icon: <Minus className="h-4 w-4" />,
      label: 'Line',
      shortcut: 'L / 5',
    },
    {
      type: 'pencil',
      icon: <Pencil className="h-4 w-4" />,
      label: 'Pencil',
      shortcut: 'P / 6',
    },
  ];

  return (
    <div className="fixed bottom-3 lg:bottom-auto lg:top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 bg-white rounded-2xl border-3 border-black shadow-[4px_4px_0px_0px_#000] select-none transition-all max-w-[calc(100vw-24px)] overflow-x-auto scrollbar-none">
      <div className="flex items-center gap-1 shrink-0">
        {tools.map((tool) => {
          const isActive = activeTool === tool.type;
          return (
            <button
              key={tool.type}
              onClick={() => setActiveTool(tool.type)}
              title={`${tool.label} (${tool.shortcut})`}
              className={`relative size-9 sm:size-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-main text-black font-black border-2 border-black shadow-[2px_2px_0px_0px_#000] -translate-y-0.5'
                  : 'bg-transparent text-neutral-800 hover:bg-[#FEF08A] hover:text-black hover:border-2 hover:border-black border-2 border-transparent'
              }`}
            >
              {tool.icon}
            </button>
          );
        })}
      </div>

      <div className="h-6 w-0.5 bg-black/20 mx-0.5 shrink-0" />

      {/* Clear Canvas Action */}
      <button
        onClick={onClear}
        disabled={elementCount === 0}
        title="Clear entire canvas"
        className="size-9 sm:size-10 rounded-xl flex items-center justify-center text-neutral-700 hover:bg-[#FEE2E2] hover:text-red-700 hover:border-2 hover:border-black border-2 border-transparent transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer shrink-0"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
