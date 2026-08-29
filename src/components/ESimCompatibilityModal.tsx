/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  Smartphone, 
  CheckCircle2, 
  X, 
  ShieldAlert, 
  PhoneCall, 
  Apple, 
  HelpCircle,
  ArrowLeft,
  Lock,
  Copy,
  Check
} from 'lucide-react';
import { ESimPlan } from '../types';
import { COUNTRY_NAMES_KU } from '../lib/esimService';

interface ESimCompatibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  plan: ESimPlan | null;
}

export default function ESimCompatibilityModal({
  isOpen,
  onClose,
  onConfirm,
  plan
}: ESimCompatibilityModalProps) {
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen || !plan) return null;

  const countryNameKu = COUNTRY_NAMES_KU[plan.country] || plan.country;

  const handleCopyUSSD = () => {
    navigator.clipboard.writeText('*#06#');
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleProceed = () => {
    onConfirm();
  };

  return (
    <AnimatePresence>
      <div 
        id="esim-compatibility-modal"
        className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-y-auto"
        dir="rtl"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border-2 border-amber-500/40 relative my-auto text-right text-[#0F2218] overflow-hidden max-h-[92vh] flex flex-col"
        >
          {/* Top Warning Gradient Stripe */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500" />

          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle size={26} className="animate-pulse" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-[#0F2218] leading-tight">
                  ئاگاداریی گرنگ پێش کڕینی eSIM
                </h3>
                <p className="text-xs text-amber-800 font-bold mt-0.5">
                  پشکنینی مۆبایل بۆ پاکێجی {countryNameKu} ({plan.data} {plan.dataUnit})
                </p>
              </div>
            </div>

            <button
              id="close-compatibility-modal-btn"
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
              aria-label="داخستن"
            >
              <X size={20} />
            </button>
          </div>

          {/* Scrollable Content Body */}
          <div className="overflow-y-auto pr-1 pl-1 py-4 space-y-4 text-xs">
            
            {/* Disclaimer / Not Responsible Notice Box */}
            <div className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-4 space-y-2 text-rose-950 shadow-xs">
              <div className="flex items-center gap-2 font-black text-rose-700 text-xs sm:text-sm">
                <ShieldAlert size={18} className="shrink-0 text-rose-600" />
                <span>مەرجی بەرپرسیارێتی و گەڕاندنەوەی پارە:</span>
              </div>
              <p className="leading-relaxed font-bold text-rose-900/90 text-[11.5px] sm:text-xs">
                تکایە دڵنیابە لەوەی مۆبایلەکەت پشتگیری لە تەکنەلۆژیای <strong>eSIM</strong> دەکات و قفڵی تۆڕ نییە (Carrier Unlocked).
              </p>
              <div className="bg-white/80 p-2.5 rounded-xl border border-rose-200 text-rose-950 font-black text-[11px] leading-relaxed">
                ⚠️ بەهۆی سروشتی دیجیتاڵیی کۆدەکانی eSIM، پاش ناردنی کۆدەکە <span className="underline decoration-rose-500">کۆمپانیامان هیچ بەرپرسیارێتییەک لە ئەستۆ ناگرێت ئەگەر مۆبایلەکەت پشتگیری نەکات</span> و بڕی پارەی دراو ناگەڕێندرێتەوە.
              </div>
            </div>

            {/* How to check instructions */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-black text-[#122E1F] text-xs sm:text-sm">
                <Smartphone size={17} className="text-[#D4AF37]" />
                <span>چۆن بزانم مۆبایلەکەم لە eSIM پشتگیری دەکات؟</span>
              </div>

              {/* 1. Quick Universal Dial Code Method */}
              <div className="bg-[#122E1F]/5 p-3.5 rounded-2xl border border-[#122E1F]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#122E1F] flex items-center gap-1.5">
                    <PhoneCall size={14} className="text-emerald-700" />
                    ١. خێراترین ڕێگا بۆ هەموو مۆبایلەکان:
                  </span>
                  <button
                    onClick={handleCopyUSSD}
                    className="flex items-center gap-1 text-[10px] bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer"
                  >
                    {copiedCode ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                    <span>{copiedCode ? 'کۆپیکرا!' : 'کۆپیکردنی کۆد'}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm bg-white px-3 py-1 rounded-lg border border-[#122E1F]/20 text-[#122E1F]" dir="ltr">
                    *#06#
                  </span>
                  <span className="text-[11px] text-gray-700 font-medium leading-tight">
                    لە بەشی ژمارە لێدانی مۆبایلەکەت ئەم کۆدە لێبدە.
                  </span>
                </div>
                <p className="text-[11px] text-emerald-900 bg-emerald-50 p-2 rounded-lg border border-emerald-100 font-medium leading-relaxed">
                  ✅ ئەگەر ژمارەی <strong>EID</strong> (کۆدێکی ٣٢ ژمارەیی یان بارکۆد) لەسەر شاشەکە دەرکەوت، ئەوا مۆبایلەکەت <strong>پشتگیری لە eSIM دەکات</strong>. ئەگەر EID دەرنەکەوت پشتگیری ناکات.
                </p>
              </div>

              {/* 2. Platform Specific Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                
                {/* iPhone check */}
                <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-1.5">
                  <div className="font-black text-[#122E1F] flex items-center gap-1.5 text-[11px]">
                    <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px]">🍎</span>
                    <span>بۆ ئایفۆن (iPhone):</span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed font-medium">
                    بچۆ بۆ <strong>Settings &gt; Cellular</strong> (یان Mobile Data)، ئەگەر بژاردەی <strong>Add eSIM</strong> یان <strong>Set Up Cellular</strong> هەبوو پشتگیری دەکات.
                  </p>
                  <p className="text-[10px] text-gray-500 font-bold pt-1 border-t border-gray-200 flex items-center gap-1">
                    <Lock size={11} className="shrink-0 text-amber-600" />
                    لە General &gt; About دەبێت Carrier Lock: No SIM restrictions بێت.
                  </p>
                </div>

                {/* Samsung / Android check */}
                <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-1.5">
                  <div className="font-black text-[#122E1F] flex items-center gap-1.5 text-[11px]">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">🤖</span>
                    <span>سامسۆنگ و ئەندرۆید:</span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed font-medium">
                    بچۆ بۆ <strong>Settings &gt; Connections &gt; SIM manager</strong> (یان Network &gt; SIMs)، ئەگەر بژاردەی <strong>Add eSIM</strong> هەبوو پشتگیری دەکات.
                  </p>
                  <p className="text-[10px] text-gray-500 font-bold pt-1 border-t border-gray-200">
                    مۆدێلە نوێیەکانی زنجیرەی S20 بەسەرەوە، Note 20، Z Flip/Fold پشتگیری دەکەن.
                  </p>
                </div>

              </div>

            </div>

            {/* Acknowledgment Checkbox */}
            <div 
              onClick={() => setHasAcknowledged(!hasAcknowledged)}
              className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 select-none ${
                hasAcknowledged 
                  ? 'bg-emerald-50/80 border-emerald-500 text-emerald-950' 
                  : 'bg-amber-50/50 border-amber-300 text-amber-950 hover:bg-amber-50'
              }`}
            >
              <input
                type="checkbox"
                id="ack-esim-support"
                checked={hasAcknowledged}
                onChange={(e) => setHasAcknowledged(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300 cursor-pointer shrink-0"
              />
              <label htmlFor="ack-esim-support" className="text-[11.5px] font-black leading-snug cursor-pointer">
                مۆبایلەکەمم پشکنیوە و دڵنیام لەوەی پشتگیری لە eSIM دەکات، هەروەها ئاگاداری مەرجی بەرپرسیارێتی و نەگەڕاندنەوەی پارەم.
              </label>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row gap-2 shrink-0">
            <button
              id="confirm-esim-proceed-btn"
              onClick={handleProceed}
              className={`flex-1 py-3 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer ${
                hasAcknowledged
                  ? 'bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97]'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              <CheckCircle2 size={16} className={hasAcknowledged ? "text-[#F5DF97]" : "text-white"} />
              <span>دڵنیام مۆبایلەکەم پشتگیری دەکات - بەردەوام بە</span>
            </button>

            <button
              id="cancel-compatibility-btn"
              onClick={onClose}
              className="py-3 px-5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              پاشگەزبوونەوە
            </button>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
