/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  QrCode, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Copy, 
  Check, 
  ShieldCheck, 
  ArrowRight,
  Sparkles,
  User,
  Phone,
  FileCheck,
  Tag,
  Ticket
} from 'lucide-react';
import { ESimPlan, AppSettings, CustomerUser, ESimOrder, ESimVoucher } from '../types';
import { orderService } from '../lib/orderService';
import { voucherService } from '../lib/voucherService';
import { COUNTRY_NAMES_KU } from '../lib/esimService';

interface FIBPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: ESimPlan | null;
  settings: AppSettings | null;
  currentUser: CustomerUser | null;
  onOpenAuth: () => void;
  onOrderCreated: (order: ESimOrder) => void;
  onViewOrders: () => void;
}

export default function FIBPaymentModal({
  isOpen,
  onClose,
  plan,
  settings,
  currentUser,
  onOpenAuth,
  onOrderCreated,
  onViewOrders
}: FIBPaymentModalProps) {
  const [step, setStep] = useState<'pay' | 'upload' | 'success'>('pay');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ESimOrder | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Voucher State
  const [voucherInput, setVoucherInput] = useState('');
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [appliedVoucher, setAppliedVoucher] = useState<ESimVoucher | null>(null);
  const [discountPercentage, setDiscountPercentage] = useState<number>(0);
  const [discountIqd, setDiscountIqd] = useState<number>(0);
  const [discountUsd, setDiscountUsd] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset states when plan or modal changes
  useEffect(() => {
    if (isOpen) {
      setStep('pay');
      setReceiptImage(null);
      setError(null);
      setCreatedOrder(null);
      setVoucherInput('');
      setVoucherError(null);
      setAppliedVoucher(null);
      setDiscountPercentage(0);
      setDiscountIqd(0);
      setDiscountUsd(0);
    }
  }, [isOpen, plan?.id]);

  if (!isOpen || !plan) return null;

  const recipientName = settings?.fibSettings?.recipientName || 'Coach Travel';
  const fibAccountNumber = settings?.fibSettings?.accountNumber || '';
  const qrCodeUrl = settings?.fibSettings?.qrCodeUrl || '';
  const countryNameKu = COUNTRY_NAMES_KU[plan.country] || plan.country;

  // Calculated final prices
  const finalPriceIqd = Math.max(0, plan.priceIqd - discountIqd);
  const finalPriceUsd = Number(Math.max(0, plan.priceUsd - discountUsd).toFixed(2));

  // Handle Voucher Application
  const handleApplyVoucher = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!voucherInput.trim()) {
      setVoucherError('تکایە کۆدی داشکاندن بنووسە');
      return;
    }

    setIsValidatingVoucher(true);
    setVoucherError(null);

    try {
      const res = await voucherService.validateVoucher(
        voucherInput,
        plan.priceIqd,
        plan.priceUsd
      );

      if (res.isValid && res.voucher) {
        setAppliedVoucher(res.voucher);
        setDiscountPercentage(res.discountPercentage || 0);
        setDiscountIqd(res.discountIqd || 0);
        setDiscountUsd(res.discountUsd || 0);
        setVoucherError(null);
      } else {
        setVoucherError(res.message || 'ئەم کۆدە نادروستە یان بەسەرچووە.');
        setAppliedVoucher(null);
        setDiscountPercentage(0);
        setDiscountIqd(0);
        setDiscountUsd(0);
      }
    } catch (err: any) {
      setVoucherError(err.message || 'هەڵەیەک ڕوویدا لە پشکنینی کۆد.');
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setDiscountPercentage(0);
    setDiscountIqd(0);
    setDiscountUsd(0);
    setVoucherInput('');
    setVoucherError(null);
  };

  // Handle Image Upload & Compression
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('تکایە تەنها وێنەی پسوولە (JPG, PNG) باربکە');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Compress using Canvas for fast and lightweight Firestore storage
        const canvas = document.createElement('canvas');
        const maxDimension = 800;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.65);
          setReceiptImage(compressedDataUrl);
          setError(null);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitOrder = async () => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    if (!receiptImage) {
      setError('تکایە وێنەی پسوولەی پارەدانەکەت باربکە');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await orderService.createOrder({
        userId: currentUser.id,
        userName: currentUser.fullName,
        userPhone: currentUser.phoneNumber,
        planId: plan.id,
        planName: plan.displayName,
        planCountry: countryNameKu,
        planData: `${plan.data} ${plan.dataUnit}`,
        planDays: plan.days,
        priceIqd: finalPriceIqd,
        priceUsd: finalPriceUsd,
        originalPriceIqd: plan.priceIqd,
        originalPriceUsd: plan.priceUsd,
        voucherCode: appliedVoucher ? appliedVoucher.code : undefined,
        discountPercentage: discountPercentage > 0 ? discountPercentage : undefined,
        discountIqd: discountIqd > 0 ? discountIqd : undefined,
        receiptUrl: receiptImage,
      });

      if (res.success && res.order) {
        setCreatedOrder(res.order);
        setStep('success');
        onOrderCreated(res.order);
      } else {
        setError(res.error || 'نەتوانرا داواکاری تۆمار بکرێت.');
      }
    } catch (err: any) {
      setError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-md selection:bg-[#D4AF37] selection:text-black overflow-y-auto" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-lg bg-[#122E1F] rounded-3xl p-5 md:p-8 text-white shadow-2xl border-2 border-[#D4AF37]/40 relative my-auto overflow-hidden text-right"
      >
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          aria-label="داخستن"
        >
          <X size={20} />
        </button>

        {/* STEP 1: PAYMENT QR & DETAILS */}
        {step === 'pay' && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#0d2217] border border-[#D4AF37]/30 flex items-center justify-center text-[#F5DF97] shrink-0">
                <QrCode size={24} />
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-black text-[#F5DF97]">
                  پارەدان بە FIB (First Iraqi Bank)
                </h3>
                <p className="text-xs text-emerald-100/70">
                  بۆ کڕینی سیمکارتی {countryNameKu}
                </p>
              </div>
            </div>

            {/* Plan Info & Price Breakdown Card */}
            <div className="bg-[#0d2217] rounded-2xl p-4 border border-[#D4AF37]/30 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={plan.image}
                    alt={plan.country}
                    className="w-11 h-8 rounded object-cover shadow border border-white/20"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div>
                    <div className="font-extrabold text-sm text-white">{plan.displayName}</div>
                    <div className="text-xs text-emerald-100/70 font-mono mt-0.5">
                      {plan.data} {plan.dataUnit} • {plan.days} ڕۆژ
                    </div>
                  </div>
                </div>

                <div className="text-left" dir="ltr">
                  {appliedVoucher ? (
                    <div>
                      <div className="text-xs text-gray-400 line-through font-mono">
                        {plan.priceIqd.toLocaleString()} IQD
                      </div>
                      <div className="text-base md:text-lg font-black text-emerald-400">
                        {finalPriceIqd.toLocaleString()} IQD
                      </div>
                      <div className="text-[10px] font-bold text-emerald-300/80 font-mono">
                        ${finalPriceUsd} (${plan.priceUsd})
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-base md:text-lg font-black text-[#F5DF97]">
                        {plan.priceIqd.toLocaleString()} IQD
                      </div>
                      <div className="text-[11px] font-bold text-emerald-100/60 font-mono">
                        ${plan.priceUsd}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Applied Discount Highlight */}
              {appliedVoucher && (
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                    <Ticket size={14} className="text-emerald-400" />
                    <span>داشکاندنی {discountPercentage}٪ کارایە ({appliedVoucher.code})</span>
                  </div>
                  <span className="font-mono font-black text-emerald-400">
                    -{discountIqd.toLocaleString()} IQD
                  </span>
                </div>
              )}
            </div>

            {/* Voucher / Promo Code Box */}
            <div className="bg-[#0e271a] rounded-2xl p-3.5 border border-[#D4AF37]/25 mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#F5DF97]">
                  <Tag size={14} className="text-[#D4AF37]" />
                  <span>کۆدی داشکاندن (Voucher Code)</span>
                </div>
                {appliedVoucher && (
                  <button
                    type="button"
                    onClick={handleRemoveVoucher}
                    className="text-[11px] text-rose-400 hover:text-rose-300 underline font-bold cursor-pointer"
                  >
                    سڕینەوەی کۆد
                  </button>
                )}
              </div>

              {!appliedVoucher ? (
                <form onSubmit={handleApplyVoucher} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Ticket size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => {
                          setVoucherInput(e.target.value.toUpperCase());
                          setVoucherError(null);
                        }}
                        placeholder="کۆدی داشکاندن (بۆ نموونە COACH10)"
                        className="w-full bg-[#071710] border border-[#D4AF37]/30 rounded-xl px-3 py-2 pl-9 text-xs font-mono font-bold text-[#F5DF97] placeholder-gray-500 focus:outline-none focus:border-[#D4AF37]"
                        dir="ltr"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isValidatingVoucher || !voucherInput.trim()}
                      className="bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-4 py-2 rounded-xl font-black text-xs transition-transform active:scale-95 cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                    >
                      {isValidatingVoucher ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <>
                          <Check size={13} />
                          <span>بەکارهێنان</span>
                        </>
                      )}
                    </button>
                  </div>

                  {voucherError && (
                    <motion.p
                      initial={{ opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-[11px] text-rose-300 font-bold flex items-center gap-1"
                    >
                      <AlertCircle size={12} className="shrink-0" />
                      <span>{voucherError}</span>
                    </motion.p>
                  )}
                </form>
              ) : (
                <div className="bg-emerald-900/30 border border-emerald-500/40 rounded-xl p-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono font-black text-xs">
                      %{discountPercentage}
                    </span>
                    <div>
                      <div className="font-mono font-bold text-white tracking-wider">{appliedVoucher.code}</div>
                      <div className="text-[10px] text-emerald-200/80">داشکاندنی {discountPercentage}٪ جێبەجێکرا</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-emerald-400">-{discountIqd.toLocaleString()} IQD</span>
                  </div>
                </div>
              )}
            </div>

            {/* FIB Payment QR & Details Box */}
            <div className="bg-gradient-to-b from-[#183d2a] to-[#0d2217] rounded-2xl p-5 border-2 border-[#D4AF37]/40 text-center mb-5 relative">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[11px] font-bold text-[#F5DF97] mb-3">
                <Sparkles size={13} className="text-[#D4AF37]" />
                <span>وەرگری فەرمی لە ئەپی FIB</span>
              </div>

              <div className="text-xl md:text-2xl font-black text-white mb-1">
                {recipientName}
              </div>

              {fibAccountNumber && (
                <div className="text-xs font-mono text-[#F5DF97] bg-[#0d2217] px-3 py-1.5 rounded-lg inline-block border border-[#D4AF37]/20 mb-3">
                  Account: {fibAccountNumber}
                </div>
              )}

              {/* QR Code Container */}
              <div className="my-3 flex justify-center">
                <div className="p-3 bg-white rounded-2xl shadow-2xl border-4 border-[#D4AF37]/60 inline-block">
                  {qrCodeUrl ? (
                    <img
                      src={qrCodeUrl}
                      alt="FIB QR Code"
                      className="w-48 h-48 md:w-56 md:h-56 object-contain rounded-lg"
                    />
                  ) : (
                    /* High quality styled placeholder QR Code for Coach Travel */
                    <div className="w-48 h-48 md:w-56 md:h-56 bg-gradient-to-br from-emerald-50 to-amber-50 flex flex-col items-center justify-center p-3 text-emerald-950 text-center rounded-lg border border-dashed border-[#D4AF37]">
                      <QrCode size={64} className="text-[#122E1F] mb-2" />
                      <span className="font-extrabold text-xs text-[#122E1F]">کۆدی QRـی FIB</span>
                      <span className="text-[10px] font-mono text-emerald-800 mt-1">Recipient: Coach Travel</span>
                      <span className="text-[10px] text-emerald-700 font-bold mt-1">
                        بڕ: {finalPriceIqd.toLocaleString()} IQD
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Instructions */}
              <p className="text-xs text-emerald-100/90 leading-relaxed max-w-sm mx-auto mt-2">
                ئەپی <strong>FIB</strong> بکەرەوە و کۆدی سەرەوە سکان بکە یان بڕی <strong className="text-[#F5DF97] font-mono">{finalPriceIqd.toLocaleString()} دینار</strong> بنێرە بۆ <strong>{recipientName}</strong>.
              </p>
            </div>

            {/* eSIM Compatibility & Disclaimer Notice */}
            <div className="bg-amber-500/10 border border-amber-400/30 rounded-2xl p-3.5 mb-4 text-right space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                <AlertCircle size={14} className="shrink-0 text-amber-400" />
                <span>بیرخستنەوەی گرنگی پشتگیریکردنی مۆبایل:</span>
              </div>
              <p className="text-[11px] text-amber-100/80 leading-relaxed font-medium">
                بۆ دڵنیابوون لەوەی مۆبایلەکەت پشتگیری eSIM دەکات، لێبدە <span className="font-mono font-bold bg-black/40 px-1.5 py-0.5 rounded text-amber-300">*#06#</span> و سەیری بوونی کۆدی EID بکە. تکایە ئاگاداربە بەهۆی دیجیتاڵی بوونی کۆدەکە، بەرپرسیارێتی پشتگیرینەکردنی مۆبایل لە ئەستۆی کڕیارە و پارە ناگەڕێندرێتەوە.
              </p>
            </div>

            {/* Prompt login if not logged in */}
            {!currentUser ? (
              <div className="bg-amber-500/15 border border-amber-500/40 rounded-2xl p-4 mb-4 text-center">
                <p className="text-xs text-amber-200 font-bold mb-3">
                  بۆ تەواوکردنی کڕین و بەدواداچوونی سیمکارتەکەت، تکایە سەرەتا بچۆ ژوورەوە یان هەژمار دروست بکە
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User size={16} />
                  <span>چوونەژوورەوە / دروستکردنی هەژمار بە ژمارە مۆبایل</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-4 rounded-xl font-black text-sm uppercase tracking-wide shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>پارەم داوە ({finalPriceIqd.toLocaleString()} IQD) • بارکردنی پسوولە</span>
                <ArrowRight size={18} className="rotate-180" />
              </button>
            )}
          </div>
        )}

        {/* STEP 2: UPLOAD PAYMENT RECEIPT */}
        {step === 'upload' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0d2217] border border-[#D4AF37]/30 flex items-center justify-center text-[#F5DF97]">
                  <Upload size={24} />
                </div>
                <div>
                  <h3 className="text-lg md:text-xl font-black text-[#F5DF97]">
                    بارکردنی وێنەی پسوولە
                  </h3>
                  <p className="text-xs text-emerald-100/70">
                    وێنەی شاشە یان پسوولەی پارەدانی FIB دابنێ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('pay')}
                className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 cursor-pointer font-bold"
              >
                گەڕانەوە بۆ QR
              </button>
            </div>

            {/* Buyer Verification Box */}
            {currentUser && (
              <div className="bg-[#0d2217] rounded-xl p-3.5 border border-[#D4AF37]/20 mb-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-100">
                  <User size={15} className="text-[#D4AF37]" />
                  <span>کڕیار: <strong className="text-white">{currentUser.fullName}</strong></span>
                </div>
                <div className="flex items-center gap-1 text-emerald-100 font-mono" dir="ltr">
                  <Phone size={14} className="text-[#D4AF37]" />
                  <span>{currentUser.phoneNumber}</span>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-900/40 border border-red-500/50 text-red-200 text-xs flex items-center gap-2"
              >
                <AlertCircle size={16} className="shrink-0 text-red-400" />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Receipt Upload Area */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {!receiptImage ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#D4AF37]/50 hover:border-[#D4AF37] bg-[#0d2217]/80 hover:bg-[#0d2217] rounded-2xl p-8 text-center cursor-pointer transition-all mb-5 group"
              >
                <div className="w-16 h-16 rounded-full bg-[#183d2a] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5DF97] mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <Upload size={28} />
                </div>
                <div className="text-sm font-extrabold text-white mb-1">
                  کرتە بکە بۆ هەڵبژاردنی وێنەی پسوولە
                </div>
                <p className="text-xs text-emerald-100/60">
                  فۆرماتەکانی JPG یان PNG (وێنەی شاشەی پارەدانی ئەپی FIB)
                </p>
              </div>
            ) : (
              <div className="mb-5">
                <div className="relative rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#0d2217] max-h-64 flex items-center justify-center">
                  <img
                    src={receiptImage}
                    alt="Payment Receipt Preview"
                    className="max-h-64 w-auto object-contain rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => { setReceiptImage(null); }}
                    className="absolute top-3 left-3 p-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg cursor-pointer"
                    title="سڕینەوە و هەڵبژاردنەوە"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex justify-center mt-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-[#D4AF37] hover:underline font-bold cursor-pointer"
                  >
                    گۆڕینی وێنەی پسوولەکە
                  </button>
                </div>
              </div>
            )}

            {/* Total Price & Voucher Breakdown Reminder */}
            <div className="bg-[#0d2217] p-3.5 rounded-xl border border-[#D4AF37]/20 space-y-1.5 mb-5 text-xs">
              <div className="flex items-center justify-between text-emerald-100/80">
                <span>نرخی سەرەکی:</span>
                <span className="font-mono">{plan.priceIqd.toLocaleString()} IQD</span>
              </div>

              {appliedVoucher && (
                <div className="flex items-center justify-between text-emerald-400 font-bold">
                  <span>داشکاندنی کۆپۆن ({appliedVoucher.code} • {discountPercentage}%):</span>
                  <span className="font-mono">-{discountIqd.toLocaleString()} IQD</span>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex items-center justify-between font-black">
                <span className="text-white">کۆی گشتی بڕی دراو:</span>
                <span className="text-sm text-[#F5DF97] font-mono">{finalPriceIqd.toLocaleString()} IQD (${finalPriceUsd})</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="button"
              disabled={isSubmitting || !receiptImage}
              onClick={handleSubmitOrder}
              className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-4 rounded-xl font-black text-sm uppercase tracking-wide shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <FileCheck size={20} />
                  <span>تۆمارکردنی داواکاری و ناردنی پسوولە</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* STEP 3: SUCCESS & REFERENCE CODE */}
        {step === 'success' && createdOrder && (
          <div className="text-center py-2">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 mx-auto mb-4"
            >
              <CheckCircle2 size={36} />
            </motion.div>

            <h3 className="text-xl md:text-2xl font-black text-[#F5DF97] mb-1">
              داواکارییەکەت بە سەرکەوتوویی تۆمارکرا!
            </h3>
            <p className="text-xs text-emerald-100/70 mb-4 leading-relaxed max-w-sm mx-auto">
              پسوولەکەت وەرگیراوە. دوای پشکنین و پەسەندکردن لەلایەن بەڕێوەبەرەوە، سیمکارتەکەت کارا دەکرێت.
            </p>

            {/* Applied Voucher Badge on Success */}
            {createdOrder.voucherCode && (
              <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-400/50 text-emerald-300 text-xs font-bold">
                <Ticket size={14} />
                <span>کۆدی {createdOrder.voucherCode} بەکارهێنرا ({createdOrder.discountPercentage}% داشکاندن)</span>
              </div>
            )}

            {/* Reference Code Card */}
            <div className="bg-[#0d2217] rounded-2xl p-5 border-2 border-[#D4AF37] mb-5 shadow-xl">
              <div className="text-[11px] font-bold text-emerald-100/70 uppercase mb-1">
                کۆدی ڕێفرێنسی داواکاری تۆ (Reference Code)
              </div>
              <div className="flex items-center justify-center gap-3 mt-2">
                <span className="text-2xl md:text-3xl font-mono font-black text-[#F5DF97] tracking-wider">
                  {createdOrder.referenceCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(createdOrder.referenceCode)}
                  className="p-2 bg-[#183d2a] hover:bg-[#D4AF37] hover:text-[#0d2217] text-[#F5DF97] rounded-xl border border-[#D4AF37]/40 transition-colors cursor-pointer"
                  title="کۆپیکردنی کۆد"
                >
                  {copiedCode ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* Next Steps Note */}
            <div className="bg-emerald-950/60 rounded-xl p-4 border border-emerald-500/30 text-right mb-6">
              <div className="flex items-start gap-2.5">
                <ShieldCheck size={20} className="text-[#D4AF37] shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-100 leading-relaxed font-medium">
                  کاتێک بەڕێوەبەر داواکارییەکەت پەسەند دەکات، نامەیەک لە بەشی <strong>داواکارییەکانم</strong> دەردەکەوێت بۆ ئەوەی پەیوەندی بە ژمارەی واتسئەپی <strong>07703330200</strong> بکەیت و کۆدی ڕێفرێنس بنێریت بۆ وەرگرتنی فایل و QRـی سیمکارتەکە.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="w-full bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-3.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>بینینی داواکارییەکانم و دۆخی پەسەندکردن</span>
                <ArrowRight size={16} className="rotate-180" />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full bg-[#0d2217] hover:bg-white/10 text-white/80 py-3 rounded-xl font-bold text-xs cursor-pointer border border-[#D4AF37]/20"
              >
                داخستن
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
