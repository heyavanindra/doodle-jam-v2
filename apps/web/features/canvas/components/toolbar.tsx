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

export function Toolbar({ activeTool, setActiveTool, onClear, elementCount }: ToolbarProps) {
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
    <div className="fixed bottom-3 left-1/2 z-30 scrollbar-none flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border-3 border-black bg-white p-1 shadow-[4px_4px_0px_0px_#000] transition-all select-none sm:gap-1.5 sm:p-1.5 lg:top-4 lg:bottom-auto">
      <div className="flex shrink-0 items-center gap-1">
        {tools.map((tool) => {
          const isActive = activeTool === tool.type;
          return (
            <button
              key={tool.type}
              onClick={() => setActiveTool(tool.type)}
              title={`${tool.label} (${tool.shortcut})`}
              className={`relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-all sm:size-10 ${
                isActive
                  ? 'bg-main -translate-y-0.5 border-2 border-black font-black text-black shadow-[2px_2px_0px_0px_#000]'
                  : 'border-2 border-transparent bg-transparent text-neutral-800 hover:border-2 hover:border-black hover:bg-[#FEF08A] hover:text-black'
              }`}
            >
              {tool.icon}
            </button>
          );
        })}
      </div>

      <div className="mx-0.5 h-6 w-0.5 shrink-0 bg-black/20" />

      {/* Clear Canvas Action */}
      <button
        onClick={onClear}
        disabled={elementCount === 0}
        title="Clear entire canvas"
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-transparent text-neutral-700 transition-all hover:border-2 hover:border-black hover:bg-[#FEE2E2] hover:text-red-700 disabled:pointer-events-none disabled:opacity-30 sm:size-10"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
