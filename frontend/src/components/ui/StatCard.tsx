"use client";

import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    positive?: boolean;
  };
  highlightColor?: "brown" | "green" | "blue" | "orange";
  className?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  highlightColor = "brown",
  className = "",
  onClick,
}) => {
  const iconColorStyles = {
    brown: "bg-[#F2ECE7] text-[#76533E] border border-[#D8C5B3]/40",
    green: "bg-[#EDF7EE] text-[#2E6F40] border border-[#C3E6CB]",
    blue: "bg-[#EBF3FA] text-[#2A5C8A] border border-[#BFD7ED]",
    orange: "bg-[#FFF8E6] text-[#9E6700] border border-[#FFE29A]",
  };

  return (
    <div
      onClick={onClick}
      className={`card-minimal p-5 flex flex-col justify-between ${
        onClick ? "cursor-pointer hover:border-[#76533E]/40" : ""
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[10px] font-semibold text-[#A58A73] uppercase tracking-wider block mb-1">
            {title}
          </span>
          <p className="text-2xl font-semibold text-[#33271F] tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${iconColorStyles[highlightColor]}`}>
            {icon}
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 pt-2.5 border-t border-[#EBE3DA] flex items-center justify-between text-xs gap-2">
          {subtitle && <span className="text-[#7E6C60] truncate text-[11px] font-normal">{subtitle}</span>}
          {trend && (
            <span
              className={`inline-flex items-center gap-1 font-medium text-[11px] shrink-0 tabular-nums ${
                trend.positive ? "text-[#2E6F40]" : "text-[#A83232]"
              }`}
            >
              {trend.positive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

