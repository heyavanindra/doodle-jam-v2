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
    <header className="fixed top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 z-20 flex items-center justify-between pointer-events-none select-none">
      {/* Left: Brand + Room Breadcrumb */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 sm:gap-2 bg-white rounded-full border-2 border-black px-2.5 sm:px-3 py-1.5 shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all group cursor-pointer"
          title="Back to dashboard"
        >
          <ArrowLeft className="h-4 w-4 text-black group-hover:-translate-x-0.5 transition-transform" />
          <Image
            src="/doodlejam-icon.svg"
            alt="DoodleJam"
            width={20}
            height={20}
            className="size-5 shrink-0"
          />
          <span className="text-xs font-black tracking-tight text-black hidden sm:inline">
            DoodleJam
          </span>
        </Link>

        {/* Room Slug Pill */}
        <div className="flex items-center gap-1 bg-white rounded-full border-2 border-black px-2.5 sm:px-3 py-1.5 shadow-[2px_2px_0px_0px_#000] text-xs font-black text-black">
          <span className="text-neutral-400 font-mono">/</span>
          <span className="font-mono max-w-[85px] sm:max-w-[150px] truncate">{roomSlug}</span>
        </div>
      </div>

      {/* Right: Live Status & Share Action */}
      <div className="flex items-center gap-2 pointer-events-auto">
        {/* Live Multiplayer Status */}
        <div className="hidden md:flex items-center gap-1.5 bg-[#DCFCE7] rounded-full border-2 border-black px-3 py-1.5 shadow-[2px_2px_0px_0px_#000] text-xs font-black text-black">
          <span className="size-2 rounded-full bg-[#05E17A] animate-ping" />
          <span>Live Canvas</span>
        </div>

        {/* Share Button */}
        <button
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 bg-main hover:bg-[#04cb6e] rounded-full border-2 border-black px-3 sm:px-3.5 py-1.5 shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none text-xs font-black text-black transition-all cursor-pointer"
          title="Copy room link to invite teammates"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
          <span className="hidden xs:inline sm:inline">{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>
    </header>
  );
}
