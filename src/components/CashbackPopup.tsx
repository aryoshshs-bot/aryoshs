import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Gift, Send, ArrowRight } from 'lucide-react';

const WHATSAPP_NUMBER_DISPLAY = '07703330200';
const WHATSAPP_NUMBER_INTL = '9647703330200';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER_INTL}`;

export default function CashbackPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<'offer' | 'instructions'>('offer');
  const [hasDismissed, setHasDismissed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setHasDismissed(true);
  };

  const handleReopen = () => {
    setStep('offer');
    setIsOpen(true);
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="cashback-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="fixed inset-0 z-[120] flex items-start justify-center pt-[max(0.875rem,env(safe-area-inset-top))] sm:pt-7 px-3 sm:px-4 bg-black/50 backdrop-blur-[2px] overflow-y-auto"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cashback-popup-title"
          >
            <motion.div
              key="cashback-modal"
              initial={{ opacity: 0, y: -28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[440px] sm:max-w-lg rounded-2xl bg-gradient-to-br from-[#EF4444] via-[#C81E1E] to-[#7F1D1D] text-white shadow-[0_24px_64px_-12px_rgba(127,29,29,0.75)] border border-red-300/35 overflow-hidden"
            >
              {/* Subtle top specular rim & warm radial spotlight */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FDE68A]/70 to-transparent" />
              <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-48 w-80 rounded-full bg-[#FCD34D]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -right-20 h-52 w-52 rounded-full bg-black/30 blur-3xl" />

              {/* Diagonal light sheen sweep (compositor-only transform) */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '240%' }}
                transition={{
                  duration: 2.8,
                  repeat: Infinity,
                  repeatDelay: 3.5,
                  ease: 'easeInOut',
                }}
                className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-24 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              />

              {/* Top bar inside popup for clean non-overlapping close affordance */}
              <div className="relative z-20 flex items-center justify-end px-3 pt-3 sm:px-4 sm:pt-3.5">
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="داخستن"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/25 text-white/95 hover:bg-black/40 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="relative z-10 px-5 pb-6 pt-1 sm:px-8 sm:pb-7 sm:pt-1 text-center">
                <AnimatePresence mode="wait">
                  {step === 'offer' ? (
                    <motion.div
                      key="step-offer"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="flex flex-col items-center"
                    >
                      {/* Showcase Numeric Display Block */}
                      <div className="relative mb-5 w-full rounded-xl bg-gradient-to-b from-black/25 to-black/15 border border-[#FDE68A]/35 px-3 py-4 sm:px-5 sm:py-5 shadow-inner">
                        <h2
                          id="cashback-popup-title"
                          className="flex flex-col items-center justify-center gap-1.5"
                        >
                          <span
                            dir="ltr"
                            className="inline-flex items-baseline justify-center gap-1 sm:gap-1.5 whitespace-nowrap select-none"
                          >
                            <span
                              className="text-4xl min-[380px]:text-5xl sm:text-6xl font-black tracking-tight tabular-nums leading-none bg-gradient-to-b from-white via-[#FEF3C7] to-[#F5B82E] bg-clip-text text-transparent drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                            >
                              50,000
                            </span>
                            <span className="text-lg min-[380px]:text-xl sm:text-2xl font-black tracking-wider text-[#FDE68A] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                              IQD
                            </span>
                          </span>

                          <span className="text-lg sm:text-2xl font-extrabold tracking-wide text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
                            کاش باک
                          </span>
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => setStep('instructions')}
                        className="w-full min-h-[48px] px-6 py-3.5 rounded-xl bg-white text-[#B91C1C] font-sans font-black text-base sm:text-lg shadow-[0_10px_25px_-5px_rgba(0,0,0,0.35)] hover:bg-[#FFFBEB] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        بەدەست هێنان
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="step-instructions"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="flex flex-col items-center"
                    >
                      <div
                        dir="ltr"
                        className="mb-3 inline-flex items-baseline gap-1 font-black tabular-nums"
                      >
                        <span className="text-xl sm:text-2xl bg-gradient-to-b from-white via-[#FEF3C7] to-[#F5B82E] bg-clip-text text-transparent">
                          50,000
                        </span>
                        <span className="text-xs sm:text-sm text-[#FDE68A]">IQD</span>
                        <span dir="rtl" className="mr-1.5 text-sm font-bold text-red-100">
                          کاش باک
                        </span>
                      </div>

                      <p
                        id="cashback-popup-title"
                        className="text-base sm:text-xl font-sans font-bold leading-relaxed text-white [text-wrap:balance] mb-6 px-1"
                      >
                        بۆ بەدەست هێنانی کۆدی کاشباک ناوی سییانی بنێرە بۆ واتسئەپی{' '}
                        <span
                          dir="ltr"
                          className="inline-block font-mono font-black tabular-nums tracking-wide text-[#FDE68A] underline decoration-[#FDE68A]/60 underline-offset-4"
                        >
                          {WHATSAPP_NUMBER_DISPLAY}
                        </span>
                      </p>

                      <div className="w-full flex flex-col gap-2.5">
                        <a
                          href={WHATSAPP_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full min-h-[48px] px-6 py-3.5 rounded-xl bg-white text-[#B91C1C] font-sans font-black text-base sm:text-lg shadow-[0_10px_25px_-5px_rgba(0,0,0,0.35)] hover:bg-[#FFFBEB] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                          <Send size={18} />
                          <span>ناردن</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setStep('offer')}
                          className="min-h-[44px] px-4 py-2 text-xs font-bold text-red-100/90 hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ArrowRight size={14} />
                          <span>گەڕانەوە</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Re-open Trigger after Dismissal */}
      <AnimatePresence>
        {!isOpen && hasDismissed && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            onClick={handleReopen}
            dir="rtl"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 sm:bottom-5 sm:right-5 z-[110] min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#DC2626] to-[#991B1B] hover:from-[#EF4444] hover:to-[#B91C1C] text-white font-sans font-black text-xs sm:text-sm shadow-xl border border-[#FDE68A]/40 flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <Gift size={16} className="shrink-0 text-[#FDE68A]" />
            <span dir="ltr" className="tabular-nums text-[#FEF3C7]">50,000IQD</span>
            <span>کاش باک</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
