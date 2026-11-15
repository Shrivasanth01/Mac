'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'walnut' | 'neutral';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const variants = {
    neutral: 'bg-sandstoneLight/40 text-taupe border-hairline',
    walnut: 'bg-[#F2ECE7] text-walnut border-[#E5D8CF]',
    success: 'bg-[#EAF4EE] text-[#225939] border-[#BCDCC7]',
    warning: 'bg-[#FDF6E9] text-[#7A4D12] border-[#F4D8A6]',
    error: 'bg-[#FDF0EE] text-[#7F231C] border-[#F7C6C2]',
    info: 'bg-[#EDF5FB] text-[#1E4968] border-[#BAD7EE]',
  };

  const dots = {
    neutral: 'bg-taupeMuted',
    walnut: 'bg-walnut',
    success: 'bg-[#2E7D4E]',
    warning: 'bg-[#B7741E]',
    error: 'bg-[#B33026]',
    info: 'bg-[#2A6691]',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-0.5 font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border tracking-wide select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dots[variant])} />}
      {children}
    </span>
  );
}

