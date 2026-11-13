"use client";

import React from "react";
import { Modal } from "./Modal";
import { AlertTriangle, Trash2, CheckCircle2, HelpCircle } from "lucide-react";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
}) => {
  const variantIcons = {
    danger: <Trash2 className="w-5 h-5 text-[#A83232]" />,
    warning: <AlertTriangle className="w-5 h-5 text-[#9E6700]" />,
    info: <HelpCircle className="w-5 h-5 text-[#2A5C8A]" />,
  };

  const confirmButtonClasses = {
    danger: "bg-[#A83232] hover:bg-[#8F2828] text-white",
    warning: "bg-[#9E6700] hover:bg-[#805300] text-white",
    info: "bg-[#2A5C8A] hover:bg-[#1F4568] text-white",
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="md"
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="erp-button-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-2 cursor-pointer ${confirmButtonClasses[variant]}`}
          >
            {loading && (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            <span>{confirmLabel}</span>
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-[#F7F4EF] border border-[#EBE3DA] flex items-center justify-center shrink-0">
          {variantIcons[variant]}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#33271F]">{title}</p>
          <p className="text-xs text-[#7E6C60] leading-relaxed">{message}</p>
        </div>
      </div>
    </Modal>
  );
};

