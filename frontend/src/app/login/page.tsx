"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { api, setStoredToken } from "@/lib/api";
import { MMLogo } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter your username/email and security password");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.login({
        username_or_email: username.trim(),
        password: password,
      });
      setStoredToken(res.access_token);

      // Role-aware intelligent portal redirection
      try {
        const user = await api.getMe();
        const roleSlugs = (user.roles || []).map((r: any) => r.slug);

        if (roleSlugs.includes("student")) {
          router.push("/portal");
        } else if (roleSlugs.includes("parent")) {
          router.push("/parent");
        } else if (roleSlugs.includes("teacher") || roleSlugs.includes("class_teacher")) {
          router.push("/teacher");
        } else if (roleSlugs.includes("accountant")) {
          router.push("/fees");
        } else if (roleSlugs.includes("librarian")) {
          router.push("/library");
        } else if (roleSlugs.includes("transport_manager")) {
          router.push("/transport");
        } else {
          router.push("/dashboard");
        }
      } catch {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const setDemoCredentials = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EF] flex flex-col justify-center items-center p-4 selection:bg-[#76533E]/10 selection:text-[#33271F]">
      <div className="w-full max-w-lg">
        {/* Product Brand Header */}
        <div className="mb-8">
          <MMLogo variant="login" size="xl" />
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl border border-[#D8C5B3] shadow-xs p-6 sm:p-8 transition-all">
          <div className="mb-6 pb-4 border-b border-[#F7F4EF]">
            <h2 className="text-base sm:text-lg font-semibold text-[#33271F] tracking-tight">
              Institutional Single Sign-On
            </h2>
            <p className="text-xs text-[#7E6C60] mt-0.5 font-normal">
              Sign in with your verified institutional account credentials.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-[#FDE8E8] border border-[#F8B4B4] flex items-start gap-3 text-xs text-[#A83232]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#33271F] mb-1.5">
                Username or Official Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#A58A73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or teacher"
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-[#D8C5B3] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#76533E]/15 focus:border-[#76533E] text-[#33271F] placeholder-[#A58A73] transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#33271F]">
                  Security Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A58A73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your security password"
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-white border border-[#D8C5B3] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#76533E]/15 focus:border-[#76533E] text-[#33271F] placeholder-[#A58A73] transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A58A73] hover:text-[#33271F] transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 py-2.5 px-4 bg-[#76533E] hover:bg-[#5F4231] active:scale-[0.99] text-white font-medium text-xs sm:text-sm rounded-xl shadow-xs hover:shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Authenticating Identity...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Access Badges across all 8 personas */}
          <div className="mt-8 pt-6 border-t border-[#EBE3DA]">
            <p className="text-[10px] font-semibold text-[#A58A73] uppercase tracking-wider mb-3 text-center">
              Quick Demonstration Personas (Select to Auto-Fill)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { role: "School Admin", user: "admin", pwd: "admin123" },
                { role: "Principal", user: "principal", pwd: "principal123" },
                { role: "Teacher", user: "teacher", pwd: "teacher123" },
                { role: "Student", user: "student", pwd: "student123" },
                { role: "Parent", user: "parent", pwd: "parent123" },
                { role: "Finance Admin", user: "accountant", pwd: "accountant123" },
                { role: "Librarian", user: "librarian", pwd: "librarian123" },
                { role: "Transport Mgr", user: "transport_admin", pwd: "transport123" },
              ].map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setDemoCredentials(p.user, p.pwd)}
                  className="p-2 rounded-xl bg-[#F7F4EF] border border-[#D8C5B3]/60 hover:border-[#76533E] text-left hover:bg-white transition-all cursor-pointer"
                >
                  <p className="font-semibold text-[#33271F] text-[11px] truncate">{p.role}</p>
                  <p className="text-[10px] text-[#7E6C60] font-mono">{p.user}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-[#7E6C60] mt-6 flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2E6F40]" />
            <span className="text-[11px]">Role-Based Access Control & Multi-Tenant Session Isolation</span>
          </div>
          <span className="text-[10px] text-[#A58A73]">MM Education Suite • Version 2.5 • Minimal Apple-Inspired</span>
        </div>
      </div>
    </div>
  );
}
