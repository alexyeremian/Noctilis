import React from "react";

interface NoctilisLogoProps {
  compact?: boolean;
  className?: string;
}

export function NoctilisLogo({
  compact = false,
  className = "",
}: NoctilisLogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-9 w-9 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="noctilis-mark-grad"
            x1="4"
            y1="4"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#C4B5FD" />
            <stop offset="48%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="10"
          fill="#0B0D16"
          stroke="url(#noctilis-mark-grad)"
          strokeOpacity="0.48"
          strokeWidth="1.25"
        />
        <path
          d="M20 7.2L23.5 16.5L32.8 20L23.5 23.5L20 32.8L16.5 23.5L7.2 20L16.5 16.5L20 7.2Z"
          fill="url(#noctilis-mark-grad)"
        />
        <circle cx="20" cy="20" r="2.25" fill="#05060A" />
        <circle cx="30.2" cy="9.8" r="1.45" fill="#38BDF8" />
        <circle cx="9.8" cy="30.2" r="1.15" fill="#C4B5FD" fillOpacity="0.85" />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[1.08rem] font-semibold tracking-[0.22em] text-white">
            NOCTILIS
          </span>
          <span className="mt-1 text-[0.62rem] font-medium uppercase tracking-[0.26em] text-slate-400">
            Scènes célestes
          </span>
        </span>
      )}
    </span>
  );
}
