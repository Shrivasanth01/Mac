"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api, getStoredToken, removeStoredToken } from "@/lib/api";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    api
      .getMe()
      .then((user) => {
        const roleSlugs = (user.roles || []).map((r: any) => r.slug);
        if (roleSlugs.includes("student")) {
          router.replace("/portal");
        } else if (roleSlugs.includes("parent")) {
          router.replace("/parent");
        } else if (
          (roleSlugs.includes("teacher") || roleSlugs.includes("class_teacher")) &&
          !roleSlugs.some((r: string) => ["super_admin", "school_admin", "principal"].includes(r))
        ) {
          router.replace("/teacher");
        } else {
          router.replace("/dashboard");
        }
      })
      .catch((err) => {
        console.error("Session verification failed:", err);
        removeStoredToken();
        router.replace("/login");
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-[#6F4E37] mb-2" />
      <p className="text-xs font-medium text-[#4A3325]">Authenticating School ERP...</p>
    </div>
  );
}
