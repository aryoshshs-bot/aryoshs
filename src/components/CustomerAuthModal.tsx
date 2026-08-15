/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Phone, 
  Lock, 
  ArrowRight, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ShieldCheck, 
  Sparkles,
  UserPlus,
  LogIn
} from 'lucide-react';
import { customerAuthService } from '../lib/customerAuthService';
import { CustomerUser } from '../types';

interface CustomerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: CustomerUser) => void;
  initialMode?: 'signin' | 'signup';
  customTitle?: string;
}

export default function CustomerAuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'signin',
  customTitle
}: CustomerAuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const res = await customerAuthService.signUp(phone, fullName, password);
        if (res.success && res.user) {
          if (onSuccess) onSuccess(res.user);
          onClose();
        } else {
          setError(res.error || 'کێشەیەک ڕوویدا لە دروستکردنی هەژمار');
        }
      } else {
        const res = await customerAuthService.signIn(phone, password);
        if (res.success && res.user) {
          if (onSuccess) onSuccess(res.user);
          onClose();
        } else {
          setError(res.error || 'کێشەیەک ڕوویدا لە چوونەژوورەوە');
        }
      }
    } catch (err: any) {
      setError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md selection:bg-[#D4AF37] selection:text-black" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-md bg-[#122E1F] rounded-3xl p-6 md:p-8 text-white shadow-2xl border-2 border-[#D4AF37]/40 relative overflow-hidden text-right"
      >
        {/* Top Gold Gradient Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          aria-label="داخستن"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#0d2217] border border-[#D4AF37]/40 flex items-center justify-center mb-3 shadow-lg text-[#F5DF97]">
            {mode === 'signup' ? <UserPlus size={28} /> : <LogIn size={28} />}
          </div>
          <h2 className="text-xl md:text-2xl font-black text-[#F5DF97]">
            {customTitle || (mode === 'signup' ? 'دروستکردنی هەژماری نوێ' : 'چوونەژوورەوەی بەکارهێنەر')}
          </h2>
          <p className="text-xs text-emerald-100/70 mt-1 max-w-xs leading-relaxed">
            {mode === 'signup'
              ? 'بۆ کڕین و بەدواداچوونی سیمکارتەکان، هەژمارەکەت بە ژمارە مۆبایل دروستبکە'
              : 'ژمارەی مۆبایل و وشەی نهێنی بنووسە بۆ چوونەژوورەوە'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex bg-[#0d2217] p-1 rounded-xl border border-[#D4AF37]/20 mb-6">
          <button
            type="button"
            onClick={() => { setMode('signin'); setError(null); }}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'signin'
                ? 'bg-[#D4AF37] text-[#0d2217] shadow-md'
                : 'text-emerald-100/70 hover:text-white'
            }`}
          >
            چوونەژوورەوە
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(null); }}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#D4AF37] text-[#0d2217] shadow-md'
                : 'text-emerald-100/70 hover:text-white'
            }`}
          >
            دروستکردنی هەژمار
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 p-3 rounded-xl bg-red-900/40 border border-red-500/50 text-red-200 text-xs flex items-center gap-2.5"
          >
            <AlertCircle size={18} className="shrink-0 text-red-400" />
            <span className="leading-snug">{error}</span>
          </motion.div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold text-emerald-100/80 mb-1.5 mr-1">
                ناوی تەواو
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="ناوی سیانی بنووسە..."
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#0d2217] border border-[#D4AF37]/30 rounded-xl px-4 py-3.5 pl-10 text-sm text-white placeholder:text-emerald-100/30 focus:outline-none focus:border-[#D4AF37] transition-all"
                />
                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]/70" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-emerald-100/80 mb-1.5 mr-1">
              ژمارەی مۆبایل
            </label>
            <div className="relative">
              <input
                type="tel"
                required
                dir="ltr"
                placeholder="0770 333 0200"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#0d2217] border border-[#D4AF37]/30 rounded-xl px-4 py-3.5 pl-10 text-sm text-white placeholder:text-emerald-100/30 focus:outline-none focus:border-[#D4AF37] transition-all text-left font-mono"
              />
              <Phone size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]/70" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-emerald-100/80 mb-1.5 mr-1">
              وشەی نهێنی
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0d2217] border border-[#D4AF37]/30 rounded-xl px-4 py-3.5 pl-10 text-sm text-white placeholder:text-emerald-100/30 focus:outline-none focus:border-[#D4AF37] transition-all"
              />
              <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]/70" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-3.5 rounded-xl font-black text-sm uppercase tracking-wide shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <>
                <span>{mode === 'signup' ? 'دروستکردنی هەژمار و بەردەوامبوون' : 'چوونەژوورەوە'}</span>
                <ArrowRight size={18} className="rotate-180" />
              </>
            )}
          </button>
        </form>

        {/* Security Badge Note */}
        <div className="mt-6 pt-4 border-t border-[#D4AF37]/15 flex items-center justify-center gap-2 text-[11px] text-emerald-100/50">
          <ShieldCheck size={14} className="text-[#D4AF37]" />
          <span>زانیارییەکانت بە شێوەیەکی پارێزراو هەڵدەگیرێن</span>
        </div>
      </motion.div>
    </div>
  );
}
