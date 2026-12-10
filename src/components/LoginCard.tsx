/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ShieldCheck, Loader2, Plane, Wallet, AlertCircle } from 'lucide-react';

interface LoginCardProps {
  onLogin: () => void;
}

export default function LoginCard({ onLogin }: LoginCardProps) {
  const [password, setPassword] = useState('');
  const [isLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'coach2020') {
        setErrorMessage(null);
        onLogin();
    } else {
        setErrorMessage('وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵ بدەرەوە.');
    }
  };

  return (
    <div className="min-h-screen coach-banner-bg flex items-center justify-center p-6 selection:bg-[#D4AF37] selection:text-black relative overflow-hidden text-right" dir="rtl">
      {/* Background radial gold glow decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#D4AF37]/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute top-10 right-10 text-[#D4AF37]/10 rotate-12 pointer-events-none hidden md:block">
        <Plane size={240} />
      </div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md px-4 relative z-10"
      >
        <div className="bg-[#122E1F] rounded-3xl p-8 md:p-12 text-white shadow-2xl border-2 border-[#D4AF37]/40 relative overflow-hidden">
          {/* Subtle gold line accents */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
          
          <div className="flex flex-col items-center mb-8 md:mb-10">
            <div className="mb-6 relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="p-3 bg-[#0d2217] rounded-2xl border border-[#D4AF37]/30 shadow-xl"
              >
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="لوگۆی کۆچ تراڤڵ" 
                  className="h-16 md:h-20 w-auto object-contain filter drop-shadow"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>
            
            <h1 className="text-2xl md:text-3xl font-sans font-extrabold tracking-tight text-[#F5DF97] text-center">
              کۆچ تراڤڵ
            </h1>
            <p className="text-[10px] md:text-xs font-sans font-bold text-[#D4AF37] tracking-widest mt-1.5 uppercase">
              COACH TRAVEL CO. • پۆرتاڵی جێبەجێکردن
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {errorMessage && (
              <div className="flex items-center gap-2 bg-red-950/60 border border-red-400/40 text-red-200 px-4 py-3 rounded-xl text-xs font-bold">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            <div className="space-y-2.5">
              <label className="text-xs font-sans font-bold text-emerald-100/80 mr-1">
                وشەی نهێنی چوونەژوورەوە
              </label>
              <div className="relative group">
                 <input 
                    type="password" 
                    placeholder="وشەی نهێنی بنووسە..." 
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    className="w-full bg-[#0d2217] border-2 border-[#D4AF37]/30 rounded-xl px-5 py-4 text-base font-sans font-bold focus:outline-none focus:border-[#D4AF37] transition-all text-white placeholder:text-emerald-100/30"
                  />
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D4AF37]">
                    <ShieldCheck size={20} />
                  </div>
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-4 rounded-xl font-extrabold text-sm uppercase tracking-wide shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <span>چوونەژوورەوە</span>
                  <ArrowRight size={20} className="rotate-180" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#D4AF37]/20 flex flex-col items-center gap-3">
             <Link
               to="/qist-staff"
               className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0d2217] hover:bg-[#1B402B] border border-[#D4AF37]/30 text-[#F5DF97] text-xs font-extrabold transition-colors"
             >
               <Wallet size={15} className="text-[#D4AF37]" />
               <span>چوونەژوورەوەی کارمەندانی قیست</span>
             </Link>
             <p className="text-[10px] text-center text-emerald-100/60 leading-relaxed font-medium">
               ئەم شوێنە پارێزراوە. تەنها کەسانی دەسەڵاتدار دەتوانن بچنە ژوورەوە.
             </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
