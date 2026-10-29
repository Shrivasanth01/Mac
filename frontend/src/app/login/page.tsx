"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { School, Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api, setStoredToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.login({
        username_or_email: username,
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
        } else {
          router.push("/dashboard");
        }
      } catch {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Failed to authenticate. Please verify your credentials.");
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
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        {/* School Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-[#6F4E37] text-white items-center justify-center shadow-lg mb-4 ring-8 ring-[#E8DCCF]/50">
            <School className="w-8 h-8 text-[#FAF8F5]" />
          </div>
          <h1 className="text-2xl font-bold text-[#29231F] tracking-tight">
            Delhi Public Intl School
          </h1>
          <p className="text-xs uppercase tracking-widest text-[#766B63] font-semibold mt-1">
            Enterprise School Management System
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl border border-[#E7DED5] shadow-sm p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-[#29231F]">Sign In to Portal</h2>
            <p className="text-xs text-[#766B63] mt-0.5">
              Enter your authorized staff, teacher, or admin credentials.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-[#B54747]/10 border border-[#B54747]/20 flex items-start gap-2.5 text-xs text-[#B54747]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A3325] mb-1.5">
                Username or Official Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#766B63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or admin@school.edu.in"
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6F4E37] text-[#29231F] placeholder-[#766B63]/60 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#4A3325]">
                  Password
                </label>
                <a href="#" className="text-[11px] font-medium text-[#6F4E37] hover:underline">
                  Forgot?
                </a>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#766B63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your security password"
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-[#FAF8F5] border border-[#E7DED5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6F4E37] text-[#29231F] placeholder-[#766B63]/60 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#766B63] hover:text-[#29231F]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-[#766B63]">
                <input type="checkbox" className="rounded border-[#E7DED5] text-[#6F4E37] focus:ring-[#6F4E37]" defaultChecked />
                <span>Keep session active</span>
              </label>
              <span className="text-[11px] text-[#766B63]">v1.0.0 (Secure)</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-[#6F4E37] hover:bg-[#4A3325] text-white font-medium text-xs rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Access Badges */}
          <div className="mt-8 pt-6 border-t border-[#E7DED5]">
            <p className="text-[11px] font-semibold text-[#766B63] uppercase tracking-wider mb-2.5 text-center">
              Quick Role-Based Demonstration Login
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDemoCredentials("admin", "admin123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Super Admin</p>
                <p className="text-[10px] text-[#766B63]">admin / admin123</p>
              </button>

              <button
                type="button"
                onClick={() => setDemoCredentials("teacher", "teacher123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Teacher Workspace</p>
                <p className="text-[10px] text-[#766B63]">teacher / teacher123</p>
              </button>

              <button
                type="button"
                onClick={() => setDemoCredentials("parent", "parent123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Parent Portal</p>
                <p className="text-[10px] text-[#766B63]">parent / parent123</p>
              </button>

              <button
                type="button"
                onClick={() => setDemoCredentials("student", "student123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Student Portal</p>
                <p className="text-[10px] text-[#766B63]">student / student123</p>
              </button>

              <button
                type="button"
                onClick={() => setDemoCredentials("principal", "principal123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Principal</p>
                <p className="text-[10px] text-[#766B63]">principal / principal123</p>
              </button>

              <button
                type="button"
                onClick={() => setDemoCredentials("accountant", "accountant123")}
                className="p-2 rounded-lg bg-[#FAF8F5] border border-[#E7DED5] hover:border-[#6F4E37] text-left hover:bg-[#E8DCCF]/20 transition-all cursor-pointer"
              >
                <p className="font-semibold text-[#29231F] text-[11px]">Accountant</p>
                <p className="text-[10px] text-[#766B63]">accountant / accountant123</p>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center text-xs text-[#766B63] mt-6">
          &copy; 2026 Delhi Public International School. All rights reserved.
        </p>
      </div>
    </div>
  );
}
