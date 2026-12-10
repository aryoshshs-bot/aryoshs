import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  RotateCcw,
  X,
  Wallet,
  Users,
  TrendingUp,
  BadgeDollarSign,
} from 'lucide-react';
import { QistContract } from '../types';
import {
  addMonthsToDateString,
  buildCustomerWhatsAppShareUrl,
  buildQistCustomerUrl,
  computeQistSummary,
  formatQistMoney,
  getTodayDateString,
  qistService,
  roundForCurrency,
} from '../lib/qistService';

interface QistContractsManagerProps {
  actorId: string;
  actorName: string;
  canDelete?: boolean;
}

const DURATION_PRESETS = [3, 6, 9, 12];

export default function QistContractsManager({
  actorId,
  actorName,
  canDelete = false,
}: QistContractsManagerProps) {
  const [contracts, setContracts] = useState<QistContract[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);

  // Add Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [workplace, setWorkplace] = useState('');
  const [serviceTitle, setServiceTitle] = useState('');
  const [currency, setCurrency] = useState<'IQD' | 'USD'>('IQD');
  const [totalAmountRaw, setTotalAmountRaw] = useState('');
  const [downPaymentRaw, setDownPaymentRaw] = useState('0');
  const [durationMonthsRaw, setDurationMonthsRaw] = useState('6');
  const [monthlyAmountRaw, setMonthlyAmountRaw] = useState('');
  const [isCustomMonthly, setIsCustomMonthly] = useState(false);
  const [startDate, setStartDate] = useState(() => addMonthsToDateString(getTodayDateString(), 1));
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Recently created contract banner
  const [createdContract, setCreatedContract] = useState<QistContract | null>(null);

  // Filters & UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QistContract | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const unsub = qistService.subscribeToContracts((list) => {
      setContracts(list);
      setIsLoadingList(false);
    });
    return () => unsub();
  }, []);

  // Auto-calculate monthly amount whenever total / downPayment / duration / currency change (unless manually overridden)
  const parsedTotal = Math.max(0, Number(totalAmountRaw) || 0);
  const parsedDown = Math.max(0, Number(downPaymentRaw) || 0);
  const parsedMonths = Math.max(1, Math.min(60, Math.round(Number(durationMonthsRaw) || 1)));
  const autoMonthly = useMemo(() => {
    const financed = Math.max(0, parsedTotal - parsedDown);
    return roundForCurrency(financed / parsedMonths, currency);
  }, [parsedTotal, parsedDown, parsedMonths, currency]);

  const effectiveMonthly = isCustomMonthly
    ? Math.max(0, Number(monthlyAmountRaw) || 0)
    : autoMonthly;

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setActionError('نەتوانرا لینکەکە کۆپی بکرێت. تکایە بە دەست کۆپی بکە.');
    }
  };

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setWorkplace('');
    setServiceTitle('');
    setTotalAmountRaw('');
    setDownPaymentRaw('0');
    setDurationMonthsRaw('6');
    setMonthlyAmountRaw('');
    setIsCustomMonthly(false);
    setStartDate(addMonthsToDateString(getTodayDateString(), 1));
    setNotes('');
    setFormError(null);
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionError(null);

    if (!customerName.trim()) {
      setFormError('تکایە ناوی کڕیار (موچەخۆر) بنووسە.');
      return;
    }
    if (customerPhone.trim().length < 5) {
      setFormError('تکایە ژمارە مۆبایلی دروست بنووسە.');
      return;
    }
    if (!(parsedTotal > 0)) {
      setFormError('تکایە کۆی گشتی پارە بنووسە.');
      return;
    }
    if (parsedDown > parsedTotal) {
      setFormError('بڕی پێشەکی ناتوانێت لە کۆی گشتی زیاتر بێت.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await qistService.createContract({
        customerName,
        customerPhone,
        workplace,
        serviceTitle,
        currency,
        totalAmount: parsedTotal,
        downPayment: parsedDown,
        durationMonths: parsedMonths,
        monthlyAmount: effectiveMonthly,
        useCustomMonthlyAmount: isCustomMonthly,
        startDate,
        notes,
        createdByStaffId: actorId,
        createdByStaffName: actorName,
      });
      setCreatedContract(created);
      setExpandedId(created.id);
      resetForm();
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تۆمارکردن سەرکەوتوو نەبوو.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleInstallment = async (contractId: string, installmentIndex: number) => {
    const key = `${contractId}_${installmentIndex}`;
    setTogglingKey(key);
    setActionError(null);
    try {
      await qistService.toggleInstallmentPaid(contractId, installmentIndex, actorName);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'نوێکردنەوەی پارەدان سەرکەوتوو نەبوو.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await qistService.deleteContract(deleteTarget.id);
      if (expandedId === deleteTarget.id) setExpandedId(null);
      if (createdContract?.id === deleteTarget.id) setCreatedContract(null);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'سڕینەوە سەرکەوتوو نەبوو.');
    } finally {
      setIsDeleting(false);
    }
  };

  // KPI aggregations separated by currency
  const kpis = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let totalIqd = 0;
    let paidIqd = 0;
    let remainingIqd = 0;
    let totalUsd = 0;
    let paidUsd = 0;
    let remainingUsd = 0;

    for (const c of contracts) {
      if (c.status === 'completed') completedCount += 1;
      else activeCount += 1;

      const s = computeQistSummary(c);
      if (c.currency === 'USD') {
        totalUsd += c.totalAmount;
        paidUsd += s.totalPaid;
        remainingUsd += s.remainingAmount;
      } else {
        totalIqd += c.totalAmount;
        paidIqd += s.totalPaid;
        remainingIqd += s.remainingAmount;
      }
    }

    return {
      activeCount,
      completedCount,
      totalIqd,
      paidIqd,
      remainingIqd,
      totalUsd,
      paidUsd,
      remainingUsd,
    };
  }, [contracts]);

  const filteredContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contracts.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.customerPhone.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.workplace && c.workplace.toLowerCase().includes(q)) ||
        (c.serviceTitle && c.serviceTitle.toLowerCase().includes(q))
      );
    });
  }, [contracts, searchQuery, statusFilter]);

  const today = getTodayDateString();

  const formatDualCurrency = (iqd: number, usd: number) => {
    if (iqd > 0 && usd > 0) {
      return (
        <div className="space-y-0.5">
          <div className="text-lg sm:text-xl font-extrabold text-[#122E1F] tabular-nums">
            {formatQistMoney(iqd, 'IQD')}
          </div>
          <div className="text-xs font-bold text-emerald-700 tabular-nums">
            + {formatQistMoney(usd, 'USD')}
          </div>
        </div>
      );
    }
    if (usd > 0) {
      return (
        <div className="text-lg sm:text-xl font-extrabold text-[#122E1F] tabular-nums">
          {formatQistMoney(usd, 'USD')}
        </div>
      );
    }
    return (
      <div className="text-lg sm:text-xl font-extrabold text-[#122E1F] tabular-nums">
        {formatQistMoney(iqd, 'IQD')}
      </div>
    );
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">گرێبەستە چالاکەکان</span>
            <Users size={16} className="text-[#122E1F]" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#122E1F] tabular-nums">
            {kpis.activeCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            کۆی گشتی: {contracts.length} · تەواوبوو: {kpis.completedCount}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">کۆی گشتی قیستەکان</span>
            <Wallet size={16} className="text-[#B28B23]" />
          </div>
          {formatDualCurrency(kpis.totalIqd, kpis.totalUsd)}
          <div className="text-[11px] text-slate-500 mt-1">سەرجەم گرێبەستە تۆمارکراوەکان</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">پارەی وەرگیراو</span>
            <TrendingUp size={16} className="text-emerald-600" />
          </div>
          {formatDualCurrency(kpis.paidIqd, kpis.paidUsd)}
          <div className="text-[11px] text-emerald-700 mt-1">پێشەکی + قیستە دراوەکان</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">بڕی ماوە</span>
            <BadgeDollarSign size={16} className="text-amber-600" />
          </div>
          {formatDualCurrency(kpis.remainingIqd, kpis.remainingUsd)}
          <div className="text-[11px] text-amber-700 mt-1">ماوە بۆ وەرگرتنەوە</div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-[#122E1F]">تۆماری قیستی موچەخۆران</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            تۆمارکردنی کڕیاری نوێ، نیشانەکردنی پارەدانی مانگانە، و ناردنی لینکی تایبەت بۆ کڕیار.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          {showAddForm ? <X size={18} /> : <Plus size={18} />}
          <span>{showAddForm ? 'داخستنی فۆرم' : 'تۆمارکردنی قیستی نوێ'}</span>
        </button>
      </div>

      {/* Error banner */}
      {actionError && (
        <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Recently Created Customer Link Banner */}
      {createdContract && (
        <div className="bg-[#122E1F] text-white rounded-2xl p-5 border border-[#D4AF37]/40 shadow-lg">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={20} className="text-[#D4AF37] shrink-0" />
              <div>
                <div className="font-extrabold text-sm text-[#F5DF97]">
                  قیستەکە بە سەرکەوتوویی تۆمارکرا — {createdContract.customerName}
                </div>
                <div className="text-xs text-emerald-100/75 mt-0.5">
                  ئەم لینکە بنێرە بۆ کڕیار تا هەموو کاتێک بڕی پارەدراو و ماوەی قیستەکەی ببینێت:
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreatedContract(null)}
              className="text-emerald-200/70 hover:text-white p-1 cursor-pointer"
              aria-label="داخستن"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 bg-[#0d2217] border border-[#D4AF37]/30 rounded-xl p-3">
            <code
              dir="ltr"
              className="flex-1 text-xs sm:text-sm font-mono text-[#F5DF97] break-all px-2 py-1 text-left"
            >
              {buildQistCustomerUrl(createdContract.code)}
            </code>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(buildQistCustomerUrl(createdContract.code), `new_${createdContract.id}`)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] font-extrabold text-xs whitespace-nowrap cursor-pointer transition-colors"
              >
                {copiedId === `new_${createdContract.id}` ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copiedId === `new_${createdContract.id}` ? 'کۆپیکرا' : 'کۆپیکردنی لینک'}
                </span>
              </button>
              <a
                href={buildCustomerWhatsAppShareUrl(createdContract)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs whitespace-nowrap transition-colors"
              >
                <MessageCircle size={14} />
                <span>ناردن بە واتسئەپ</span>
              </a>
              <a
                href={buildQistCustomerUrl(createdContract.code)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs whitespace-nowrap transition-colors"
              >
                <ExternalLink size={14} />
                <span>بینین</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Create New Qist Contract Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateContract}
          className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5"
        >
          <div className="border-b border-slate-100 pb-3">
            <h4 className="font-extrabold text-base text-[#122E1F]">
              فۆرمی تۆمارکردنی قیستی نوێ (موچەخۆر)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              زانیاری کڕیار و بڕی قیست بنووسە؛ خشتەی مانگانە و لینکی تایبەت بە شێوەی خۆکار دروست دەبن.
            </p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold">
              <AlertCircle size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                ناوی سیانی کڕیار (موچەخۆر) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="بۆ نموونە: ئارام محەمەد ئەحمەد"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-semibold text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                ژمارە مۆبایل (واتسئەپ) <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0770 000 0000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-semibold text-slate-900 text-left"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                فەرمانگە / شوێنی مووچە (ئارەزوومەندانە)
              </label>
              <input
                type="text"
                value={workplace}
                onChange={(e) => setWorkplace(e.target.value)}
                placeholder="بۆ نموونە: بەڕێوەبەرایەتی پەروەردە / تەندروستی"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-medium text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                جۆری گەشت یان خزمەتگوزاری (ئارەزوومەندانە)
              </label>
              <input
                type="text"
                value={serviceTitle}
                onChange={(e) => setServiceTitle(e.target.value)}
                placeholder="بۆ نموونە: گەشتی تورکیا - ٧ ڕۆژ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-medium text-slate-900"
              />
            </div>
          </div>

          {/* Financial Details */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">جۆری دراو</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('IQD');
                    setIsCustomMonthly(false);
                  }}
                  className={`min-h-[42px] rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                    currency === 'IQD'
                      ? 'bg-[#122E1F] text-[#F5DF97] border-[#122E1F]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  دینار (IQD)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency('USD');
                    setIsCustomMonthly(false);
                  }}
                  className={`min-h-[42px] rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                    currency === 'USD'
                      ? 'bg-[#122E1F] text-[#F5DF97] border-[#122E1F]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  دۆلار (USD)
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                کۆی گشتی پارە ({currency}) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                step={currency === 'USD' ? '0.01' : '1'}
                dir="ltr"
                value={totalAmountRaw}
                onChange={(e) => setTotalAmountRaw(e.target.value)}
                placeholder={currency === 'IQD' ? '1200000' : '800'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-slate-900 text-left tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                پێشەکی ({currency}) — ئەگەر هەبێت
              </label>
              <input
                type="number"
                min="0"
                step={currency === 'USD' ? '0.01' : '1'}
                dir="ltr"
                value={downPaymentRaw}
                onChange={(e) => setDownPaymentRaw(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-slate-900 text-left tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                ماوەی قیست (بە مانگ) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  max="60"
                  dir="ltr"
                  value={durationMonthsRaw}
                  onChange={(e) => {
                    setDurationMonthsRaw(e.target.value);
                    setIsCustomMonthly(false);
                  }}
                  className="w-24 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-slate-900 text-center tabular-nums"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {DURATION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setDurationMonthsRaw(String(m));
                        setIsCustomMonthly(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums border cursor-pointer transition-colors ${
                        parsedMonths === m
                          ? 'bg-[#122E1F] text-[#F5DF97] border-[#122E1F]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m}م
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  بڕی قیستی مانگانە ({currency})
                </label>
                {isCustomMonthly && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomMonthly(false);
                      setMonthlyAmountRaw('');
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    حیسابکردنی خۆکار
                  </button>
                )}
              </div>
              <input
                type="number"
                min="0"
                step={currency === 'USD' ? '0.01' : '1'}
                dir="ltr"
                value={isCustomMonthly ? monthlyAmountRaw : String(autoMonthly || '')}
                onChange={(e) => {
                  setIsCustomMonthly(true);
                  setMonthlyAmountRaw(e.target.value);
                }}
                placeholder="بە شێوەی خۆکار حیساب دەکرێت"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-[#122E1F] text-left tabular-nums bg-emerald-50/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                بەرواری یەکەم قیست <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                dir="ltr"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-semibold text-slate-900 text-left"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              تێبینی (ئارەزوومەندانە)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="هەر تێبینییەکی پێویست دەربارەی قیستەکە..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm text-slate-900"
            />
          </div>

          {/* Live Calculation Preview + Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <div className="text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-800">
                پوختەی خشتەی قیست:{' '}
                <span className="text-[#122E1F] tabular-nums">
                  {parsedMonths} مانگ × {formatQistMoney(effectiveMonthly, currency)}
                </span>
              </div>
              <div className="tabular-nums text-slate-500">
                کۆی گشتی: {formatQistMoney(parsedTotal, currency)} · پێشەکی:{' '}
                {formatQistMoney(parsedDown, currency)} · ماوە بۆ قیست:{' '}
                {formatQistMoney(Math.max(0, parsedTotal - parsedDown), currency)}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAddForm(false);
                }}
                className="px-4 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-xl bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] font-extrabold text-sm transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-sm"
              >
                {isSubmitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                <span>تۆمارکردن و دروستکردنی لینک</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بە ناوی کڕیار، ژمارە مۆبایل، کۆدی قیست، یان فەرمانگە..."
            className="w-full pr-10 pl-4 min-h-[44px] rounded-xl bg-white border border-slate-200 focus:border-[#122E1F] focus:outline-none text-sm text-slate-800"
          />
        </div>

        <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shrink-0">
          {(
            [
              { id: 'all', label: `هەموو (${contracts.length})` },
              { id: 'active', label: `بەردەوام (${kpis.activeCount})` },
              { id: 'completed', label: `تەواوبوو (${kpis.completedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#122E1F] text-[#F5DF97]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contracts List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {isLoadingList ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 size={24} className="animate-spin text-[#122E1F]" />
            <span className="text-sm font-medium">بارکردنی تۆمارەکانی قیست...</span>
          </div>
        ) : filteredContracts.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Wallet size={36} className="mx-auto text-slate-300 mb-3" />
            <div className="text-sm font-bold text-slate-700">
              {contracts.length === 0
                ? 'هێشتا هیچ تۆمارێکی قیست نییە'
                : 'هیچ تۆمارێک لەگەڵ گەڕانەکەت نەگونجا'}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {contracts.length === 0
                ? 'کلیک لە «تۆمارکردنی قیستی نوێ» بکە بۆ زیادکردنی یەکەم موچەخۆر.'
                : 'وشەی گەڕان یان فلتەرەکە بگۆڕە.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredContracts.map((contract) => {
              const summary = computeQistSummary(contract);
              const isExpanded = expandedId === contract.id;
              const customerUrl = buildQistCustomerUrl(contract.code);

              return (
                <div key={contract.id} className="transition-colors">
                  {/* Compact Contract Row */}
                  <div className="p-4 sm:p-5 hover:bg-slate-50/70">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Customer Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : contract.id)}
                            className="text-base font-extrabold text-[#122E1F] hover:text-emerald-800 text-right cursor-pointer"
                          >
                            {contract.customerName}
                          </button>
                          <span
                            className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${
                              contract.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : summary.overdueCount > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {contract.status === 'completed'
                              ? 'تەواوبووە'
                              : summary.overdueCount > 0
                              ? `${summary.overdueCount} قیستی دواکەوتوو`
                              : 'بەردەوام'}
                          </span>
                        </div>

                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span dir="ltr" className="font-mono font-semibold text-slate-700">
                            {contract.customerPhone}
                          </span>
                          <span>·</span>
                          <span dir="ltr" className="font-mono font-bold text-[#122E1F]">
                            {contract.code}
                          </span>
                          {contract.workplace && (
                            <>
                              <span>·</span>
                              <span>{contract.workplace}</span>
                            </>
                          )}
                          {contract.serviceTitle && (
                            <>
                              <span>·</span>
                              <span>{contract.serviceTitle}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Financial Snapshot */}
                      <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0 text-right">
                        <div>
                          <div className="text-[11px] text-slate-400 font-semibold">کۆی گشتی</div>
                          <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatQistMoney(contract.totalAmount, contract.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400 font-semibold">پارەی دراو</div>
                          <div className="text-sm font-extrabold text-emerald-700 tabular-nums">
                            {formatQistMoney(summary.totalPaid, contract.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400 font-semibold">ماوە</div>
                          <div className="text-sm font-extrabold text-amber-700 tabular-nums">
                            {formatQistMoney(summary.remainingAmount, contract.currency)}
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyText(customerUrl, contract.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-slate-200 hover:border-[#122E1F] text-slate-700 hover:text-[#122E1F] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                          title="کۆپیکردنی لینکی کڕیار"
                        >
                          {copiedId === contract.id ? (
                            <Check size={14} className="text-emerald-600" />
                          ) : (
                            <Copy size={14} />
                          )}
                          <span>{copiedId === contract.id ? 'کۆپیکرا' : 'لینکی کڕیار'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : contract.id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-[#122E1F] text-[#F5DF97]'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-[#122E1F]'
                          }`}
                        >
                          <span>
                            قیستەکان ({summary.paidInstallments}/{summary.totalInstallments})
                          </span>
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Slim Progress Line */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-[#D4AF37] to-[#122E1F] transition-all duration-300"
                          style={{ width: `${summary.progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums shrink-0">
                        {summary.progressPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Expanded Installment Payment Checklist */}
                  {isExpanded && (
                    <div className="bg-slate-50/80 border-t border-slate-100 p-4 sm:p-5 space-y-4">
                      {/* Contract Meta & Share Bar */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            قیستی مانگانە:{' '}
                            <strong className="text-slate-900 tabular-nums">
                              {formatQistMoney(contract.monthlyAmount, contract.currency)}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            پێشەکی:{' '}
                            <strong className="text-slate-900 tabular-nums">
                              {formatQistMoney(contract.downPayment, contract.currency)}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            ماوە: <strong className="text-slate-900">{contract.durationMonths} مانگ</strong>
                          </span>
                          <span>·</span>
                          <span>تۆمارکراوە لەلایەن: {contract.createdByStaffName}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={buildCustomerWhatsAppShareUrl(contract)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
                          >
                            <MessageCircle size={14} />
                            <span>ناردنی لینک بە واتسئەپ</span>
                          </a>
                          <a
                            href={customerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-white border border-slate-200 hover:border-[#122E1F] text-slate-700 text-xs font-bold whitespace-nowrap transition-colors"
                          >
                            <ExternalLink size={14} />
                            <span>پەڕەی کڕیار</span>
                          </a>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(contract)}
                              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-white border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <Trash2 size={14} />
                              <span>سڕینەوە</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {contract.notes && (
                        <div className="text-xs text-slate-600 bg-white border border-slate-200/80 rounded-xl px-3.5 py-2.5">
                          <span className="font-bold text-slate-800">تێبینی: </span>
                          {contract.notes}
                        </div>
                      )}

                      {/* Monthly Installments Schedule */}
                      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden divide-y divide-slate-100">
                        {contract.installments.map((item) => {
                          const toggleKey = `${contract.id}_${item.index}`;
                          const isBusy = togglingKey === toggleKey;
                          const isOverdue = !item.isPaid && item.dueDate < today;

                          return (
                            <div
                              key={item.index}
                              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 ${
                                item.isPaid ? 'bg-emerald-50/35' : ''
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono font-extrabold shrink-0 ${
                                    item.isPaid
                                      ? 'bg-emerald-600 text-white'
                                      : isOverdue
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {item.isPaid ? <Check size={15} /> : item.index}
                                </div>

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-slate-900">
                                      قیستی مانگی {item.index}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500">
                                      <Calendar size={12} />
                                      {item.dueDate}
                                    </span>
                                    {isOverdue && (
                                      <span className="text-[11px] font-bold text-amber-700">
                                        · کاتی تێپەڕیوە
                                      </span>
                                    )}
                                  </div>

                                  {item.isPaid ? (
                                    <div className="text-[11px] text-emerald-700 mt-0.5 flex flex-wrap items-center gap-1.5">
                                      <span>پارەدراوە</span>
                                      {item.paidAt && (
                                        <>
                                          <span>·</span>
                                          <span dir="ltr" className="font-mono">
                                            {new Date(item.paidAt).toLocaleDateString('en-CA')}
                                          </span>
                                        </>
                                      )}
                                      {item.collectedBy && (
                                        <>
                                          <span>·</span>
                                          <span>وەرگیراوە لەلایەن: {item.collectedBy}</span>
                                        </>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                                      <Clock size={11} />
                                      <span>چاوەڕوانی پارەدان</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                                  {formatQistMoney(item.amount, contract.currency)}
                                </div>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleToggleInstallment(contract.id, item.index)}
                                  className={`inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors disabled:opacity-60 cursor-pointer ${
                                    item.isPaid
                                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                      : 'bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97]'
                                  }`}
                                >
                                  {isBusy ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : item.isPaid ? (
                                    <>
                                      <RotateCcw size={13} />
                                      <span>پاشگەزبوونەوە</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check size={14} />
                                      <span>پارەدرا</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900">سڕینەوەی تۆماری قیست</h4>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              دڵنیایت لە سڕینەوەی تۆماری قیستی{' '}
              <strong className="text-slate-900">{deleteTarget.customerName}</strong> (کۆد:{' '}
              <span className="font-mono">{deleteTarget.code}</span>)؟ ئەم کردارە ناگەڕێتەوە و لینکی
              کڕیارەکەش لەکار دەکەوێت.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>بەڵێ، بیسڕەوە</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
