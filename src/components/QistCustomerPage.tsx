import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  Printer,
  MessageCircle,
  Search,
  Home,
  Loader2,
  ShieldCheck,
  Building2,
  Plane,
  FileText,
} from 'lucide-react';
import { QistContract } from '../types';
import {
  computeQistSummary,
  formatQistMoney,
  getTodayDateString,
  normalizeQistCode,
  qistService,
} from '../lib/qistService';

export default function QistCustomerPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [contract, setContract] = useState<QistContract | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(routeCode));
  const [lookupInput, setLookupInput] = useState(routeCode || '');

  useEffect(() => {
    if (!routeCode) {
      setContract(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLookupInput(routeCode);
    const unsub = qistService.subscribeToContractByCode(routeCode, (found, loading) => {
      setContract(found);
      setIsLoading(loading);
    });
    return () => unsub();
  }, [routeCode]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeQistCode(lookupInput);
    if (!clean) return;
    navigate(`/qist/${encodeURIComponent(clean)}`);
  };

  const today = getTodayDateString();

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-slate-900" dir="rtl">
      {/* Top Brand Bar */}
      <header className="bg-[#122E1F] text-white border-b border-[#D4AF37]/30 print:bg-white print:text-slate-900 print:border-slate-300">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png"
              alt="کۆچ تراڤڵ"
              className="h-9 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="font-extrabold text-sm sm:text-base text-[#F5DF97] print:text-[#122E1F]">
                کۆچ تراڤڵ — بەدواداچوونی قیست
              </div>
              <div className="text-[10px] sm:text-[11px] text-emerald-100/70 print:text-slate-500">
                COACH TRAVEL CO. • سیستەمی قیستی موچەخۆران
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="print:hidden inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 text-[#F5DF97] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            <Home size={14} />
            <span>ماڵپەڕ</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-14 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 size={28} className="animate-spin text-[#122E1F]" />
            <span className="text-sm font-bold">دۆزینەوەی تۆماری قیست...</span>
          </div>
        ) : !contract ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#122E1F]/10 text-[#122E1F] flex items-center justify-center mx-auto">
              <FileText size={26} />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-extrabold text-[#122E1F]">
                {routeCode ? 'تۆماری قیست بەم کۆدە نەدۆزرایەوە' : 'بەدواداچوونی قیستی موچەخۆران'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                {routeCode
                  ? `تکایە دڵنیابەرەوە لە دروستی کۆدەکە (${routeCode}) یان کۆدی گرێبەستەکەت لە خوارەوە بنووسە.`
                  : 'کۆدی گرێبەستی قیستەکەت بنووسە بۆ بینینی بڕی پارەدراو، بڕی ماوە، و خشتەی قیستەکان.'}
              </p>
            </div>

            <form
              onSubmit={handleLookupSubmit}
              className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                dir="ltr"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="QST-XXXXXX"
                className="flex-1 px-4 min-h-[46px] rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-center uppercase"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 min-h-[46px] rounded-xl bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-extrabold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                <Search size={16} />
                <span>گەڕان</span>
              </button>
            </form>
          </div>
        ) : (
          (() => {
            const summary = computeQistSummary(contract);

            return (
              <>
                {/* Official Statement Hero Card */}
                <div className="bg-[#122E1F] text-white rounded-3xl p-6 sm:p-7 border border-[#D4AF37]/35 shadow-xl relative overflow-hidden print:bg-white print:text-slate-900 print:shadow-none print:border-slate-300">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent print:hidden" />

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#D4AF37] print:text-emerald-800">
                        <ShieldCheck size={14} />
                        <span>پسوولەی فەرمی قیست — کۆچ تراڤڵ</span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold text-white print:text-slate-900">
                        {contract.customerName}
                      </h1>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-100/80 print:text-slate-600 pt-1">
                        <span dir="ltr" className="font-mono font-bold text-[#F5DF97] print:text-slate-900">
                          {contract.code}
                        </span>
                        {contract.workplace && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 size={13} className="text-[#D4AF37]" />
                            {contract.workplace}
                          </span>
                        )}
                        {contract.serviceTitle && (
                          <span className="inline-flex items-center gap-1">
                            <Plane size={13} className="text-[#D4AF37]" />
                            {contract.serviceTitle}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`self-start px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${
                        contract.status === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 print:bg-emerald-100 print:text-emerald-900'
                          : 'bg-[#D4AF37]/20 text-[#F5DF97] border border-[#D4AF37]/40 print:bg-amber-100 print:text-amber-900'
                      }`}
                    >
                      {contract.status === 'completed' ? 'هەموو قیستەکان دراون ✓' : 'قیست بەردەوامە'}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-6 pt-5 border-t border-white/10 print:border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-100/85 print:text-slate-700">
                        پێشکەوتنی پارەدان: {summary.paidInstallments} لە {summary.totalInstallments}{' '}
                        قیست دراوە
                      </span>
                      <span className="font-mono text-[#F5DF97] print:text-slate-900 tabular-nums">
                        {summary.progressPercent}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/10 print:bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#F5DF97] to-[#D4AF37] transition-all duration-500"
                        style={{ width: `${summary.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 4 Financial Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-[11px] font-bold text-slate-500">کۆی گشتی</div>
                    <div className="text-base sm:text-lg font-extrabold text-slate-900 mt-1 tabular-nums">
                      {formatQistMoney(contract.totalAmount, contract.currency)}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-[11px] font-bold text-slate-500">قیستی مانگانە</div>
                    <div className="text-base sm:text-lg font-extrabold text-[#122E1F] mt-1 tabular-nums">
                      {formatQistMoney(contract.monthlyAmount, contract.currency)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      بۆ ماوەی {contract.durationMonths} مانگ
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-emerald-200/80 p-4">
                    <div className="text-[11px] font-bold text-emerald-700">کۆی پارەی دراو</div>
                    <div className="text-base sm:text-lg font-extrabold text-emerald-700 mt-1 tabular-nums">
                      {formatQistMoney(summary.totalPaid, contract.currency)}
                    </div>
                    {contract.downPayment > 0 && (
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        پێشەکی: {formatQistMoney(contract.downPayment, contract.currency)}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-amber-200/80 p-4">
                    <div className="text-[11px] font-bold text-amber-700">بڕی ماوە</div>
                    <div className="text-base sm:text-lg font-extrabold text-amber-700 mt-1 tabular-nums">
                      {formatQistMoney(summary.remainingAmount, contract.currency)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {summary.unpaidInstallments} قیست ماوە
                    </div>
                  </div>
                </div>

                {/* Month-by-Month Schedule */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-extrabold text-sm sm:text-base text-[#122E1F]">
                      خشتەی پارەدانی قیستەکان
                    </h2>
                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                      {summary.paidInstallments} / {summary.totalInstallments} دراوە
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {contract.installments.map((item) => {
                      const isOverdue = !item.isPaid && item.dueDate < today;

                      return (
                        <div
                          key={item.index}
                          className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 ${
                            item.isPaid ? 'bg-emerald-50/40' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-mono text-xs font-extrabold ${
                                item.isPaid
                                  ? 'bg-emerald-600 text-white'
                                  : isOverdue
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.isPaid ? <CheckCircle2 size={17} /> : item.index}
                            </div>

                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-slate-900">
                                قیستی مانگی {item.index}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Calendar size={12} />
                                  {item.dueDate}
                                </span>
                                {item.isPaid && item.paidAt && (
                                  <>
                                    <span>·</span>
                                    <span className="text-emerald-700 font-semibold">
                                      دراوە لە{' '}
                                      <span dir="ltr" className="font-mono">
                                        {new Date(item.paidAt).toLocaleDateString('en-CA')}
                                      </span>
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-left shrink-0 space-y-0.5">
                            <div className="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                              {formatQistMoney(item.amount, contract.currency)}
                            </div>
                            <div className="text-[11px] font-bold flex items-center justify-end gap-1">
                              {item.isPaid ? (
                                <span className="text-emerald-700">پارەدراوە</span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <AlertTriangle size={11} />
                                  کاتی هاتووە
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Clock size={11} />
                                  چاوەڕوان
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {contract.notes && (
                  <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 text-xs text-slate-600">
                    <span className="font-extrabold text-slate-800">تێبینی: </span>
                    {contract.notes}
                  </div>
                )}

                {/* Actions Footer */}
                <div className="print:hidden flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-white border border-slate-200 hover:border-[#122E1F] text-slate-800 font-bold text-xs cursor-pointer transition-colors"
                  >
                    <Printer size={15} />
                    <span>چاپکردن یان پاشەکەوتکردن وەک PDF</span>
                  </button>

                  <a
                    href="https://wa.me/9647703330200"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                  >
                    <MessageCircle size={15} />
                    <span>پەیوەندی بە بەشی قیست (07703330200)</span>
                  </a>
                </div>
              </>
            );
          })()
        )}
      </main>
    </div>
  );
}
