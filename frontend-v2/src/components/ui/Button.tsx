'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none pressable select-none';

    const variants = {
      primary:
        'bg-[#0A192F] text-white hover:bg-[#1E293B] focus-visible:ring-[#0A192F] border border-white/10 shadow-sm shadow-[#0A192F]/20',
      secondary:
        'bg-white/90 text-slate-800 hover:bg-white focus-visible:ring-slate-300 border border-slate-200/90 shadow-2xs',
      outline:
        'bg-transparent text-slate-800 hover:bg-slate-100/70 border border-slate-300 focus-visible:ring-slate-400',
      ghost:
        'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 focus-visible:ring-slate-300',
      destructive:
        'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 focus-visible:ring-rose-400',
      gold:
        'bg-gradient-to-r from-[#C5A059] to-[#D4AF37] text-white hover:brightness-105 border border-white/20 shadow-sm shadow-[#C5A059]/30 focus-visible:ring-[#C5A059]',
    };

    const sizes = {
      sm: 'text-xs px-3 py-1.5 gap-1.5 h-8',
      md: 'text-xs sm:text-sm px-4 py-2 gap-2 h-9',
      lg: 'text-sm sm:text-base px-5 py-2.5 gap-2.5 h-11',
      icon: 'p-2 h-9 w-9 justify-center',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        {children}
        {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
