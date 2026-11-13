"use client";

import React from "react";
import { FolderOpen } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = "",
}) => {
  return (
    <div className={`p-8 sm:p-12 text-center rounded-2xl bg-white border border-[#EBE3DA] flex flex-col items-center justify-center ${className}`}>
      <div className="w-12 h-12 rounded-2xl bg-[#F7F4EF] border border-[#EBE3DA] text-[#76533E] flex items-center justify-center shadow-xs mb-3.5">
        {icon || <FolderOpen className="w-5 h-5 text-[#A58A73]" />}
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-[#33271F] mb-1 tracking-tight">
        {title}
      </h3>
      <p className="text-xs text-[#7E6C60] max-w-sm mb-4 leading-relaxed font-normal">
        {description}
      </p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="erp-button-primary"
        >
          {action.icon}
          <span>{action.label}</span>
        </button>
      )}
    </div>
  );
};

