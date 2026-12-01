'use client';

import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
  helperText?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, options, error, helperText, id, ...props }, ref) => {
    const generatedId = id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={generatedId}
            className="block text-xs font-semibold uppercase tracking-wider text-taupe select-none"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={generatedId}
            ref={ref}
            className={cn(
              'w-full appearance-none bg-white text-espresso text-sm rounded-lg border border-hairline pl-3.5 pr-10 py-2 transition-all duration-150',
              'focus:outline-none focus:border-walnut focus:ring-2 focus:ring-walnut/20',
              'disabled:bg-sandstoneLight/30 disabled:text-taupeMuted disabled:cursor-not-allowed cursor-pointer',
              error && 'border-red-400 focus:border-red-500 focus:ring-red-100',
              className
            )}
            {...props}
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-taupe">
            <ChevronDown className="w-4 h-4" />
          </div>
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

Select.displayName = 'Select';

