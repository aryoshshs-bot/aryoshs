/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Building2, 
  User, 
  Briefcase, 
  Calendar, 
  Share2, 
  Printer, 
  Copy, 
  Check, 
  ArrowRight, 
  ExternalLink, 
  Phone, 
  MessageSquare,
  Award,
  Lock,
  Globe
} from 'lucide-react';
import { motion } from 'motion/react';
import { EmployeeVerification } from '../types';
import { employeeService, buildVerificationUrl } from '../lib/employeeService';

export default function EmployeeVerificationPage() {
  const { code: paramCode } = useParams<{ code?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Support route param (/verify-employee/:code) OR query param (?verify_emp=... or ?code=...)
  const queryCode = searchParams.get('verify_emp') || searchParams.get('emp') || searchParams.get('code');
  const targetCode = paramCode || queryCode || '';

  const [employee, setEmployee] = useState<EmployeeVerification | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [searchCodeInput, setSearchCodeInput] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!targetCode) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const found = await employeeService.getEmployeeByCode(targetCode);
        if (isMounted) {
          setEmployee(found);
        }
      } catch (err) {
        console.error('Failed to load employee verification:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [targetCode]);

  const handleCopyLink = () => {
    if (!targetCode) return;
    const url = buildVerificationUrl(targetCode);
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCodeInput.trim()) {
      navigate(`/verify-employee/${encodeURIComponent(searchCodeInput.trim().toUpperCase())}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d2217] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#0d2217]" dir="rtl">
      
      {/* Official Top Navigation Bar */}
      <header className="w-full bg-[#122E1F]/90 backdrop-blur-md border-b border-[#D4AF37]/30 py-3.5 px-4 md:px-12 flex items-center justify-between shadow-lg sticky top-0 z-50">
        <div className="flex items-center gap-3 md:gap-4 cursor-pointer" onClick={() => navigate('/')}>
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="Coach Travel Logo" 
            className="h-10 md:h-12 w-auto object-contain filter drop-shadow hover:scale-105 transition-transform"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col border-r border-[#D4AF37]/40 pr-3 md:pr-4">
            <span className="text-base md:text-lg text-white font-black tracking-tight leading-none">کۆچ تراڤڵ</span>
            <span className="text-[9px] text-[#D4AF37] font-bold tracking-widest uppercase mt-0.5">COACH TRAVEL CO.</span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#1B402B] rounded-full border border-[#D4AF37]/30 text-xs text-[#F5DF97] font-bold">
            <ShieldCheck size={14} className="text-[#D4AF37]" />
            <span>سیستەمی فەرمی پشتڕاستکردنەوە</span>
          </div>

          <button
            onClick={() => navigate('/')}
            className="px-3.5 py-2 bg-[#1B402B] hover:bg-[#D4AF37] hover:text-[#0d2217] text-[#F5DF97] rounded-xl text-xs font-bold border border-[#D4AF37]/30 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <span>گەڕانەوە بۆ ماڵپەڕ</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8 flex flex-col justify-center">
        
        {/* State 1: Loading */}
        {isLoading && (
          <div className="bg-[#122E1F] border-2 border-[#D4AF37]/40 rounded-3xl p-12 text-center shadow-2xl space-y-4 my-8">
            <div className="w-16 h-16 border-4 border-[#D4AF37]/30 border-t-[#D4AF37] rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-black text-[#F5DF97]">خەریکی پشکنین و پشتڕاستکردنەوەیە...</h2>
            <p className="text-xs text-emerald-100/70 font-bold max-w-md mx-auto">
              تکایە چاوەڕوانبە، سیستەم پەیوەندی بە بنکەدراوەی فەرمی کۆچ تراڤڵەوە دەکات بۆ سەلماندنی ناسنامەی کارمەند.
            </p>
          </div>
        )}

        {/* State 2: Found and Active */}
        {!isLoading && employee && employee.status === 'active' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-6 bg-gradient-to-b from-[#163625] to-[#10291C] border-2 border-[#D4AF37] rounded-3xl shadow-2xl overflow-hidden relative"
          >
            {/* Top Verification Ribbon */}
            <div className="bg-gradient-to-r from-emerald-600 via-[#1B5E20] to-emerald-600 p-4 text-center border-b border-[#D4AF37]/50 relative">
              <div className="flex items-center justify-center gap-2 text-[#F5DF97] font-black text-sm md:text-base uppercase tracking-wide">
                <ShieldCheck size={22} className="text-[#D4AF37] shrink-0" />
                <span>پشتڕاستکراوەی فەرمی کۆچ تراڤڵ (Official Verified Employee)</span>
              </div>
              <p className="text-[11px] text-emerald-100 font-bold mt-0.5">
                ئەم کەسە کارمەندی ڕێگەپێدراو و فەرمی کۆمپانیای کۆچ تراڤڵە بۆ گەشتوگوزار و فڕۆکەوانی
              </p>
            </div>

            {/* Official Certificate Card Body */}
            <div className="p-6 md:p-10 space-y-8 relative">
              
              {/* Watermark Logo in Background */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="Watermark" 
                  className="w-96 h-auto"
                />
              </div>

              {/* Main Employee Spotlight */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#D4AF37]/20 relative z-10">
                <div className="flex items-center gap-5 text-center md:text-right">
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-gradient-to-br from-[#1B402B] to-[#122E1F] border-2 border-[#D4AF37] flex items-center justify-center shadow-xl shrink-0 text-[#D4AF37]">
                    <User size={44} />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-black mb-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>کارمەندی چالاک و فەرمی (Active)</span>
                    </div>
                    <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight">
                      {employee.fullName}
                    </h1>
                    <p className="text-sm md:text-base text-[#D4AF37] font-extrabold mt-1">
                      {employee.roleTitle || 'کارمەندی فەرمی'} • {employee.department || 'بەشی گەشتوگوزار'}
                    </p>
                  </div>
                </div>

                {/* Gold Seal / Badge */}
                <div className="flex flex-col items-center justify-center p-4 bg-[#122E1F] rounded-2xl border-2 border-[#D4AF37]/60 shadow-lg text-center shrink-0 min-w-[170px]">
                  <Award size={36} className="text-[#D4AF37] mb-1.5" />
                  <span className="text-[10px] text-emerald-200 font-bold uppercase tracking-widest">کۆدی فەرمی کارمەند</span>
                  <span className="text-sm md:text-base font-black font-mono text-[#F5DF97] tracking-wider mt-0.5">
                    {employee.code}
                  </span>
                </div>
              </div>

              {/* Verification Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 relative z-10">
                
                {/* 1. Company */}
                <div className="bg-[#122E1F]/70 p-4 rounded-2xl border border-[#D4AF37]/20">
                  <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-extrabold mb-1">
                    <Building2 size={15} />
                    <span>کۆمپانیا</span>
                  </div>
                  <div className="text-sm font-bold text-white">کۆچ تراڤڵ (Coach Travel)</div>
                  <div className="text-[10px] text-emerald-100/60 mt-0.5">بۆ گەشتوگوزار و فڕۆکەوانی</div>
                </div>

                {/* 2. Department & Role */}
                <div className="bg-[#122E1F]/70 p-4 rounded-2xl border border-[#D4AF37]/20">
                  <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-extrabold mb-1">
                    <Briefcase size={15} />
                    <span>پۆست و ناونیشان</span>
                  </div>
                  <div className="text-sm font-bold text-white">{employee.roleTitle || 'کارمەند'}</div>
                  <div className="text-[10px] text-emerald-100/60 mt-0.5">{employee.department || 'گشتی'}</div>
                </div>

                {/* 3. Issue Date */}
                <div className="bg-[#122E1F]/70 p-4 rounded-2xl border border-[#D4AF37]/20">
                  <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-extrabold mb-1">
                    <Calendar size={15} />
                    <span>ڕێکەوتی دەرچوون</span>
                  </div>
                  <div className="text-sm font-bold font-mono text-white">
                    {new Date(employee.issuedDate).toLocaleDateString('ku-IQ', { dateStyle: 'long' })}
                  </div>
                  <div className="text-[10px] text-emerald-100/60 mt-0.5">پشتڕاستکراوە بە شێوازی دیجیتاڵی</div>
                </div>

                {/* Optional Phone */}
                {employee.phone && (
                  <div className="bg-[#122E1F]/70 p-4 rounded-2xl border border-[#D4AF37]/20">
                    <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-extrabold mb-1">
                      <Phone size={15} />
                      <span>ژمارەی مۆبایل / پەیوەندی</span>
                    </div>
                    <div className="text-sm font-bold font-mono text-white" dir="ltr">{employee.phone}</div>
                  </div>
                )}

                {/* Verification Authority */}
                <div className="bg-[#122E1F]/70 p-4 rounded-2xl border border-[#D4AF37]/20 col-span-1 sm:col-span-2">
                  <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-extrabold mb-1">
                    <CheckCircle2 size={15} />
                    <span>دەسەڵاتی پشتڕاستکەرەوە</span>
                  </div>
                  <div className="text-xs font-bold text-emerald-100">
                    {employee.verifiedBy || 'کۆمپانیای کۆچ تراڤڵ (Coach Travel Management)'}
                  </div>
                  {employee.notes && (
                    <div className="text-[11px] text-gray-300 mt-1 italic">
                      "{employee.notes}"
                    </div>
                  )}
                </div>
              </div>

              {/* Official Disclaimer Banner */}
              <div className="bg-[#1B402B]/60 p-4 rounded-2xl border border-emerald-500/30 flex items-start gap-3 relative z-10 text-xs text-emerald-100/90 leading-relaxed">
                <Lock size={18} className="text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#F5DF97] block mb-1">بەڵگەنامەی پارێزراوی فەرمی:</strong>
                  ئەم بەستەرە و زانیارییانەی سەرەوە ڕاستەوخۆ بە بنکەدراوەی فەرمی کۆمپانیای کۆچ تراڤڵ بەستراونەتەوە. 
                  هەر جۆرە کۆپیکردن یان دەستکاریکردنێک پێچەوانەی یاسایە. ئێوە لە ڕێگەی ئەم بەستەرەوە دڵنیا دەبنەوە کە مامەڵە لەگەڵ کارمەندی فەرمی دەکەن.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#D4AF37]/20 relative z-10">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-4 py-2.5 bg-[#1B402B] hover:bg-[#D4AF37] hover:text-[#0d2217] text-[#F5DF97] border border-[#D4AF37]/40 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-sm"
                  >
                    {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    <span>{copied ? 'بەستەر کۆپیکرا!' : 'کۆپیکردنی بەستەری پشتڕاستکردنەوە'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <Printer size={16} />
                    <span>چاپکردن (Print)</span>
                  </button>
                </div>

                {/* Direct WhatsApp Verification */}
                <a
                  href={`https://wa.me/9647703330200?text=${encodeURIComponent(`سڵاو کۆچ تراڤڵ، سەبارەت بە پشتڕاستکردنەوەی فەرمی کارمەند (${employee.fullName}) بە کۆدی (${employee.code})...`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer"
                >
                  <MessageSquare size={16} />
                  <span>پشتڕاستکردنەوە لە ڕێی واتسئەپی فەرمی</span>
                </a>
              </div>

            </div>
          </motion.div>
        )}

        {/* State 3: Found but Inactive */}
        {!isLoading && employee && employee.status === 'inactive' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-6 bg-[#1A1F16] border-2 border-amber-500/60 rounded-3xl p-8 shadow-2xl text-center space-y-6"
          >
            <div className="w-20 h-20 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center mx-auto border border-amber-500/30">
              <AlertTriangle size={44} />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-black mb-2">
                ناچالاککراوە (Inactive / Suspended)
              </span>
              <h2 className="text-2xl md:text-3xl font-black text-white">{employee.fullName}</h2>
              <p className="text-sm text-gray-400 font-mono mt-1">کۆدی کارمەند: {employee.code}</p>
            </div>
            <div className="bg-[#122E1F] p-4 rounded-2xl border border-amber-500/30 max-w-lg mx-auto text-xs text-amber-100 leading-relaxed">
              ئەم بەڵگەنامەیە لە ئێستادا لە سیستەمی کۆچ تراڤڵ ناچالاک کراوە یان کارمەندەکە دەستلەکارکێشاوەیە. 
              تکایە بۆ دڵنیابوونەوە پەیوەندی بە بەڕێوەبەرایەتی فەرمی کۆچ تراڤڵەوە بکەن.
            </div>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="px-6 py-2.5 bg-[#D4AF37] text-[#0d2217] font-black rounded-xl text-xs hover:bg-[#b59228] transition-colors cursor-pointer"
              >
                گەڕانەوە بۆ ماڵپەڕ
              </button>
            </div>
          </motion.div>
        )}

        {/* State 4: Invalid Code or Not Found */}
        {!isLoading && (!employee || !targetCode) && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-6 bg-[#161214] border-2 border-rose-500/40 rounded-3xl p-8 md:p-12 shadow-2xl text-center space-y-6"
          >
            <div className="w-20 h-20 bg-rose-500/10 text-rose-400 rounded-full flex items-center justify-center mx-auto border border-rose-500/30">
              <XCircle size={44} />
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-black text-white">
                {targetCode ? 'هیچ کارمەندێک بەم کۆدە نەدۆزرایەوە' : 'سیستەمی پشتڕاستکردنەوەی کارمەندان'}
              </h2>
              <p className="text-xs md:text-sm text-gray-400 mt-2 max-w-md mx-auto">
                {targetCode ? (
                  <>کۆدی (<span className="font-mono text-rose-400 font-bold">{targetCode}</span>) لە بنکەدراوەی فەرمی کۆچ تراڤڵ بوونی نییە یان بەستەرەکە هەڵەیە.</>
                ) : (
                  'تکایە کۆدی فەرمی کارمەند لە خوارەوە بنووسە بۆ پشکنینی ڕاستی ناسنامەکەی:'
                )}
              </p>
            </div>

            {/* Manual Code Search Form */}
            <form onSubmit={handleManualSearch} className="max-w-md mx-auto flex items-center gap-2 bg-[#122E1F] p-2 rounded-2xl border border-[#D4AF37]/40 shadow-inner">
              <input
                type="text"
                dir="ltr"
                value={searchCodeInput}
                onChange={(e) => setSearchCodeInput(e.target.value)}
                placeholder="بۆ نموونە: CT-EMP-123456"
                className="flex-1 bg-transparent px-3 py-2 text-sm font-mono font-bold text-white focus:outline-none placeholder:text-gray-500"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#b59228] text-[#0d2217] rounded-xl text-xs font-black cursor-pointer shadow-sm transition-transform active:scale-95"
              >
                پشکنین
              </button>
            </form>

            <div className="pt-4 flex justify-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="px-6 py-2.5 bg-[#1B402B] text-[#F5DF97] hover:bg-[#D4AF37] hover:text-[#0d2217] rounded-xl text-xs font-bold border border-[#D4AF37]/30 transition-colors cursor-pointer"
              >
                گەڕانەوە بۆ پەڕەی سەرەکی
              </button>
            </div>
          </motion.div>
        )}

      </main>

      {/* Official Footer */}
      <footer className="w-full bg-[#09170f] border-t border-[#D4AF37]/20 py-4 px-4 text-center text-[11px] text-emerald-100/60 space-y-1">
        <div>کۆمپانیای کۆچ تراڤڵ بۆ گەشتوگوزار و فڕۆکەوانی © {new Date().getFullYear()} - هەموو مافەکان پارێزراون</div>
        <div className="text-[10px] text-gray-500 font-mono">Coach Travel Official Verification Gateway</div>
      </footer>

    </div>
  );
}
