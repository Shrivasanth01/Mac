"use client";

import React from "react";
import { SchoolData } from "@/lib/api";
import { MMMonogram } from "@/components/ui/MMLogo";

interface DocumentHeaderProps {
  school?: SchoolData | null;
  documentTitle: string;
  documentSubtitle?: string;
  documentNumber?: string;
  date?: string;
}

export const InstitutionalDocumentHeader: React.FC<DocumentHeaderProps> = ({
  school,
  documentTitle,
  documentSubtitle,
  documentNumber,
  date,
}) => {
  const schoolName = school?.name || "MM Model School";
  const boardAffiliation = school?.affiliation_number
    ? `Affiliation No: ${school.affiliation_number} (${school.board || "CBSE"})`
    : "Recognized Senior Secondary Educational Institution";
  const address = school?.address
    ? `${school.address}, ${school.city || ""}, ${school.state || ""} ${school.postal_code || ""}`.trim()
    : "Institutional Academic Campus • Primary, Secondary & Senior Secondary";
  const contact = school?.phone ? `Tel: ${school.phone} • Email: ${school.email || ""}` : "";

  return (
    <div className="border-b-2 border-[#76533E] pb-5 mb-6 text-center select-none">
      {/* Top crest & school identity */}
      <div className="flex items-center justify-center gap-3.5 mb-2">
        <MMMonogram size={44} variant="squircle-walnut" />
        <div className="text-left">
          <h1 className="text-xl sm:text-2xl font-bold uppercase text-[#33271F] tracking-tight">
            {schoolName}
          </h1>
          <p className="text-[11px] font-semibold text-[#76533E] uppercase tracking-wider">
            {boardAffiliation}
          </p>
        </div>
      </div>

      <p className="text-xs text-[#7E6C60]">{address}</p>
      {contact && <p className="text-[11px] text-[#A58A73]">{contact}</p>}

      {/* Document Title Banner */}
      <div className="mt-4 flex items-center justify-between border-t border-[#EBE3DA] pt-3">
        <div className="text-left">
          {documentNumber && (
            <p className="text-[11px] font-mono font-semibold text-[#76533E] tabular-nums">
              Ref No: {documentNumber}
            </p>
          )}
          {date && (
            <p className="text-[11px] text-[#7E6C60]">
              Date: <span className="font-semibold text-[#33271F] tabular-nums">{date}</span>
            </p>
          )}
        </div>

        <div className="text-center px-4 py-1 rounded-full bg-[#F7F4EF] border border-[#D8C5B3]/50">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#76533E]">
            {documentTitle}
          </span>
          {documentSubtitle && (
            <span className="text-[10px] text-[#7E6C60] block font-normal">
              {documentSubtitle}
            </span>
          )}
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase font-semibold text-[#A58A73]">
            Academic Session
          </p>
          <p className="text-xs font-semibold text-[#33271F] tabular-nums">2026-2027</p>
        </div>
      </div>
    </div>
  );
};

