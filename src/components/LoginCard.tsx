/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, ArrowRight, ShieldCheck, Loader2, Plane } from 'lucide-react';

interface LoginCardProps {
  onLogin: (password: string) => void;
}

export default function LoginCard({ onLogin }: LoginCardProps) {
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate auth check
    setTimeout(() => {
      onLogin(password);
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-6 selection:bg-brand-accent selection:text-white relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-brand-accent/5 blur-[120px] rounded-full pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-white rounded-2xl p-10 text-brand-text shadow-2xl border border-brand-border">
          <div className="flex flex-col items-center mb-10">
            <div className="mb-6 relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="Coach Travel Logo" 
                  className="h-24 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>
            <h1 className="text-3xl font-sans font-black tracking-tighter text-brand-text text-center uppercase">Coach Travel</h1>
            <p className="text-[10px] font-mono opacity-40 uppercase tracking-[0.5em] mt-2">Executive Portal</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono opacity-40 uppercase tracking-widest ml-1">Archive Security Key</label>
              <div className="relative group">
                 <input 
                    type="password" 
                    placeholder="ENTER PACKAGE TOKEN" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-brand-surface border border-brand-border rounded-lg px-5 py-4 text-sm font-mono focus:outline-none focus:border-brand-accent/50 transition-all text-brand-text placeholder:text-brand-muted/20"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20 group-focus-within:opacity-100 transition-opacity text-brand-accent">
                    <ShieldCheck size={18} />
                  </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white py-4 rounded-lg font-bold text-xs uppercase tracking-widest shadow-xl shadow-amber-900/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <>
                  Connect to Vault
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-12 pt-8 border-t border-brand-border flex flex-col items-center gap-5">
             <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-mono opacity-30 uppercase tracking-widest">Neural Encryption Link Active</span>
             </div>
             <p className="text-[9px] text-center opacity-25 leading-relaxed font-medium uppercase tracking-tighter">
               Restricted environment. Unauthorized access attempts are monitored and recorded 
               per protocol 74-alpha.
             </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
