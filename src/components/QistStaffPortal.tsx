import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { QistStaffAccount } from '../types';
import { qistService } from '../lib/qistService';
import QistContractsManager from './QistContractsManager';

export default function QistStaffPortal() {
  const navigate = useNavigate();
  // Keep authenticated staff session strictly in React memory (never localStorage/sessionStorage)
  const [activeStaff, setActiveStaff] = useState<QistStaffAccount | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);
    try {
      const result = await qistService.authenticateStaff(username, password);
      if (result.success && 'staff' in result) {
        setActiveStaff(result.staff);
        setPassword('');
      } else if ('error' in result) {
        setLoginError(result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setActiveStaff(null);
    setUsername('');
    setPassword('');
    setLoginError(null);
  };

  if (!activeStaff) {
    return (
      <div
        className="min-h-screen coach-banner-bg flex items-center justify-center p-4 sm:p-6 relative overflow-hidden"
        dir="rtl"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] bg-[#D4AF37]/10 blur-[130px] rounded-full pointer-events-none" />

        <button
          type="button"
          onClick={() => navigate('/')}
          className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#122E1F]/90 hover:bg-[#1B402B] text-[#F5DF97] border border-[#D4AF37]/30 text-xs font-bold shadow-lg cursor-pointer transition-colors"
        >
          <Home size={14} />
          <span>پەڕەی سەرەکی</span>
        </button>

        <div className="w-full max-w-md relative z-10">
          <div className="bg-[#122E1F] rounded-3xl p-7 sm:p-10 text-white shadow-2xl border-2 border-[#D4AF37]/35 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

            <div className="flex flex-col items-center mb-8">
              <div className="p-3 bg-[#0d2217] rounded-2xl border border-[#D4AF37]/30 shadow-xl mb-5">
                <img
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png"
                  alt="لوگۆی کۆچ تراڤڵ"
                  className="h-14 sm:h-16 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-[#F5DF97] text-center">
                پۆرتاڵی کارمەندانی قیست
              </h1>
              <p className="text-xs font-bold text-[#D4AF37] tracking-wide mt-1 text-center">
                COACH TRAVEL • بەشی قیستی موچەخۆران
              </p>
            </div>

            {loginError && (
              <div className="mb-5 flex items-center gap-2.5 bg-red-950/60 border border-red-400/40 text-red-200 px-4 py-3 rounded-xl text-xs font-bold">
                <AlertCircle size={16} className="shrink-0 text-red-300" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-emerald-100/80">
                  ناوی بەکارهێنەر (Username)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    className="w-full bg-[#0d2217] border-2 border-[#D4AF37]/30 focus:border-[#D4AF37] rounded-xl pl-4 pr-11 py-3.5 text-sm font-mono font-bold text-white placeholder:text-emerald-100/30 focus:outline-none text-left"
                  />
                  <User
                    size={18}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-emerald-100/80">
                  وشەی نهێنی (Password)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    dir="ltr"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#0d2217] border-2 border-[#D4AF37]/30 focus:border-[#D4AF37] rounded-xl pl-11 pr-11 py-3.5 text-sm font-mono font-bold text-white placeholder:text-emerald-100/30 focus:outline-none text-left"
                  />
                  <Lock
                    size={18}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-200/70 hover:text-white p-1 cursor-pointer"
                    aria-label="پیشاندانی وشەی نهێنی"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] min-h-[48px] rounded-xl font-extrabold text-sm shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    <span>چوونەژوورەوە</span>
                    <ArrowRight size={18} className="rotate-180" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-[#D4AF37]/20 flex items-center justify-center gap-2 text-[11px] text-emerald-100/65">
              <ShieldCheck size={14} className="text-[#D4AF37]" />
              <span>تەنها بۆ کارمەندانی تۆمارکراوی بەشی قیستی کۆچ تراڤڵ</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5]" dir="rtl">
      {/* Staff Portal Header */}
      <header className="sticky top-0 z-30 bg-[#122E1F] text-white border-b border-[#D4AF37]/30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png"
              alt="کۆچ تراڤڵ"
              className="h-9 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="font-extrabold text-sm sm:text-base text-[#F5DF97] truncate">
                پانێڵی کارمەندانی قیست
              </div>
              <div className="text-[11px] text-emerald-100/70 truncate">
                {activeStaff.fullName}
                {activeStaff.branch ? ` · ${activeStaff.branch}` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Home size={14} />
              <span>ماڵپەڕ</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <LogOut size={14} />
              <span>چوونەدەرەوە</span>
            </button>
          </div>
        </div>
      </header>

      {/* Operational Workspace */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <QistContractsManager
          actorId={activeStaff.id}
          actorName={activeStaff.fullName}
          canDelete={false}
        />
      </main>
    </div>
  );
}
