'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../../core/auth/AuthContext';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { useToast } from '../../../components/ui/Toast';
import {
  Lock,
  User,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface DemoPersona {
  role: string;
  username: string;
  pass: string;
  badge: string;
}

const DEMO_PERSONAS: DemoPersona[] = [
  { role: 'School Admin', username: 'admin', pass: 'admin123', badge: 'Admin' },
  { role: 'Principal', username: 'principal', pass: 'principal123', badge: 'Leadership' },
  { role: 'Teacher', username: 'teacher', pass: 'teacher123', badge: 'Educator' },
  { role: 'Student', username: 'student', pass: 'student123', badge: 'Learner' },
  { role: 'Parent', username: 'parent', pass: 'parent123', badge: 'Family' },
  { role: 'Finance Admin', username: 'accountant', pass: 'accountant123', badge: 'Finance' },
];

export default function LoginPage() {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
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

  const handleSelectPersona = (p: DemoPersona) => {
    setSelectedPersona(p.username);
    setUsernameOrEmail(p.username);
    setPassword(p.pass);
    setErrorMsg(null);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between font-sans text-white overflow-x-hidden select-none">
      {/* 1. Cinematic Full-Bleed Campus Background Photo */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Animated Campus Photo with subtle Ken Burns motion */}
        <motion.div
          animate={{
            scale: [1, 1.04, 1],
            x: [0, -10, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 w-full h-full"
        >
          <Image
            src="/school-campus.jpg"
            alt="M M Public School Campus"
            fill
            priority
            className="object-cover object-center filter brightness-[0.8] contrast-[1.05]"
          />
        </motion.div>

        {/* Cinematic Vignette Overlays for Contrast & Atmospheric Warmth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/50 mix-blend-multiply" />
        <div className="absolute inset-0 bg-[#76533E]/10 mix-blend-color" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(0,0,0,0.6)_100%)]" />
      </div>

      {/* 2. Top Header Navigation (Sitting In the Corners) */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex items-center justify-between w-full px-6 sm:px-10 md:px-12 pt-6 sm:pt-8"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xl text-white flex items-center justify-center font-bold text-sm tracking-wider shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_4px_12px_rgba(0,0,0,0.15)] border border-white/35">
            MM
          </div>
          <div>
            <div className="font-semibold text-white text-base tracking-tight drop-shadow-md flex items-center gap-2">
              <span>M M Public School</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-md border border-white/30 shadow-xs">
                <ShieldCheck className="w-3 h-3 text-emerald-300" />
                CBSE Affiliated
              </span>
            </div>
            <div className="text-[11px] text-white/80 font-medium drop-shadow-sm">MM Education Suite • Institutional Portal</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-xs text-white/95 font-medium bg-black/35 backdrop-blur-xl px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.2)]">
          <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
          <span><span className="hidden sm:inline">Academic Session </span>2026–2027</span>
        </div>
      </motion.header>

      {/* 3. Center Pure Glassmorphic Login Card (Ultra Glass Theme) */}
      <main className="relative z-10 w-full max-w-[680px] mx-auto my-auto px-4 sm:px-6 py-6 sm:py-8">
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 220,
            damping: 24,
            mass: 0.85,
          }}
          className="relative bg-gradient-to-br from-white/32 via-white/20 to-white/12 backdrop-blur-2xl rounded-3xl border border-white/40 shadow-[inset_0_1px_1px_0_rgba(255,255,255,0.7),0_25px_60px_-10px_rgba(0,0,0,0.45)] p-7 sm:p-10 text-white overflow-hidden ring-1 ring-white/20"
        >
          {/* Internal Ambient Glass Refraction Highlights */}
          <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-white/25 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-amber-200/10 blur-3xl pointer-events-none" />
          <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/85 to-transparent pointer-events-none" />

          {/* Monogram Badge & Title Header */}
          <div className="text-center mb-6 relative z-10">
            <motion.div
              whileHover={{ scale: 1.08, rotate: 2 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-xl text-white mx-auto mb-3.5 flex items-center justify-center font-bold text-lg shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_8px_20px_rgba(0,0,0,0.25)] border border-white/50 ring-4 ring-white/15 cursor-pointer"
            >
              MM
            </motion.div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
              Institutional Sign In
            </h1>
            <p className="text-xs text-white/90 mt-1 leading-relaxed font-medium drop-shadow-sm">
              Sign in with your verified institutional account credentials.
            </p>
          </div>

          {/* Animated Error Banner */}
          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  x: [0, -6, 6, -4, 4, 0],
                }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="mb-4 p-3.5 rounded-xl bg-red-600/85 backdrop-blur-md border border-white/30 flex items-start gap-2.5 text-xs text-white shadow-lg relative z-10"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-white" />
                <div className="leading-relaxed font-semibold drop-shadow-xs">{errorMsg}</div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
            <Input
              label="Username or Official Email"
              labelClassName="text-white font-semibold text-xs tracking-wider drop-shadow-xs"
              type="text"
              placeholder="e.g. admin or priya.sharma"
              value={usernameOrEmail}
              onChange={e => {
                setUsernameOrEmail(e.target.value);
                setSelectedPersona(null);
              }}
              leftIcon={<User className="w-4 h-4 text-white/80" />}
              className="bg-white/18 backdrop-blur-xl text-white placeholder:text-white/60 border-white/35 focus:bg-white/28 focus:border-white focus:ring-2 focus:ring-white/30 rounded-xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]"
              autoComplete="username"
              required
            />

            <Input
              label="Security Password"
              labelClassName="text-white font-semibold text-xs tracking-wider drop-shadow-xs"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••••••"
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                setSelectedPersona(null);
              }}
              leftIcon={<Lock className="w-4 h-4 text-white/80" />}
              className="bg-white/18 backdrop-blur-xl text-white placeholder:text-white/60 border-white/35 focus:bg-white/28 focus:border-white focus:ring-2 focus:ring-white/30 rounded-xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  className="p-1 rounded text-white/80 hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
              autoComplete="current-password"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="group relative w-full overflow-hidden flex items-center justify-center gap-2 bg-gradient-to-r from-[#76533E] via-[#86593F] to-[#9E6E50] hover:from-[#5C3E2D] hover:to-[#76533E] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_10px_25px_rgba(118,83,62,0.45)] border border-white/35 transition-all pressable rounded-xl font-semibold text-sm mt-1"
              isLoading={isSubmitting}
            >
              <span>Sign In</span>
              {!isSubmitting && (
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              )}
            </Button>
          </form>

          {/* Quick Demonstration Personas */}
          <div className="mt-6 pt-5 border-t border-white/25 relative z-10">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/90 drop-shadow-xs">
                Quick Role Demo Credentials
              </span>
              <span className="text-[10px] text-white/70">Click to fill</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {DEMO_PERSONAS.map(p => {
                const isSelected = selectedPersona === p.username;

                return (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => handleSelectPersona(p)}
                    className={`relative p-3 rounded-xl text-left transition-all border backdrop-blur-xl pressable ${
                      isSelected
                        ? 'bg-white/38 border-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_6px_18px_rgba(0,0,0,0.2)] text-white ring-2 ring-white/60'
                        : 'bg-white/15 hover:bg-white/25 border-white/30 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="font-semibold text-xs text-white truncate drop-shadow-sm">{p.role}</div>
                      {isSelected ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <span className="text-[9px] font-medium text-white/95 bg-white/25 backdrop-blur-xs px-1.5 py-0.2 rounded-full border border-white/25 shrink-0 shadow-2xs">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-white/85 truncate mt-1 font-mono drop-shadow-xs">
                      {p.username} / {p.pass}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </main>

      {/* 4. Footer */}
      <footer className="relative z-10 text-center text-xs text-white/70 select-none py-2 drop-shadow-sm">
        <div className="font-medium">M M Public School • Powered by MM Education Suite 2.0</div>
        <div className="text-[11px] text-white/50 mt-0.5">
          Everything your school needs. Beautifully connected.
        </div>
      </footer>
    </div>
  );
}
