'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  labelClassName?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, labelClassName, error, helperText, leftIcon, rightIcon, rightElement, id, ...props }, ref) => {
    const generatedId = id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={generatedId}
            className={cn('block text-xs font-semibold uppercase tracking-wider text-taupe select-none', labelClassName)}
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 text-taupe pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}
          <input
            id={generatedId}
            ref={ref}
            className={cn(
              'w-full bg-white text-espresso text-sm rounded-lg border border-hairline px-3.5 py-2 placeholder:text-taupeLight/80 transition-all duration-150',
              'focus:outline-none focus:border-walnut focus:ring-2 focus:ring-walnut/20',
              'disabled:bg-sandstoneLight/30 disabled:text-taupeMuted disabled:cursor-not-allowed',
              leftIcon && 'pl-9',
              (rightIcon || rightElement) && 'pr-10',
              error && 'border-red-400 focus:border-red-500 focus:ring-red-100',
              className
            )}
            {...props}
          />
          {rightElement ? (
            <div className="absolute right-2.5 flex items-center">
              {rightElement}
            </div>
          ) : rightIcon ? (
            <div className="absolute right-3 text-taupe pointer-events-none flex items-center">
              {rightIcon}
            </div>
          ) : null}
        </div>
        {error ? (
          <p className="text-xs text-[#7F231C] font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-taupeMuted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

