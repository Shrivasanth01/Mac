"use client";

import React from "react";
import Link from "next/link";

export interface MMLogoProps {
  variant?: "primary" | "horizontal" | "compact" | "sidebar" | "login" | "document" | "monogram";
  collapsed?: boolean;
  institutionName?: string;
  subtitle?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  href?: string;
  className?: string;
  theme?: "walnut" | "light" | "dark";
}

/**
 * Geometric minimal "MM" Monogram Brand Mark
 * Designed with Apple-inspired geometric precision, restrained stroke weights,
 * and warm walnut & ivory color identity.
 */
export const MMMonogram: React.FC<{
  size?: number;
  variant?: "squircle-walnut" | "squircle-white" | "glyph-only";
  className?: string;
}> = ({ size = 36, variant = "squircle-walnut", className = "" }) => {
  if (variant === "glyph-only") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        {/* Left M */}
        <path
          d="M 8.5 28 V 13.5 L 14.5 21.5 L 20.5 13.5 V 28"
          stroke="#76533E"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Right M */}
        <path
          d="M 21.5 28 V 13.5 L 27.5 21.5 L 33.5 13.5 V 28"
          stroke="#76533E"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === "squircle-white") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 drop-shadow-2xs ${className}`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill="#FFFFFF"
          stroke="#D8C5B3"
          strokeWidth="1.25"
        />
        <path
          d="M 8.5 27.5 V 14 L 14.5 21.5 L 20.5 14 V 27.5"
          stroke="#76533E"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 21.5 27.5 V 14 L 27.5 21.5 L 33.5 14 V 27.5"
          stroke="#76533E"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Default: squircle-walnut
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-xs ${className}`}
      aria-hidden="true"
    >
      <rect
        width="40"
        height="40"
        rx="10"
        fill="#76533E"
      />
      {/* Microscopic hairline border for Apple-like crisp definition */}
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="9.5"
        stroke="#FFFFFF"
        strokeOpacity="0.12"
      />
      <path
        d="M 8.5 27.5 V 14 L 14.5 21.5 L 20.5 14 V 27.5"
        stroke="#F7F4EF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 21.5 27.5 V 14 L 27.5 21.5 L 33.5 14 V 27.5"
        stroke="#F7F4EF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * MM Education Suite (MMES) Official Brand Logo Component
 */
export const MMLogo: React.FC<MMLogoProps> = ({
  variant = "primary",
  collapsed = false,
  institutionName = "MM Model School",
  subtitle = "MM Education Suite",
  showTagline = false,
  size = "md",
  href = "/dashboard",
  className = "",
  theme = "walnut",
}) => {
  const pixelSizes = {
    sm: 28,
    md: 36,
    lg: 44,
    xl: 56,
  };

  const iconPx = pixelSizes[size];

  // Compact variant for collapsed sidebar or small headers
  if (collapsed || variant === "compact") {
    return (
      <Link
        href={href}
        className={`inline-flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-[#76533E]/20 rounded-xl transition-transform hover:scale-[1.02] active:scale-[0.98] ${className}`}
        title="MM Education Suite (MMES)"
      >
        <MMMonogram size={iconPx} variant={theme === "light" ? "squircle-white" : "squircle-walnut"} />
      </Link>
    );
  }

  // Sidebar variant: displays Monogram with Tenant Institution + MMES platform endorsement
  if (variant === "sidebar") {
    return (
      <Link
        href={href}
        className={`flex items-center gap-3 group select-none text-left focus:outline-none focus:ring-2 focus:ring-[#76533E]/20 rounded-xl p-0.5 transition-all ${className}`}
        title={`${institutionName} • Powered by MM Education Suite`}
      >
        <MMMonogram size={iconPx} variant={theme === "light" ? "squircle-white" : "squircle-walnut"} />
        <div className="truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-[#33271F] tracking-tight group-hover:text-[#76533E] transition-colors truncate">
              {institutionName}
            </span>
          </div>
          <p className="text-[10px] font-medium tracking-wide text-[#A58A73] uppercase flex items-center gap-1">
            <span>MM Education Suite</span>
            <span className="text-[8px] px-1 py-0.2 rounded bg-[#D8C5B3]/40 text-[#76533E] font-semibold">MMES</span>
          </p>
        </div>
      </Link>
    );
  }

  // Login hero variant
  if (variant === "login") {
    return (
      <div className={`flex flex-col items-center text-center select-none ${className}`}>
        <div className="mb-4 transition-transform hover:scale-[1.02]">
          <MMMonogram size={iconPx || 56} variant="squircle-walnut" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#33271F]">
          MM Education Suite
        </h1>
        <p className="text-xs sm:text-sm text-[#7E6C60] font-normal mt-1.5 max-w-sm leading-relaxed">
          Everything your school needs. Beautifully connected.
        </p>
      </div>
    );
  }

  // Horizontal variant with badge
  if (variant === "horizontal") {
    return (
      <Link
        href={href}
        className={`inline-flex items-center gap-2.5 group select-none focus:outline-none focus:ring-2 focus:ring-[#76533E]/20 rounded-xl transition-all ${className}`}
      >
        <MMMonogram size={iconPx} variant={theme === "light" ? "squircle-white" : "squircle-walnut"} />
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm sm:text-base text-[#33271F] tracking-tight group-hover:text-[#76533E] transition-colors">
            MM Education Suite
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#F2ECE7] text-[#76533E] border border-[#D8C5B3]/50">
            MMES
          </span>
        </div>
      </Link>
    );
  }

  // Primary Default
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 group select-none text-left focus:outline-none focus:ring-2 focus:ring-[#76533E]/20 rounded-xl transition-all ${className}`}
    >
      <MMMonogram size={iconPx} variant={theme === "light" ? "squircle-white" : "squircle-walnut"} />
      <div className="truncate">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-sm sm:text-base text-[#33271F] tracking-tight group-hover:text-[#76533E] transition-colors truncate">
            MM Education Suite
          </span>
        </div>
        {showTagline ? (
          <p className="text-[11px] text-[#7E6C60] font-normal leading-tight">
            Everything your school needs. Beautifully connected.
          </p>
        ) : (
          <p className="text-[10px] font-medium tracking-wide text-[#A58A73] uppercase">
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
};

// Official Alias for MM Education Suite
export const MMESLogo = MMLogo;
