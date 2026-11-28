'use client';

import React, { useState } from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { useToast } from '../../../components/ui/Toast';
import { Lock, User, AlertCircle, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const { error: toastError, success: toastSuccess } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameOrEmail.trim() || !password.trim()) {
      setErrorMsg('Please enter both your identifier and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await login(usernameOrEmail.trim(), password);
      toastSuccess('Signed in successfully', 'Welcome back to MM Education Suite.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials. Please verify your username and password.';
      setErrorMsg(msg);
      toastError('Authentication Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillQuickDemo = (user: string, pass: string) => {
    setUsernameOrEmail(user);
    setPassword(pass);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-warmIvory flex flex-col justify-between p-6 sm:p-10 font-sans text-espresso">
      {/* Top Header / Branding */}
      <header className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-espresso text-warmIvory flex items-center justify-center font-bold text-xs tracking-wider shadow-subtle select-none">
            MM
          </div>
          <div>
            <div className="font-semibold text-espresso text-sm tracking-tight">MM Education Suite</div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-taupe font-medium">
          <Sparkles className="w-3.5 h-3.5 text-walnut" />
          <span>Academic Year 2026–2027</span>
        </div>
      </header>

      {/* Center Card */}
      <main className="w-full max-w-md mx-auto my-auto py-8">
        <div className="bg-surface-white rounded-2xl border border-sandstone shadow-card p-8 sm:p-10 transition-all">
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-espresso text-warmIvory mx-auto mb-3 flex items-center justify-center font-bold text-base shadow-subtle">
              MM
            </div>
            <h1 className="text-xl font-semibold text-espresso tracking-tight">Sign In to Your School</h1>
            <p className="text-xs text-taupe mt-1 leading-relaxed">
              Everything your school needs. Beautifully connected.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-3.5 rounded-xl bg-[#FDF0EE] border border-[#F7C6C2] flex items-start gap-2.5 text-xs text-[#7F231C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMsg}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Username or Email"
              type="text"
              placeholder="e.g. admin or priya.sharma"
              value={usernameOrEmail}
              onChange={e => setUsernameOrEmail(e.target.value)}
              leftIcon={<User className="w-4 h-4" />}
              autoComplete="username"
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="current-password"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              Sign In
            </Button>
          </form>

          {/* Quick Persona Selector for Testing */}
          <div className="mt-8 pt-6 border-t border-hairline">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-taupeMuted text-center mb-3">
              Quick Role Test Credentials
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillQuickDemo('admin', 'admin123')}
                className="px-2.5 py-1.5 rounded-lg bg-sandstoneLight/30 hover:bg-sandstoneLight/50 text-espresso text-[11px] font-medium text-left transition-colors border border-hairline pressable"
              >
                <div className="font-semibold text-espresso">Admin</div>
                <div className="text-[10px] text-taupe truncate">admin / admin123</div>
              </button>
              <button
                type="button"
                onClick={() => fillQuickDemo('teacher', 'teacher123')}
                className="px-2.5 py-1.5 rounded-lg bg-sandstoneLight/30 hover:bg-sandstoneLight/50 text-espresso text-[11px] font-medium text-left transition-colors border border-hairline pressable"
              >
                <div className="font-semibold text-espresso">Teacher</div>
                <div className="text-[10px] text-taupe truncate">teacher / teacher123</div>
              </button>
              <button
                type="button"
                onClick={() => fillQuickDemo('student', 'student123')}
                className="px-2.5 py-1.5 rounded-lg bg-sandstoneLight/30 hover:bg-sandstoneLight/50 text-espresso text-[11px] font-medium text-left transition-colors border border-hairline pressable"
              >
                <div className="font-semibold text-espresso">Student</div>
                <div className="text-[10px] text-taupe truncate">student / student123</div>
              </button>
              <button
                type="button"
                onClick={() => fillQuickDemo('parent', 'parent123')}
                className="px-2.5 py-1.5 rounded-lg bg-sandstoneLight/30 hover:bg-sandstoneLight/50 text-espresso text-[11px] font-medium text-left transition-colors border border-hairline pressable"
              >
                <div className="font-semibold text-espresso">Parent</div>
                <div className="text-[10px] text-taupe truncate">parent / parent123</div>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-taupe select-none">
        <div>MM Education Suite • Version 2.0</div>
        <div className="text-[11px] text-taupeMuted mt-0.5">Designed with minimal craft. All rights reserved.</div>
      </footer>
    </div>
  );
}

