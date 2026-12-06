/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Disc3,
  Plus,
  Copy,
  Check,
  Search,
  Trash2,
  ExternalLink,
  MessageSquare,
  Loader2,
  Trophy,
  RefreshCw,
  Ticket,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SpinWheelCode, SpinWheelMeta } from '../types';
import { spinWheelService, buildSpinUrl } from '../lib/spinWheelService';

export default function AdminSpinWheelTab() {
  const [codes, setCodes] = useState<SpinWheelCode[]>([]);
  const [meta, setMeta] = useState<SpinWheelMeta>({ cashbackClaimed: false, totalSpins: 0 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unused' | 'used'>('all');

  // Generator form state
  const [customCode, setCustomCode] = useState('');
  const [batchCount, setBatchCount] = useState<number>(1);
  const [note, setNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newlyGenerated, setNewlyGenerated] = useState<SpinWheelCode[]>([]);

  // Copy & modal state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeToDelete, setCodeToDelete] = useState<SpinWheelCode | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    const unsubCodes = spinWheelService.subscribeToCodes(setCodes);
    const unsubMeta = spinWheelService.subscribeToMeta(setMeta);
    return () => {
      unsubCodes();
      unsubMeta();
    };
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsGenerating(true);

    try {
      const res = await spinWheelService.createCodes({
        count: customCode.trim() ? 1 : batchCount,
        customCode: customCode.trim() || undefined,
        note: note.trim() || undefined,
      });

      if (!res.success) {
        setFormError(res.error || 'دروستکردنی کۆد سەرکەوتوو نەبوو');
      } else {
        setNewlyGenerated(res.codes);
        setCustomCode('');
        setNote('');
      }
    } catch {
      setFormError('کێشەیەک ڕوویدا لە دروستکردنی کۆد');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!codeToDelete) return;
    setIsDeleting(true);
    await spinWheelService.deleteCode(codeToDelete.id);
    setCodeToDelete(null);
    setIsDeleting(false);
  };

  const handleResetCashback = async () => {
    setIsResetting(true);
    await spinWheelService.resetCashbackClaimed(meta.totalSpins);
    setShowResetConfirm(false);
    setIsResetting(false);
  };

  const filteredCodes = codes.filter((item) => {
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.code.toLowerCase().includes(term) ||
      (item.note && item.note.toLowerCase().includes(term)) ||
      (item.customerName && item.customerName.toLowerCase().includes(term));

    if (!matchesSearch) return false;
    if (filter === 'unused') return !item.isUsed;
    if (filter === 'used') return item.isUsed;
    return true;
  });

  const unusedCount = codes.filter((c) => !c.isUsed).length;
  const usedCount = codes.filter((c) => c.isUsed).length;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-[#122E1F]/10 shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-sans font-black tracking-tight text-[#0F2218] flex items-center gap-3">
            <Disc3 className="text-[#D4AF37]" size={30} />
            <span>کۆدەکانی چەرخی بەخت (Spin the Wheel)</span>
          </h1>
          <p className="text-xs md:text-sm text-emerald-900/70 font-bold mt-1">
            کۆدی یەکجاری دروست بکە بۆ بەشداربووان تاکوو بتوانن چەرخی بەخت بسووڕێنن
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={buildSpinUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <ExternalLink size={14} />
            <span>بینینی لاپەڕەی چەرخی بەخت</span>
          </a>
        </div>
      </header>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#122E1F]/10 shadow-xs">
          <div className="text-xs font-bold text-gray-500">کۆی کۆدەکان</div>
          <div className="text-2xl font-black text-[#0F2218] font-mono tabular-nums mt-1">
            {codes.length}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">دروستکراو لە سیستەمدا</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#122E1F]/10 shadow-xs">
          <div className="text-xs font-bold text-emerald-700">کۆدی چالاک (بەکارنەهێنراو)</div>
          <div className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-1">
            {unusedCount}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">ئامادە بۆ بەکارهێنان</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#122E1F]/10 shadow-xs">
          <div className="text-xs font-bold text-gray-500">کۆی سووڕاندنەکان</div>
          <div className="text-2xl font-black text-[#0F2218] font-mono tabular-nums mt-1">
            {Math.max(meta.totalSpins, usedCount)}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">کۆدی بەکارهێنراو: {usedCount}</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#D4AF37]/40 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#9A7214]">خەڵاتی ١٥،٠٠٠ کاشباک</span>
            <Trophy size={16} className="text-[#D4AF37]" />
          </div>
          <div className="text-lg font-black text-[#0F2218] mt-1">
            {meta.cashbackClaimed ? 'براوە هەیە (١ / ١)' : 'هێشتا نەبراوەتەوە (٠ / ١)'}
          </div>
          {meta.cashbackClaimed ? (
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold text-emerald-700 truncate">
                {meta.cashbackWinnerCode}
              </span>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RefreshCw size={11} />
                <span>ڕیسێت</span>
              </button>
            </div>
          ) : (
            <div className="text-[11px] text-gray-400 mt-1">تەنها ١ کەس دەتوانێت بیباتەوە</div>
          )}
        </div>
      </div>

      {/* Code Generator Card */}
      <div className="bg-gradient-to-br from-[#122E1F] to-[#1A3E2B] text-white p-6 md:p-8 rounded-3xl border border-[#D4AF37]/50 shadow-xl">
        <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-extrabold mb-2">
          <Ticket size={16} />
          <span>دروستکردنی کۆدی نوێ</span>
        </div>
        <h2 className="text-xl font-black text-white mb-1">
          دروستکردنی کۆدی بەشداربوون بۆ چەرخی بەخت
        </h2>
        <p className="text-xs text-emerald-100/75 mb-6 max-w-2xl">
          هەر کۆدێک تەنها بۆ یەک جار سووڕاندن بەکاردێت. دەتوانیت کۆدی خۆکار دروست بکەیت یان کۆدێکی تایبەت بنووسیت.
        </p>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Batch count */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#F5DF97] block">
                ژمارەی کۆد (بۆ کۆدی خۆکار)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 5, 10, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={Boolean(customCode.trim())}
                    onClick={() => setBatchCount(num)}
                    className={`min-h-[44px] rounded-xl text-sm font-mono font-black transition-all cursor-pointer disabled:opacity-40 ${
                      batchCount === num && !customCode.trim()
                        ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                        : 'bg-[#0d2217]/80 text-emerald-100 border border-[#D4AF37]/30 hover:border-[#D4AF37]'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Custom Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-emerald-100 block">
                کۆدی تایبەت (ئارەزوومەندانە)
              </label>
              <input
                type="text"
                dir="ltr"
                value={customCode}
                onChange={(e) => {
                  setCustomCode(e.target.value.toUpperCase());
                  if (formError) setFormError(null);
                }}
                placeholder="بۆ نموونە: COACH2026"
                maxLength={48}
                className="w-full min-h-[44px] bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Optional Note */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-emerald-100 block">
                تێبینی / ناوی کڕیار (ئارەزوومەندانە)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="بۆ نموونە: کڕیاری تکت یان کەمپەین"
                maxLength={200}
                className="w-full min-h-[44px] bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-2.5 text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {formError && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/70 border border-rose-400/40 text-rose-200 text-xs font-bold">
              <AlertCircle size={16} className="text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isGenerating}
              className="min-h-[48px] px-7 py-3 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] rounded-xl font-black text-sm shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>خەریکی دروستکردنە...</span>
                </>
              ) : (
                <>
                  <Plus size={18} />
                  <span>
                    {customCode.trim()
                      ? 'دروستکردنی ئەم کۆدە'
                      : `دروستکردنی ${batchCount} کۆد`}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Newly Generated Codes Instant Copy Banner */}
      <AnimatePresence>
        {newlyGenerated.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-5 sm:p-6 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                <h3 className="text-sm sm:text-base font-black text-emerald-950">
                  {newlyGenerated.length} کۆدی نوێ بە سەرکەوتوویی دروستکرا!
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {newlyGenerated.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        newlyGenerated.map((c) => c.code).join('\n'),
                        'copy_all_new'
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'copy_all_new' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === 'copy_all_new' ? 'کۆپیکرا!' : 'کۆپیکردنی هەمووی'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNewlyGenerated([])}
                  className="text-xs font-bold text-gray-500 hover:text-gray-900 px-2 py-1 cursor-pointer"
                >
                  داخستن
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {newlyGenerated.map((item) => {
                const spinLink = buildSpinUrl(item.code);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <span dir="ltr" className="font-mono font-black text-sm text-[#122E1F]">
                      {item.code}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.code, `new_code_${item.id}`)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="کۆپیکردنی کۆد"
                      >
                        {copiedKey === `new_code_${item.id}` ? <Check size={12} /> : <Copy size={12} />}
                        <span>کۆد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(spinLink, `new_link_${item.id}`)}
                        className="px-2.5 py-1.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="کۆپیکردنی بەستەر"
                      >
                        {copiedKey === `new_link_${item.id}` ? <Check size={12} /> : <ExternalLink size={12} />}
                        <span>لینک</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Existing Codes List */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#122E1F]/10 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-sm">
            <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="گەڕان بەپێی کۆد، ناو یان تێبینی..."
              className="w-full min-h-[42px] bg-[#F4F7F5] border border-gray-200 rounded-xl pr-10 pl-4 py-2 text-xs font-bold text-gray-800 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `هەموو (${codes.length})` },
                { id: 'unused', label: `چالاک (${unusedCount})` },
                { id: 'used', label: `بەکارهێنراو (${usedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#122E1F] text-[#F5DF97]'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCodes.length === 0 ? (
          <div className="py-14 text-center text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl space-y-2">
            <Disc3 size={36} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold">هیچ کۆدێک نەدۆزرایەوە</p>
            <p className="text-[11px] text-gray-400">
              لە فۆڕمەکەی سەرەوە کۆدی نوێ دروست بکە بۆ چەرخی بەخت
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCodes.map((item) => {
              const directUrl = buildSpinUrl(item.code);
              return (
                <div
                  key={item.id}
                  className="bg-[#F4F7F5] border border-gray-200 hover:border-[#D4AF37]/50 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        dir="ltr"
                        className="font-mono font-black text-sm text-[#122E1F] bg-white px-2.5 py-1 rounded-lg border border-gray-200"
                      >
                        {item.code}
                      </span>

                      <span
                        className={`text-xs font-extrabold ${
                          item.isUsed ? 'text-gray-500' : 'text-emerald-700'
                        }`}
                      >
                        {item.isUsed ? 'بەکارهێنراوە' : 'چالاک (بەکارنەهێنراو)'}
                      </span>

                      {item.isUsed && item.prizeLabel && (
                        <>
                          <span className="text-gray-300">·</span>
                          <span
                            className={`text-xs font-black ${
                              item.prize === 'cashback' ? 'text-[#9A7214]' : 'text-gray-600'
                            }`}
                          >
                            ئەنجام: {item.prizeLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-gray-500">
                      <span className="font-mono">
                        دروستکراوە: {new Date(item.createdAt).toLocaleDateString('ku-IQ')}
                      </span>
                      {item.usedAt && (
                        <>
                          <span>·</span>
                          <span className="font-mono">
                            سووڕێنراوە:{' '}
                            {new Date(item.usedAt).toLocaleString('ku-IQ', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </>
                      )}
                      {item.customerName && (
                        <>
                          <span>·</span>
                          <span className="font-bold text-gray-700">بەشداربوو: {item.customerName}</span>
                        </>
                      )}
                      {item.note && (
                        <>
                          <span>·</span>
                          <span className="text-gray-600">تێبینی: {item.note}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                    {!item.isUsed && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.code, `code_${item.id}`)}
                          className="min-h-[36px] px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                          title="کۆپیکردنی کۆد"
                        >
                          {copiedKey === `code_${item.id}` ? (
                            <Check size={13} className="text-emerald-600" />
                          ) : (
                            <Copy size={13} />
                          )}
                          <span>{copiedKey === `code_${item.id}` ? 'کۆپیکرا' : 'کۆد'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(directUrl, `url_${item.id}`)}
                          className="min-h-[36px] px-3 py-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                          title="کۆپیکردنی بەستەری ڕاستەوخۆ"
                        >
                          {copiedKey === `url_${item.id}` ? (
                            <Check size={13} className="text-emerald-600" />
                          ) : (
                            <ExternalLink size={13} />
                          )}
                          <span>{copiedKey === `url_${item.id}` ? 'کۆپیکرا' : 'بەستەر'}</span>
                        </button>

                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `سڵاو لە کۆچ تراڤڵ! کۆدی بەشداربوونەکەت بۆ چەرخی بەخت: ${item.code}\nبەستەری ڕاستەوخۆ: ${directUrl}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-emerald-100 hover:bg-[#25D366] hover:text-white text-emerald-800 rounded-xl transition-colors"
                          title="ناردن بە واتسئەپ"
                        >
                          <MessageSquare size={14} />
                        </a>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setCodeToDelete(item)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="سڕینەوەی کۆد"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {codeToDelete && (
          <div
            className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
            dir="rtl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right"
            >
              <div className="flex items-center gap-3 text-rose-600 mb-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center">
                  <Trash2 size={20} />
                </div>
                <h3 className="text-lg font-black text-gray-900">سڕینەوەی کۆد</h3>
              </div>
              <p className="text-xs text-gray-600 mb-5 leading-relaxed">
                ئایا دڵنیایت لە سڕینەوەی کۆدی{' '}
                <strong dir="ltr" className="font-mono text-gray-900">
                  {codeToDelete.code}
                </strong>
                ؟ پاش سڕینەوە ناتوانرێت بەکاربهێنرێتەوە.
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setCodeToDelete(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow cursor-pointer disabled:opacity-50"
                >
                  {isDeleting ? 'خەریکی سڕینەوەیە...' : 'دووپاتکردنەوەی سڕینەوە'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reset Cashback Prize Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <div
            className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
            dir="rtl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-amber-200 text-right"
            >
              <div className="flex items-center gap-3 text-amber-600 mb-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center">
                  <RefreshCw size={20} />
                </div>
                <h3 className="text-lg font-black text-gray-900">کردنەوەی خولێکی نوێی کاشباک</h3>
              </div>
              <p className="text-xs text-gray-600 mb-5 leading-relaxed">
                ئایا دڵنیایت لە ڕیسێتکردنی دۆخی خەڵاتی ١٥،٠٠٠ کاشباک تاکوو کەسێکی نوێ بتوانێت بیباتەوە؟
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={handleResetCashback}
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow cursor-pointer disabled:opacity-50"
                >
                  {isResetting ? 'خەریکی ڕیسێتکردنە...' : 'بەڵێ، ڕیسێت بکرێت'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
