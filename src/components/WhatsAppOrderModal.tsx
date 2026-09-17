/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  User, 
  Phone, 
  Globe2, 
  Clock, 
  Wifi, 
  ShieldCheck, 
  Loader2,
  Copy,
  Check
} from 'lucide-react';
import { ESimPlan, CustomerUser, ESimOrder } from '../types';
import { esimService, COUNTRY_NAMES_KU } from '../lib/esimService';
import { orderService } from '../lib/orderService';
import { customerAuthService } from '../lib/customerAuthService';

interface WhatsAppOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: ESimPlan | null;
  currentUser?: CustomerUser | null;
  whatsappNumber?: string;
  onOrderPlaced?: (order: ESimOrder) => void;
}

export default function WhatsAppOrderModal({
  isOpen,
  onClose,
  plan,
  currentUser,
  whatsappNumber = '9647703330200',
  onOrderPlaced
}: WhatsAppOrderModalProps) {
  const [customerName, setCustomerName] = useState(currentUser?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phoneNumber || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<ESimOrder | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  if (!isOpen || !plan) return null;

  const countryNameKu = COUNTRY_NAMES_KU[plan.country] || plan.country;

  const handleCopyRef = (ref: string) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const name = customerName.trim() || currentUser?.fullName || 'کڕیاری واتسئەپ';
    const rawPhone = customerPhone.trim() || currentUser?.phoneNumber || '';

    if (!rawPhone || rawPhone.replace(/\D/g, '').length < 10) {
      setErrorMessage('تکایە ژمارەی مۆبایلێکی دروست بنووسە (وەک 07701234567).');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create order in Firestore + LocalStorage
      const res = await orderService.createWhatsAppOrder({
        userId: currentUser?.id,
        userName: name,
        userPhone: rawPhone,
        planId: plan.id,
        planName: plan.name,
        planCountry: countryNameKu,
        planData: `${plan.data} ${plan.dataUnit}`,
        planDays: plan.days,
        priceIqd: plan.priceIqd,
        priceUsd: plan.priceUsd,
        adminNotes: `داواکراوە لە ڕێگەی واتسئەپ بۆ ${countryNameKu} بە کۆدی پاکێج ${plan.id}. هێڵەکان: ${plan.operators}`
      });

      if (!res.success || !res.order) {
        throw new Error(res.error || 'نەتوانرا داواکاری تۆمار بکرێت');
      }

      const createdOrder = res.order;

      // 2. Also register customer user if not logged in so they are saved
      if (!currentUser && rawPhone) {
        customerAuthService.loginWithPhoneOnly(rawPhone, name).catch(() => {});
      }

      // 3. Construct WhatsApp URL with generated Reference Code
      const waUrl = esimService.getWhatsAppOrderUrl(plan, whatsappNumber, {
        referenceCode: createdOrder.referenceCode,
        customerName: name,
        customerPhone: rawPhone
      });

      // 4. Set submitted order to show confirmation
      setSubmittedOrder(createdOrder);

      if (onOrderPlaced) {
        onOrderPlaced(createdOrder);
      }

      // 5. Open WhatsApp
      window.open(waUrl, '_blank');
    } catch (err: any) {
      console.error('WhatsApp order creation error:', err);
      setErrorMessage(err.message || 'هەڵەیەک ڕوویدا لە کاتی تۆمارکردنی داواکاری.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      id="whatsapp-order-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-y-auto"
      dir="rtl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-auto"
      >
        {/* Header with WhatsApp brand bar */}
        <div className="bg-gradient-to-r from-[#122E1F] via-[#1B402B] to-[#122E1F] p-5 text-white flex items-center justify-between relative overflow-hidden">
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-[#25D366]/20 border border-[#25D366]/40 flex items-center justify-center text-[#25D366]">
              <Smartphone size={24} />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white flex items-center gap-1.5">
                <span>داواکردن لە ڕێگەی واتسئەپ</span>
                <span className="text-[11px] bg-[#25D366]/20 text-[#25D366] px-2 py-0.5 rounded-full font-bold border border-[#25D366]/30">
                  فەرمی
                </span>
              </h3>
              <p className="text-xs text-gray-300 font-medium">
                داواکارییەکەت لە سیستەم تۆمار دەکرێت و پەنجەرەی واتسئەپ دەکرێتەوە
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer relative z-10"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {submittedOrder ? (
            /* Order Placed Successfully State */
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 size={36} />
              </div>

              <div className="space-y-1">
                <h4 className="text-lg font-black text-gray-900">
                  داواکارییەکەت بە سەرکەوتوویی تۆمارکرا!
                </h4>
                <p className="text-xs text-gray-500">
                  پەنجەرەی واتسئەپ کرایەوە بۆ ناردنی پەیام بۆ کۆچ تراڤڵ.
                </p>
              </div>

              {/* Reference Box */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-1">
                <span className="text-xs font-bold text-amber-800">کۆدی فەرمی داواکاری (Reference Code):</span>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-2xl font-black font-mono tracking-wider text-[#122E1F]">
                    {submittedOrder.referenceCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(submittedOrder.referenceCode)}
                    className="p-1.5 rounded-lg bg-white border border-amber-300 text-gray-600 hover:text-black transition-all cursor-pointer"
                    title="کۆپیکردنی کۆد"
                  >
                    {copiedRef ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-amber-700">
                  ئەم کۆدە لە داواکارییەکانت و لە سیستەمی کۆچ تراڤڵ پارێزراوە.
                </p>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const waUrl = esimService.getWhatsAppOrderUrl(plan, whatsappNumber, {
                      referenceCode: submittedOrder.referenceCode,
                      customerName: customerName,
                      customerPhone: customerPhone
                    });
                    window.open(waUrl, '_blank');
                  }}
                  className="flex-1 py-3 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Smartphone size={16} />
                  <span>دووبارە کردنەوەی واتسئەپ</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-all cursor-pointer"
                >
                  داخستن
                </button>
              </div>
            </div>
          ) : (
            /* Submission Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Selected Plan Summary Card */}
              <div className="bg-gradient-to-br from-emerald-50/70 to-teal-50/40 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{plan.image ? <img src={plan.image} alt={countryNameKu} className="w-7 h-5 object-cover rounded shadow-xs inline-block" /> : '🌐'}</span>
                    <div>
                      <h4 className="text-sm font-black text-[#122E1F]">
                        {countryNameKu} ({plan.country})
                      </h4>
                      <p className="text-[11px] text-gray-500 font-mono">
                        کۆدی پاکێج: {plan.id}
                      </p>
                    </div>
                  </div>

                  <div className="text-left">
                    <div className="text-base font-black text-[#122E1F]">
                      {plan.priceIqd.toLocaleString()} <span className="text-xs text-gray-500">د.ع</span>
                    </div>
                    <div className="text-[11px] font-bold text-[#D4AF37] font-mono">
                      ${plan.priceUsd}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-emerald-200/60 text-xs">
                  <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                    <Wifi size={13} className="text-emerald-600" />
                    <span>ئینتەرنێت: <strong className="font-bold text-gray-900">{plan.data} {plan.dataUnit}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                    <Clock size={13} className="text-[#D4AF37]" />
                    <span>ماوە: <strong className="font-bold text-gray-900">{plan.days} ڕۆژ</strong></span>
                  </div>
                </div>
              </div>

              {/* Compatibility Notice Reminder */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed">
                <AlertTriangle size={17} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">ئاگاداری گونجانی مۆبایل:</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    دڵنیابەرەوە مۆبایلەکەت پشتگیری eSIM دەکات (<code className="font-mono bg-white px-1 py-0.5 rounded border border-amber-300 font-bold">*#06#</code> لێبدە). کۆچ تراڤڵ بەرپرسیار نییە لە نەگونجانی مۆبایل.
                  </p>
                </div>
              </div>

              {/* User Details Fields */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                    <User size={13} className="text-gray-400" />
                    <span>ناوی بەکارهێنەر / کڕیار:</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="بۆ نموونە: ئارام محمد"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:bg-white focus:border-[#122E1F] focus:outline-hidden transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                    <Phone size={13} className="text-gray-400" />
                    <span>ژمارەی مۆبایل (واتسئەپ):</span>
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0770 123 4567"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-900 focus:bg-white focus:border-[#122E1F] focus:outline-hidden transition-colors text-left"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    ژمارەکەت بەکاردێت بۆ پەیوەندیکردن و ناردنی کۆدی سیمکارت
                  </p>
                </div>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>تۆمارکردنی داواکاری لە سیستەم...</span>
                    </>
                  ) : (
                    <>
                      <Smartphone size={16} />
                      <span>تۆمارکردن و کردنەوەی واتسئەپ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  داخستن
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 pt-1">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span>داواکارییەکەت ڕاستەوخۆ دەگاتە دەست تیمی کۆچ تراڤڵ لە سیستەم</span>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
