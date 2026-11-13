"use client";

import React from "react";

interface DocumentFooterProps {
  preparedBy?: string;
  signatoryTitle?: string;
  notes?: string;
}

export const InstitutionalDocumentFooter: React.FC<DocumentFooterProps> = ({
  preparedBy = "School ERP System",
  signatoryTitle = "Authorized Signatory / Accounts Officer",
  notes = "This is a computer-generated institutional document issued via MM Education Suite (MMES). Official signatures and institutional seals may be validated through the registrar's office.",
}) => {
  return (
    <div className="mt-8 pt-6 border-t border-[#EBE3DA] text-xs">
      {/* Signatory Area */}
      <div className="flex items-end justify-between mb-6">
        <div className="space-y-1">
          <p className="text-[11px] text-[#7E6C60]">Prepared / Verified by:</p>
          <p className="font-semibold text-[#33271F]">{preparedBy}</p>
        </div>

        <div className="text-right space-y-10">
          <div className="w-48 border-b border-[#33271F]/30" />
          <div>
            <p className="font-semibold text-[#33271F] text-xs">{signatoryTitle}</p>
            <p className="text-[10px] text-[#A58A73]">Institutional Seal</p>
          </div>
        </div>
      </div>

      {/* Disclaimers & Security Watermark */}
      <div className="p-2.5 rounded-xl bg-[#F7F4EF] border border-[#EBE3DA] text-center">
        <p className="text-[10px] text-[#7E6C60] leading-relaxed italic">{notes}</p>
      </div>
    </div>
  );
};

