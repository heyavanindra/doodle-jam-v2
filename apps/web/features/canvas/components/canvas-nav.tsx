'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Link } from 'next-view-transitions';
import { ArrowLeft, Check, Share2 } from 'lucide-react';

interface CanvasNavProps {
  roomSlug?: string;
}

export function CanvasNav({ roomSlug = 'default' }: CanvasNavProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <header className="pointer-events-none fixed top-3 right-3 left-3 z-20 flex items-center justify-between select-none sm:top-4 sm:right-4 sm:left-4">
      {/* Left: Brand + Room Breadcrumb */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5">
        <Link
          href="/dashboard"
          className="group flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-black bg-white px-2.5 py-1.5 shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none sm:gap-2 sm:px-3"
          title="Back to dashboard"
        >
          <ArrowLeft className="h-4 w-4 text-black transition-transform group-hover:-translate-x-0.5" />
          <Image
            src="/doodlejam-icon.svg"
            alt="DoodleJam"
            width={20}
            height={20}
            className="size-5 shrink-0"
          />
          <span className="hidden text-xs font-black tracking-tight text-black sm:inline">
            DoodleJam
          </span>
        </Link>

        {/* Room Slug Pill */}
        <div className="flex items-center gap-1 rounded-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-black text-black shadow-[2px_2px_0px_0px_#000] sm:px-3">
          <span className="font-mono text-neutral-400">/</span>
          <span className="max-w-[85px] truncate font-mono sm:max-w-[150px]">{roomSlug}</span>
        </div>
      </div>

      {/* Right: Live Status & Share Action */}
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Live Multiplayer Status */}
        <div className="hidden items-center gap-1.5 rounded-full border-2 border-black bg-[#DCFCE7] px-3 py-1.5 text-xs font-black text-black shadow-[2px_2px_0px_0px_#000] md:flex">
          <span className="size-2 animate-ping rounded-full bg-[#05E17A]" />
          <span>Live Canvas</span>
        </div>

        {/* Share Button */}
        <button
          onClick={handleCopyLink}
          className="bg-main flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-black px-3 py-1.5 text-xs font-black text-black shadow-[2px_2px_0px_0px_#000] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#04cb6e] hover:shadow-none sm:px-3.5"
          title="Copy room link to invite teammates"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
          <span className="xs:inline hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>
    </header>
  );
}
