"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredToken } from "@/lib/api";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      router.replace("/dashboard");
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
      <p className="text-xs font-medium text-[#4A3325]">Loading School ERP...</p>
    </div>
  );
}
