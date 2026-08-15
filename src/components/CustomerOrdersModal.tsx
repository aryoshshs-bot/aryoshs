/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  ExternalLink, 
  Copy, 
  Check, 
  Calendar, 
  DollarSign, 
  Smartphone, 
  Eye, 
  AlertCircle,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { ESimOrder, CustomerUser, AppSettings } from '../types';
import { orderService } from '../lib/orderService';

interface CustomerOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: CustomerUser | null;
  settings: AppSettings | null;
  onOpenAuth: () => void;
}

export default function CustomerOrdersModal({
  isOpen,
  onClose,
  currentUser,
  settings,
  onOpenAuth
}: CustomerOrdersModalProps) {
  const [orders, setOrders] = useState<ESimOrder[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const whatsappNumber = settings?.esimSettings?.whatsappNumber || '9647703330200';

  useEffect(() => {
    if (!isOpen || !currentUser) return;

    const unsubscribe = orderService.subscribeToUserOrders(currentUser.id, (userOrders) => {
      setOrders(userOrders);
    });

    return () => {
      unsubscribe();
    };
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getWhatsAppLink = (order: ESimOrder) => {
    let cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
    if (cleanNumber.startsWith('0770') || cleanNumber.startsWith('0750') || cleanNumber.startsWith('0780')) {
      cleanNumber = '964' + cleanNumber.substring(1);
    } else if (cleanNumber.startsWith('770') || cleanNumber.startsWith('750') || cleanNumber.startsWith('780')) {
      cleanNumber = '964' + cleanNumber;
    }

    const message = `سڵاو کۆچ تراڤڵ (Coach Travel) 🌸\n\nمن داواکاری سیمکارتی ئەلیکترۆنیم (eSIM) کردووە لە ڕێگەی ماڵپەڕ و بە FIB پارەم داوە.\n\n📌 *کۆدی ڕێفرێنس (Reference Code):* ${order.referenceCode}\n👤 *ناوی کڕیار:* ${order.userName}\n📱 *ژمارەی مۆبایل:* ${order.userPhone}\n🌐 *پاکێج:* ${order.planName} (${order.planCountry})\n📦 *قەبارە و ماوە:* ${order.planData} - ${order.planDays} ڕۆژ\n💰 *بڕی دراو:* ${order.priceIqd.toLocaleString()} دینار ($${order.priceUsd})\n\n✅ *دۆخی داواکاری:* ${order.status === 'approved' ? 'پەسەندکراوە لەلایەن بەڕێوەبەر' : 'لە چاوەڕوانیدایە'}\n\nتکایە فایلی کاراکردنی eSIM (QR Code / Activation Code)م بۆ بنێرن. سوپاس!`;

    return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-md selection:bg-[#D4AF37] selection:text-black overflow-y-auto" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-2xl bg-[#122E1F] rounded-3xl p-5 md:p-8 text-white shadow-2xl border-2 border-[#D4AF37]/40 relative my-auto overflow-hidden text-right max-h-[90vh] flex flex-col"
      >
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer z-10"
          aria-label="داخستن"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-[#0d2217] border border-[#D4AF37]/30 flex items-center justify-center text-[#F5DF97] shrink-0">
            <ShoppingBag size={24} />
          </div>
          <div>
            <h3 className="text-xl md:text-2xl font-black text-[#F5DF97]">
              داواکارییەکانم بۆ سیمکارت (eSIM Orders)
            </h3>
            <p className="text-xs text-emerald-100/70">
              {currentUser ? `بەخێربێیت ${currentUser.fullName} (${currentUser.phoneNumber})` : 'سەرجەم داواکارییە تۆمارکراوەکانت'}
            </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="overflow-y-auto flex-1 pr-1 pl-1 space-y-4">
          {!currentUser ? (
            <div className="bg-[#0d2217] rounded-2xl p-8 border border-[#D4AF37]/30 text-center">
              <div className="w-16 h-16 rounded-full bg-[#183d2a] border border-[#D4AF37]/40 flex items-center justify-center text-[#F5DF97] mx-auto mb-3">
                <ShoppingBag size={28} />
              </div>
              <h4 className="text-base font-black text-[#F5DF97] mb-2">
                بۆ بینینی داواکارییەکانت پێویستە بچیتە ژوورەوە
              </h4>
              <p className="text-xs text-emerald-100/70 mb-5 max-w-sm mx-auto">
                بە ژمارە مۆبایل و وشەی نهێنی بچۆ ژوورەوە بۆ ئەوەی دۆخی پسوولە و کۆدی ڕێفرێنسەکەت ببینیت
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer"
              >
                چوونەژوورەوە یان دروستکردنی هەژمار
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-[#0d2217] rounded-2xl p-8 border border-[#D4AF37]/20 text-center">
              <p className="text-sm font-bold text-emerald-100/80 mb-2">
                هێشتا هیچ داواکارییەکت تۆمار نەکردووە
              </p>
              <p className="text-xs text-emerald-100/50">
                دەتوانیت لە بەشی سیمکارتەکان پاکێجی وڵاتی دڵخوازی خۆت هەڵبژێریت و بە FIB بکڕیت.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-[#0d2217] rounded-2xl p-5 border-2 transition-all relative overflow-hidden ${
                  order.status === 'approved'
                    ? 'border-emerald-500/80 shadow-lg shadow-emerald-950/40'
                    : order.status === 'declined'
                    ? 'border-red-500/70'
                    : 'border-[#D4AF37]/40'
                }`}
              >
                {/* Status Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-emerald-100/70 font-mono">کۆدی داواکاری:</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.referenceCode, order.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#183d2a] hover:bg-[#D4AF37] hover:text-[#0d2217] text-[#F5DF97] font-mono font-black text-sm border border-[#D4AF37]/30 transition-colors cursor-pointer"
                      title="کۆپیکردنی کۆدی ڕێفرێنس"
                    >
                      <span>{order.referenceCode}</span>
                      {copiedId === order.id ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {order.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 text-xs font-black">
                        <CheckCircle2 size={15} />
                        <span>پەسەندکرا (Approved)</span>
                      </span>
                    ) : order.status === 'declined' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/50 text-xs font-black">
                        <XCircle size={15} />
                        <span>ڕەتکرایەوە (Declined)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 text-xs font-black animate-pulse">
                        <Clock size={15} />
                        <span>لە پشکنیندایە (Pending)</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Plan & Pricing Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-3 border-y border-white/10 mb-3 text-xs">
                  <div>
                    <div className="text-emerald-100/60 mb-0.5">پاکێجی سیمکارت:</div>
                    <div className="font-black text-sm text-white">{order.planName}</div>
                    <div className="text-emerald-100/80 font-mono mt-0.5">
                      {order.planData} • {order.planDays} ڕۆژ ({order.planCountry})
                    </div>
                  </div>

                  <div className="sm:text-left">
                    <div className="text-emerald-100/60 mb-0.5">بڕی پارەدان بە FIB:</div>
                    <div className="font-black text-sm text-[#F5DF97]">
                      {order.priceIqd.toLocaleString()} IQD (${order.priceUsd})
                    </div>
                    <div className="text-[11px] text-emerald-100/50 font-mono mt-0.5 flex items-center gap-1 sm:justify-end">
                      <Calendar size={12} />
                      <span>{new Date(order.createdAt).toLocaleString('ku-IQ', { dateStyle: 'short', timeStyle: 'short' })}</span>
                    </div>
                  </div>
                </div>

                {/* STATUS SPECIFIC INSTRUCTIONS & WHATSAPP ACTION */}
                {order.status === 'approved' && (
                  <div className="bg-emerald-950/70 border border-emerald-400/60 rounded-xl p-4 mb-3">
                    <div className="flex items-start gap-2.5">
                      <Sparkles size={18} className="text-[#D4AF37] shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-extrabold text-xs text-emerald-200 mb-1">
                          داواکارییەکەت پەسەندکرا! پیرۆزە
                        </h5>
                        <p className="text-xs text-emerald-100 leading-relaxed font-medium">
                          تکایە پەیوەندی بە ژمارەی واتسئەپی <strong>+9647703330200</strong> بکە لە ڕێگەی واتسئەپ و کۆدی ڕێفرێنس <strong className="font-mono text-[#F5DF97] bg-black/40 px-1.5 py-0.5 rounded">{order.referenceCode}</strong> بنێرە بۆ وەرگرتنی eSIM و کاراکردنی.
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <a
                        href={getWhatsAppLink(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-[#25D366] hover:bg-[#20bd5a] text-black py-2.5 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 text-center"
                      >
                        <MessageSquare size={16} />
                        <span>ناردنی کۆدی ڕێفرێنس بە واتسئەپ (07703330200)</span>
                      </a>
                    </div>
                  </div>
                )}

                {order.status === 'declined' && (
                  <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-3.5 mb-3 text-xs">
                    <div className="flex items-start gap-2 text-red-200">
                      <AlertCircle size={17} className="shrink-0 mt-0.5 text-red-400" />
                      <div>
                        <div className="font-extrabold text-red-300">هۆکاری ڕەتکردنەوە:</div>
                        <p className="mt-0.5 text-red-100 leading-relaxed">
                          {order.declineReason || 'پسوولەی پارەدانەکە نادروستە یان پارەکە وەرنەگیراوە.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {order.status === 'pending' && (
                  <div className="bg-amber-950/40 border border-amber-500/30 rounded-xl p-3 mb-3 text-xs flex items-center gap-2 text-amber-200">
                    <Clock size={16} className="shrink-0 text-amber-400" />
                    <span>داواکارییەکەت گەیشتووە و لە پشکنیندایە. دوای پەسەندکردن نامەی وەرگرتنی کۆد چالاک دەبێت.</span>
                  </div>
                )}

                {/* View Receipt Button */}
                {order.receiptUrl && (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(order.receiptUrl)}
                      className="text-xs text-[#D4AF37] hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>پیشاندانی وێنەی پسوولەی بارکراو</span>
                    </button>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>

        {/* Modal for viewing high-res receipt */}
        {selectedReceipt && (
          <div className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center p-4">
            <div className="relative max-w-xl max-h-[85vh] bg-[#122E1F] p-4 rounded-2xl border border-[#D4AF37]">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="absolute top-2 left-2 p-2 bg-black/60 text-white rounded-full hover:bg-black"
              >
                <X size={18} />
              </button>
              <img
                src={selectedReceipt}
                alt="Payment Receipt"
                className="max-h-[75vh] w-auto object-contain rounded-lg mx-auto"
              />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
