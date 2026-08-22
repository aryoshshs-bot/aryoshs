/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Ticket, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Check, 
  AlertCircle, 
  AlertTriangle,
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Sparkles, 
  RefreshCw, 
  Search, 
  Percent, 
  Sliders, 
  Tag, 
  Calendar, 
  Hash, 
  ToggleLeft, 
  ToggleRight, 
  X, 
  Loader2,
  Share2,
  Zap,
  Users
} from 'lucide-react';
import { ESimVoucher } from '../types';
import { voucherService } from '../lib/voucherService';

function formatTimestampForDateInput(ts: number | null | undefined): string {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

export default function AdminVouchersTab() {
  const [vouchers, setVouchers] = useState<ESimVoucher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newPercentage, setNewPercentage] = useState<number>(15);
  const [newDescription, setNewDescription] = useState('');
  const [newMaxUses, setNewMaxUses] = useState<string>('');
  const [newExpiresAt, setNewExpiresAt] = useState<string>('');
  const [newIsActive, setNewIsActive] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // Edit Modal State
  const [editingVoucher, setEditingVoucher] = useState<ESimVoucher | null>(null);
  const [editCode, setEditCode] = useState<string>('');
  const [editPercentage, setEditPercentage] = useState<number>(15);
  const [editDescription, setEditDescription] = useState('');
  const [editMaxUses, setEditMaxUses] = useState<string>('');
  const [editExpiresAt, setEditExpiresAt] = useState<string>('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Delete Modal State
  const [deletingVoucher, setDeletingVoucher] = useState<ESimVoucher | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);

  // Toast Feedback State
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Quick Adjustment Inline State
  const [adjustingId, setAdjustingId] = useState<string | null>(null);

  // Fetch / Subscribe to vouchers
  const loadVouchers = async () => {
    setIsRefreshing(true);
    try {
      const data = await voucherService.getAllVouchers();
      setVouchers(data);
    } catch (err) {
      console.error('Failed to load vouchers:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadVouchers();

    // Listen to real-time updates
    const unsubscribe = voucherService.subscribeToVouchers((updated) => {
      setVouchers(updated);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Filtered Vouchers
  const filteredVouchers = vouchers.filter((v) => {
    const matchesSearch = 
      v.code.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
      (v.description && v.description.toLowerCase().includes(searchQuery.toLowerCase().trim()));

    if (!matchesSearch) return false;
    if (filterStatus === 'active') return v.isActive;
    if (filterStatus === 'inactive') return !v.isActive;
    return true;
  });

  // Analytics Metrics
  const totalVouchersCount = vouchers.length;
  const activeVouchersCount = vouchers.filter(v => v.isActive).length;
  const totalUsesCount = vouchers.reduce((sum, v) => sum + (v.usedCount || 0), 0);
  const maxDiscountPercentage = vouchers.reduce((max, v) => Math.max(max, v.discountPercentage || 0), 0);

  // Quick Generator
  const handleGenerateQuickCode = (presetPercent: number) => {
    const prefixes = ['COACH', 'TRAVEL', 'DISCOUNT', 'VIP', 'OFFER', 'ESIM'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const generated = `${prefix}${presetPercent}`;
    setNewCode(generated);
    setNewPercentage(presetPercent);
    setNewDescription(`داشکاندنی تایبەتی %${presetPercent} بۆ کڕیارانی eSIM`);
    setShowCreateModal(true);
  };

  // Handle Copy Code
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Handle Quick Status Toggle
  const handleToggleActive = async (voucher: ESimVoucher) => {
    try {
      const nextActive = !voucher.isActive;
      setVouchers(prev => prev.map(v => v.id === voucher.id ? { ...v, isActive: nextActive } : v));
      await voucherService.updateVoucher(voucher.id, {
        isActive: nextActive
      });
      showToast(nextActive ? `کۆپۆنی ${voucher.code} چالاککرا` : `کۆپۆنی ${voucher.code} ناچالاککرا`);
    } catch (err) {
      console.error('Failed to toggle status:', err);
      showToast('نەتوانرا دۆخی کۆپۆن بگۆڕدرێت', 'error');
      loadVouchers();
    }
  };

  // Quick Percentage Adjustment (+5% / -5%)
  const handleAdjustPercentage = async (voucher: ESimVoucher, delta: number) => {
    const nextVal = Math.min(100, Math.max(1, (voucher.discountPercentage || 0) + delta));
    if (nextVal === voucher.discountPercentage) return;

    setAdjustingId(voucher.id);
    setVouchers(prev => prev.map(v => v.id === voucher.id ? { ...v, discountPercentage: nextVal } : v));
    try {
      await voucherService.updateVoucher(voucher.id, {
        discountPercentage: nextVal
      });
      showToast(`داشکاندنی کۆپۆنی ${voucher.code} کرا بە %${nextVal}`);
    } catch (err) {
      console.error('Failed to adjust percentage:', err);
      showToast('نەتوانرا ڕێژەی داشکاندن بگۆڕدرێت', 'error');
      loadVouchers();
    } finally {
      setAdjustingId(null);
    }
  };

  // Create Voucher Handler
  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCode.trim().toUpperCase();

    if (!cleanCode) {
      setCreateError('تکایە کۆدی داشکاندن بنووسە');
      return;
    }

    if (newPercentage < 1 || newPercentage > 100) {
      setCreateError('ڕێژەی داشکاندن دەبێت لە نێوان 1٪ بۆ 100٪ بێت');
      return;
    }

    setIsSubmittingCreate(true);
    setCreateError(null);

    try {
      const res = await voucherService.createVoucher({
        code: cleanCode,
        discountPercentage: Number(newPercentage),
        description: newDescription.trim() || undefined,
        maxUses: newMaxUses ? Number(newMaxUses) : undefined,
        expiresAt: newExpiresAt || undefined,
        isActive: newIsActive
      });

      if (res.success && res.voucher) {
        setVouchers(prev => [res.voucher!, ...prev.filter(v => v.id !== res.voucher!.id)]);
        setShowCreateModal(false);
        setNewCode('');
        setNewPercentage(15);
        setNewDescription('');
        setNewMaxUses('');
        setNewExpiresAt('');
        setNewIsActive(true);
        showToast(`کۆپۆنی ${cleanCode} بە سەرکەوتوویی دروستکرا`);
        loadVouchers();
      } else {
        setCreateError(res.error || 'نەتوانرا کۆپۆن دروست بکرێت');
      }
    } catch (err: any) {
      setCreateError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (voucher: ESimVoucher) => {
    setEditingVoucher(voucher);
    setEditCode(voucher.code);
    setEditPercentage(voucher.discountPercentage || 15);
    setEditDescription(voucher.description || '');
    setEditMaxUses(voucher.maxUses ? String(voucher.maxUses) : '');
    setEditExpiresAt(formatTimestampForDateInput(voucher.expiresAt));
    setEditIsActive(voucher.isActive);
    setEditError(null);
  };

  // Save Edit Handler
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVoucher) return;

    const cleanCode = editCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) {
      setEditError('تکایە کۆدی داشکاندن بنووسە');
      return;
    }

    if (editPercentage < 1 || editPercentage > 100) {
      setEditError('ڕێژەی داشکاندن دەبێت لە نێوان 1٪ بۆ 100٪ بێت');
      return;
    }

    setIsSubmittingEdit(true);
    setEditError(null);

    try {
      const res = await voucherService.updateVoucher(editingVoucher.id, {
        code: cleanCode,
        discountPercentage: Number(editPercentage),
        description: editDescription.trim() || undefined,
        maxUses: editMaxUses ? Number(editMaxUses) : undefined,
        expiresAt: editExpiresAt || undefined,
        isActive: editIsActive
      });

      if (res.success) {
        setVouchers(prev => prev.map(v => v.id === editingVoucher.id ? {
          ...v,
          code: cleanCode,
          discountPercentage: Number(editPercentage),
          description: editDescription.trim() || '',
          maxUses: editMaxUses ? Number(editMaxUses) : undefined,
          expiresAt: editExpiresAt || null,
          isActive: editIsActive
        } : v));
        setEditingVoucher(null);
        showToast(`کۆپۆنی ${cleanCode} بە سەرکەوتوویی نوێکرایەوە`);
        loadVouchers();
      } else {
        setEditError(res.error || 'نەتوانرا دەستکارییەکە پاشەکەوت بکرێت');
      }
    } catch (err: any) {
      setEditError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Delete Voucher Handler
  const handleDeleteVoucher = async () => {
    if (!deletingVoucher) return;
    const targetId = deletingVoucher.id;
    const targetCode = deletingVoucher.code;

    setIsSubmittingDelete(true);
    setDeleteError(null);

    try {
      // Optimistic delete in UI state
      setVouchers(prev => prev.filter(v => v.id !== targetId));

      const res = await voucherService.deleteVoucher(targetId);
      if (res.success) {
        setDeletingVoucher(null);
        showToast(`کۆپۆنی ${targetCode} بە سەرکەوتوویی سڕدرایەوە`);
        loadVouchers();
      } else {
        setDeleteError(res.error || 'نەتوانرا کۆپۆن بسڕدرێتەوە');
        loadVouchers();
      }
    } catch (err: any) {
      setDeleteError(err.message || 'هەڵەیەک ڕوویدا لە کاتی سڕینەوە');
      loadVouchers();
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  return (
    <div className="space-y-6 text-right relative" dir="rtl">
      {/* Toast Feedback Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 text-sm font-bold border ${
              toast.type === 'success'
                ? 'bg-emerald-950 text-emerald-100 border-emerald-500/50 shadow-emerald-950/50'
                : 'bg-rose-950 text-rose-100 border-rose-500/50 shadow-rose-950/50'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 size={20} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle size={20} className="text-rose-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Top Header Card */}
      <div className="bg-gradient-to-l from-[#122E1F] via-[#163a27] to-[#0F2218] rounded-3xl p-6 md:p-8 text-white border border-[#D4AF37]/30 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F5DF97] text-xs font-bold mb-3">
              <Sparkles size={14} className="text-[#D4AF37]" />
              <span>بەڕێوەبردنی کۆپۆن و داشکاندنەکانی کڕینی سیمکارت</span>
            </div>
            <h2 className="text-xl md:text-3xl font-black text-[#F5DF97] tracking-tight">
              کۆپۆنەکانی داشکاندن (eSIM Vouchers & Promos)
            </h2>
            <p className="text-xs md:text-sm text-emerald-100/70 mt-1 max-w-2xl leading-relaxed">
              لێرەوە دەتوانیت کۆدی داشکاندنی نوێ دروست بکەیت، ڕێژەی داشکاندن (%) دیاری بکەیت، ژمارەی بەکارهێنان سنووردار بکەیت، و دۆخی کۆپۆنەکان بگۆڕیت.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadVouchers}
              disabled={isRefreshing}
              className="p-3 bg-[#0a1810] hover:bg-[#1B402B] text-[#F5DF97] rounded-2xl border border-[#D4AF37]/30 transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
              title="نوێکردنەوەی لیست"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">نوێکردنەوە</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNewCode('');
                setNewPercentage(15);
                setNewDescription('');
                setNewMaxUses('');
                setNewExpiresAt('');
                setNewIsActive(true);
                setShowCreateModal(true);
              }}
              className="bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-5 py-3 rounded-2xl font-black text-xs md:text-sm shadow-xl active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus size={18} />
              <span>دروستکردنی کۆپۆنی نوێ</span>
            </button>
          </div>
        </div>

        {/* Quick Generator Chips */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-emerald-100/70 font-bold flex items-center gap-1.5 ml-2">
            <Zap size={14} className="text-[#D4AF37]" />
            <span>کۆدی خێرای ئامادەکراو:</span>
          </span>
          {[10, 15, 20, 25, 30].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handleGenerateQuickCode(pct)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#D4AF37] hover:text-[#0d2217] text-white border border-white/15 text-xs font-bold transition-colors cursor-pointer font-mono"
            >
              +{pct}٪ داشکاندن
            </button>
          ))}
        </div>
      </div>

      {/* Analytics Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Vouchers */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-bold block mb-1">سەرجەم کۆپۆنەکان</span>
            <span className="text-2xl font-black font-mono text-[#0F2218]">{totalVouchersCount}</span>
            <span className="text-[11px] text-gray-400 block mt-0.5">کۆدی تۆمارکراو</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#D4AF37] flex items-center justify-center border border-amber-200">
            <Ticket size={24} />
          </div>
        </div>

        {/* Active Vouchers */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-bold block mb-1">کۆپۆنی چالاک</span>
            <span className="text-2xl font-black font-mono text-emerald-700">{activeVouchersCount}</span>
            <span className="text-[11px] text-emerald-600 block mt-0.5">ئامادە بۆ بەکارهێنان</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
            <CheckCircle2 size={24} />
          </div>
        </div>

        {/* Total Redemptions */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-bold block mb-1">کۆی بەکارهێنانەکان</span>
            <span className="text-2xl font-black font-mono text-blue-700">{totalUsesCount}</span>
            <span className="text-[11px] text-blue-600 block mt-0.5">جار لە کڕینەکاندا</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
            <Users size={24} />
          </div>
        </div>

        {/* Max Discount */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-bold block mb-1">بەرزترین داشکاندن</span>
            <span className="text-2xl font-black font-mono text-[#D4AF37]">%{maxDiscountPercentage}</span>
            <span className="text-[11px] text-gray-400 block mt-0.5">ئەوپەڕی ڕێژەی داشکاندن</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#D4AF37] flex items-center justify-center border border-amber-200">
            <Percent size={24} />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بەپێی کۆد یان وەسف..."
            className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-xs font-bold focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              filterStatus === 'all'
                ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                : 'bg-[#F4F7F5] text-gray-600 hover:bg-gray-200'
            }`}
          >
            هەموو ({vouchers.length})
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus('active')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              filterStatus === 'active'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-[#F4F7F5] text-gray-600 hover:bg-gray-200'
            }`}
          >
            چالاکەکان ({activeVouchersCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterStatus('inactive')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              filterStatus === 'inactive'
                ? 'bg-rose-800 text-white shadow-sm'
                : 'bg-[#F4F7F5] text-gray-600 hover:bg-gray-200'
            }`}
          >
            ناچالاکەکان ({vouchers.length - activeVouchersCount})
          </button>
        </div>
      </div>

      {/* Vouchers Table / Grid */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-gray-200">
          <Loader2 size={36} className="animate-spin text-[#D4AF37] mx-auto mb-3" />
          <p className="text-xs font-bold text-gray-500">خوێندنەوەی کۆپۆنەکان لە بنکەی دراوە...</p>
        </div>
      ) : filteredVouchers.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-gray-200">
          <Ticket size={48} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-black text-gray-700 mb-1">هیچ کۆپۆنێک نەدۆزرایەوە</h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-5">
            {searchQuery ? 'هیچ کۆپۆنێک بەپێی ئەم گەڕانە نەدۆزرایەوە.' : 'هێشتا هیچ کۆپۆنێکی داشکاندنت زیاد نەکردووە.'}
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="bg-[#122E1F] text-[#F5DF97] px-6 py-2.5 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-2 hover:bg-[#1B402B]"
          >
            <Plus size={16} />
            <span>یەکەم کۆپۆن دروست بکە</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right whitespace-nowrap">
              <thead className="bg-[#122E1F] text-[#F5DF97] font-black">
                <tr>
                  <th className="p-4">کۆدی داشکاندن</th>
                  <th className="p-4">ڕێژەی داشکاندن (%)</th>
                  <th className="p-4">دۆخی کارایی</th>
                  <th className="p-4">ژمارەی بەکارهێنان</th>
                  <th className="p-4">بەسەرچوون</th>
                  <th className="p-4">وەسف / تێبینی</th>
                  <th className="p-4 text-center">کردارەکان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredVouchers.map((voucher, idx) => (
                  <tr key={voucher.id} className={idx % 2 === 0 ? 'bg-white hover:bg-amber-50/20' : 'bg-[#FAFCFB] hover:bg-amber-50/20'}>
                    {/* Voucher Code & Copy */}
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="font-mono font-black text-sm text-[#0F2218] tracking-wider px-3 py-1 rounded-xl bg-gray-100 border border-gray-200">
                          {voucher.code}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(voucher.code)}
                          className="p-1.5 text-gray-400 hover:text-[#D4AF37] hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="کۆپیکردنی کۆد"
                        >
                          {copiedCode === voucher.code ? (
                            <Check size={15} className="text-emerald-600" />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Percentage Adjustment */}
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {/* Inline Decrement */}
                        <button
                          type="button"
                          disabled={adjustingId === voucher.id || (voucher.discountPercentage || 0) <= 1}
                          onClick={() => handleAdjustPercentage(voucher, -5)}
                          className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs cursor-pointer disabled:opacity-30"
                          title="کەمکردنەوەی 5٪"
                        >
                          -5
                        </button>

                        <span className="font-mono font-black text-sm text-emerald-800 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 min-w-[50px] text-center">
                          %{voucher.discountPercentage}
                        </span>

                        {/* Inline Increment */}
                        <button
                          type="button"
                          disabled={adjustingId === voucher.id || (voucher.discountPercentage || 0) >= 100}
                          onClick={() => handleAdjustPercentage(voucher, 5)}
                          className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs cursor-pointer disabled:opacity-30"
                          title="زیادکردنی 5٪"
                        >
                          +5
                        </button>
                      </div>
                    </td>

                    {/* Active Status Toggle */}
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(voucher)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black cursor-pointer transition-all ${
                          voucher.isActive
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {voucher.isActive ? (
                          <>
                            <CheckCircle2 size={13} />
                            <span>چالاکە</span>
                          </>
                        ) : (
                          <>
                            <X size={13} />
                            <span>ناچالاکە</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Usage Count */}
                    <td className="p-4 font-mono font-bold text-gray-700">
                      <span>{voucher.usedCount || 0} جار</span>
                      {voucher.maxUses && (
                        <span className="text-gray-400 text-[11px] block">
                          سنوور: {voucher.maxUses}
                        </span>
                      )}
                    </td>

                    {/* Expiration */}
                    <td className="p-4 text-gray-600 text-[11px]">
                      {voucher.expiresAt ? (
                        <span className="font-mono text-gray-700">
                          {new Date(voucher.expiresAt).toLocaleDateString('en-GB')}
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-bold">هەمیشەیی</span>
                      )}
                    </td>

                    {/* Description */}
                    <td className="p-4 text-gray-500 max-w-xs truncate text-[11px]">
                      {voucher.description || '-'}
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(voucher)}
                          className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl cursor-pointer transition-colors"
                          title="دەستکاریکردن و گۆڕینی ڕێژە"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingVoucher(voucher)}
                          className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl cursor-pointer transition-colors"
                          title="سڕینەوەی کۆپۆن"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE VOUCHER MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl border border-[#D4AF37]/30 text-right space-y-5 relative max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#122E1F] text-[#F5DF97] flex items-center justify-center">
                    <Ticket size={22} />
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-black text-[#0F2218]">دروستکردنی کۆپۆنی داشکاندن</h3>
                    <p className="text-xs text-gray-400">کۆدی نوێ بۆ کڕیارانی سیمکارت دروست بکە</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 text-gray-400 hover:text-black rounded-lg cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {createError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <form onSubmit={handleCreateVoucher} className="space-y-4 text-xs">
                {/* Code Field */}
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700 block">کۆدی داشکاندن (Voucher Code)</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="بۆ نموونە: COACH20 یان SUMMER15"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 font-mono font-black text-sm text-[#0F2218] tracking-wider focus:outline-none focus:border-[#D4AF37]"
                    dir="ltr"
                  />
                  <span className="text-[11px] text-gray-400">کۆدەکە بە پیتی گەورەی ئینگلیزی دەبێت و بۆشایی وەرناگرێت.</span>
                </div>

                {/* Percentage Slider & Number */}
                <div className="space-y-2 bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-gray-800">ڕێژەی داشکاندن (Discount Percentage)</label>
                    <span className="font-mono font-black text-lg text-emerald-700">%{newPercentage}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    step="1"
                    value={newPercentage}
                    onChange={(e) => setNewPercentage(Number(e.target.value))}
                    className="w-full accent-[#D4AF37] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-gray-400">
                    <span>1%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700 block">وەسف یان ناوی کەمپەین (ئارەزوومەندانە)</label>
                  <input
                    type="text"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="بۆ نموونە: داشکاندنی تایبەتی وەرزی پشوو"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {/* Max Uses & Expiration Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700 block">سنووری بەکارهێنان (Max Uses)</label>
                    <input
                      type="number"
                      min="1"
                      value={newMaxUses}
                      onChange={(e) => setNewMaxUses(e.target.value)}
                      placeholder="بەتاڵ = بێ سنوور"
                      className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2 font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700 block">بەرواری بەسەرچوون (Expires At)</label>
                    <input
                      type="date"
                      value={newExpiresAt}
                      onChange={(e) => setNewExpiresAt(e.target.value)}
                      className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2 font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Is Active Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-200">
                  <span className="font-bold text-gray-700">دۆخی کارابوون لە کاتی دروستکردندا</span>
                  <button
                    type="button"
                    onClick={() => setNewIsActive(!newIsActive)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                      newIsActive ? 'bg-emerald-600 text-white' : 'bg-gray-300 text-gray-700'
                    }`}
                  >
                    {newIsActive ? 'چالاکە' : 'ناچالاکە'}
                  </button>
                </div>

                {/* Submit Button */}
                <div className="pt-3 flex gap-3">
                  <button
                    type="submit"
                    disabled={isSubmittingCreate}
                    className="flex-1 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] py-3 rounded-xl font-black text-xs uppercase shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingCreate ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Plus size={16} />
                        <span>دروستکردن و پاشەکەوتکردن</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-5 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold text-xs cursor-pointer"
                  >
                    پاشگەزبوونەوە
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT VOUCHER MODAL */}
      <AnimatePresence>
        {editingVoucher && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl border border-[#D4AF37]/30 text-right space-y-5 relative max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#122E1F] text-[#F5DF97] flex items-center justify-center">
                    <Sliders size={22} />
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-black text-[#0F2218]">
                      دەستکاریکردنی کۆپۆنی <span className="font-mono text-[#D4AF37]">{editingVoucher.code}</span>
                    </h3>
                    <p className="text-xs text-gray-400">ڕێژەی داشکاندن، وەسف و سنووردارکردنەکان بگۆڕە</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingVoucher(null)}
                  className="p-1.5 text-gray-400 hover:text-black rounded-lg cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
                {/* Coupon Code Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-gray-800 flex items-center gap-1.5">
                      <Ticket size={15} className="text-[#D4AF37]" />
                      <span>کۆدی داشکاندن (Coupon Code)</span>
                    </label>
                    <span className="text-[10px] text-gray-400 font-mono">پیتی گەورە بە بێ بۆشایی</span>
                  </div>
                  <input
                    type="text"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="بۆ نموونە: SUMMER25"
                    className="w-full bg-[#F4F7F5] border border-gray-300 focus:border-[#D4AF37] rounded-xl px-4 py-3 font-mono font-black text-sm tracking-wider uppercase focus:outline-none text-[#0F2218] transition-colors"
                    dir="ltr"
                    required
                  />
                </div>

                {/* Percentage Slider & Number */}
                <div className="space-y-2 bg-[#F4F7F5] p-4 rounded-2xl border border-gray-200">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-gray-800">ڕێژەی داشکاندن (%)</label>
                    <span className="font-mono font-black text-xl text-emerald-700">%{editPercentage}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    step="1"
                    value={editPercentage}
                    onChange={(e) => setEditPercentage(Number(e.target.value))}
                    className="w-full accent-[#D4AF37] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-gray-400">
                    <span>1%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700 block">وەسف یان تێبینی</label>
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="بۆ نموونە: داشکاندنی هاوینە"
                    className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-4 py-2.5 font-bold focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {/* Max Uses & Expiration Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700 block">سنووری بەکارهێنان</label>
                    <input
                      type="number"
                      min="1"
                      value={editMaxUses}
                      onChange={(e) => setEditMaxUses(e.target.value)}
                      placeholder="بەتاڵ = بێ سنوور"
                      className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2 font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700 block">بەرواری بەسەرچوون</label>
                    <input
                      type="date"
                      value={editExpiresAt}
                      onChange={(e) => setEditExpiresAt(e.target.value)}
                      className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-3 py-2 font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Is Active Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-200">
                  <span className="font-bold text-gray-700">دۆخی کارایی کۆپۆن</span>
                  <button
                    type="button"
                    onClick={() => setEditIsActive(!editIsActive)}
                    className={`px-4 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                      editIsActive ? 'bg-emerald-600 text-white' : 'bg-gray-300 text-gray-700'
                    }`}
                  >
                    {editIsActive ? 'چالاکە' : 'ناچالاکە'}
                  </button>
                </div>

                {/* Submit Button */}
                <div className="pt-3 flex gap-3">
                  <button
                    type="submit"
                    disabled={isSubmittingEdit}
                    className="flex-1 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] py-3 rounded-xl font-black text-xs uppercase shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingEdit ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Check size={16} />
                        <span>پاشەکەوتکردنی گۆڕانکارییەکان</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingVoucher(null)}
                    className="px-5 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold text-xs cursor-pointer"
                  >
                    پاشگەزبوونەوە
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deletingVoucher && (
          <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 size={24} />
              </div>

              <div className="text-center">
                <h3 className="text-base font-black text-gray-900">سڕینەوەی کۆپۆنی داشکاندن</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  ئایا دڵنیایت دەتەوێت کۆپۆنی <strong className="text-rose-700 font-mono text-sm px-1.5 py-0.5 bg-rose-50 rounded border border-rose-200">{deletingVoucher.code}</strong> بسڕیتەوە؟ کڕیاران چیتر ناتوانن ئەم کۆدە بەکاربهێنن.
                </p>
              </div>

              {deleteError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingDelete}
                  onClick={handleDeleteVoucher}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl font-bold text-xs cursor-pointer shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingDelete ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>دەسڕدرێتەوە...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      <span>بەڵێ، بسڕەوە</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isSubmittingDelete}
                  onClick={() => {
                    setDeletingVoucher(null);
                    setDeleteError(null);
                  }}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  پاشگەزبوونەوە
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
