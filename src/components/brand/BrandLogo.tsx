"use client";

import React from "react";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className = "" }: BrandLogoProps) {
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      {/* Bespoke Geometric Sunburst Compass Vector Icon */}
      <div className="relative w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-valencia-500 via-amber-500 to-mediterranean-600 p-[1.5px] shadow-lg shadow-valencia-500/20 group">
        <div className="w-full h-full bg-oceanic-950 rounded-[10px] flex items-center justify-center relative overflow-hidden">
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute inset-0 bg-gradient-to-tr from-valencia-500/20 to-mediterranean-500/20 opacity-80" />

          {/* SVG Sun & Compass Horizon */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-white relative z-10 drop-shadow"
          >
            {/* Sun Rays */}
            <circle cx="12" cy="12" r="3.5" className="fill-valencia-400" />
            <path
              d="M12 2V4.5M12 19.5V22M2 12H4.5M19.5 12H22M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93"
              stroke="url(#sun-gradient)"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            {/* Nautical Compass Needle Pointer */}
            <path
              d="M12 6L14 11L12 10L10 11L12 6Z"
              className="fill-mediterranean-400"
            />
            <defs>
              <linearGradient id="sun-gradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F97316" />
                <stop offset="0.5" stopColor="#F59E0B" />
                <stop offset="1" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {!collapsed && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              Valencia MoveOS
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-valencia-500/15 border border-valencia-500/30 text-valencia-400 uppercase tracking-wider font-mono">
              Live Hub
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-medium tracking-normal">
            Warsaw ➔ Valencia Relocation Matrix
          </span>
        </div>
      )}
    </div>
  );
}
