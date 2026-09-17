/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  UserPlus, 
  Copy, 
  Check, 
  ExternalLink, 
  Search, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Share2, 
  Phone, 
  Briefcase, 
  Building2, 
  Calendar, 
  MessageSquare, 
  Loader2,
  Sparkles,
  Link as LinkIcon,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EmployeeVerification } from '../types';
import { employeeService, buildVerificationUrl } from '../lib/employeeService';

export default function AdminEmployeesTab() {
  const [employees, setEmployees] = useState<EmployeeVerification[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // New Employee Form States
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [department, setDepartment] = useState('بەشی گەشتوگوزار و فڕۆکەوانی');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{ employee: EmployeeVerification; link: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Delete State
  const [employeeToDelete, setEmployeeToDelete] = useState<EmployeeVerification | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const unsubscribe = employeeService.subscribeToEmployees((list) => {
      setEmployees(list);
    });
    return unsubscribe;
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      alert('تکایە ناوی تەواوی کارمەند بنووسە');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await employeeService.createEmployee({
        fullName: fullName.trim(),
        roleTitle: roleTitle.trim() || 'کارمەندی فەرمی',
        department: department.trim() || 'بەشی گەشتوگوزار و فڕۆکەوانی',
        phone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (result.success && result.employee && result.link) {
        setGeneratedResult({
          employee: result.employee,
          link: result.link
        });
        // Reset form inputs
        setFullName('');
        setRoleTitle('');
        setPhone('');
        setNotes('');
      } else {
        alert(result.error || 'کێشەیەک ڕوویدا لە دروستکردنی بەستەر');
      }
    } catch (err) {
      console.error('Error generating employee verification:', err);
      alert('کێشەیەک ڕوویدا لە دروستکردنی بەستەر');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = (code: string, id: string) => {
    const url = buildVerificationUrl(code);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleToggleStatus = async (emp: EmployeeVerification) => {
    try {
      await employeeService.toggleStatus(emp.id, emp.status);
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  const handleConfirmDelete = async () => {
    if (!employeeToDelete) return;
    setIsDeleting(true);
    try {
      await employeeService.deleteEmployee(employeeToDelete.id);
      setEmployeeToDelete(null);
    } catch (err) {
      console.error('Failed to delete employee:', err);
      alert('سڕینەوە سەرکەوتوو نەبوو');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const term = search.toLowerCase().trim();
    const matchesSearch = !term || 
      emp.fullName.toLowerCase().includes(term) ||
      emp.code.toLowerCase().includes(term) ||
      (emp.roleTitle && emp.roleTitle.toLowerCase().includes(term)) ||
      (emp.department && emp.department.toLowerCase().includes(term));

    if (!matchesSearch) return false;
    if (filterStatus === 'active') return emp.status === 'active';
    if (filterStatus === 'inactive') return emp.status === 'inactive';
    return true;
  });

  const activeCount = employees.filter(e => e.status === 'active').length;

  return (
    <div className="space-y-8" dir="rtl">
      
      {/* Header Banner */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl border border-[#122E1F]/10 shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-sans font-black tracking-tight text-[#0F2218] uppercase flex items-center gap-3">
            <ShieldCheck className="text-[#D4AF37]" size={32} />
            <span>پشتڕاستکردنەوەی فەرمی کارمەندان (Employee Verification)</span>
          </h1>
          <p className="text-xs md:text-sm text-emerald-900/70 font-bold mt-1">
            ناوی کارمەندەکە بنووسە بۆ دەرهێنانی بەستەرێکی تایبەت کە ڕاستەوخۆ دەیسەلمێنێت لە کۆچ تراڤڵ کاردەکات
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#122E1F] text-[#F5DF97] px-4 py-2 rounded-2xl border border-[#D4AF37]/30 text-xs font-black flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] animate-pulse" />
            <span>{activeCount} کارمەندی چالاک</span>
          </div>
        </div>
      </header>

      {/* Main Generator Form Card */}
      <div className="bg-gradient-to-br from-[#122E1F] to-[#1A3E2B] text-white p-6 md:p-8 rounded-3xl border-2 border-[#D4AF37]/60 shadow-xl relative overflow-hidden">
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-black uppercase tracking-wider mb-2">
            <Sparkles size={16} />
            <span>دەرهێنانی بەستەری نوێ بۆ کارمەند</span>
          </div>
          
          <h2 className="text-xl md:text-2xl font-black text-white mb-2">
            ناوی کارمەند بنووسە بۆ بەدەستهێنانی بەستەری فەرمی
          </h2>
          <p className="text-xs text-emerald-100/70 font-bold mb-6 max-w-2xl">
            کاتێک کڕیار یان لایەنێک دەیەوێت دڵنیابێتەوە کە ئەو کەسە نوێنەر یان کارمەندی فەرمی کۆچ تراڤڵە، ئەم بەستەرەی بۆ دەنێریت و بڕوانامەی فەرمی کۆمپانیاکەی بۆ دەکرێتەوە.
          </p>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* Field 1: Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#F5DF97] flex items-center gap-1">
                  <span>ناوی تەواوی کارمەند</span>
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="بۆ نموونە: کاروان علی عومەر"
                  className="w-full bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Field 2: Job Role */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-emerald-100">پۆست / ناونیشانی کار (Job Title)</label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="بۆ نموونە: کارمەندی تکت و فڕۆکەوانی"
                  className="w-full bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Field 3: Department */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-emerald-100">بەش (Department)</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="بەشی گەشتوگوزار و فڕۆکەوانی"
                  className="w-full bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Field 4: Optional Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-emerald-100">ژمارەی مۆبایل (ئارەزوومەندانە)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0770XXXXXXX"
                  className="w-full bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-sm font-mono font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {/* Field 5: Optional Notes */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-extrabold text-emerald-100">تێبینی یان وەسف (ئارەزوومەندانە)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="بۆ نموونە: لق یان نووسینگەی فەرمی سلێمانی"
                  className="w-full bg-[#0d2217]/90 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

            </div>

            {/* Submit Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isGenerating}
                className="px-8 py-3.5 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] rounded-xl font-black text-sm uppercase tracking-wide shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>خەریکی دروستکردنی بەستەرە...</span>
                  </>
                ) : (
                  <>
                    <LinkIcon size={18} />
                    <span>دروستکردنی بەستەری پشتڕاستکردنەوە (Generate Link)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Instant Result Box / Modal when generated */}
      <AnimatePresence>
        {generatedResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-6 shadow-xl relative"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                  <CheckCircle2 size={28} />
                </div>
                <div>
                  <h3 className="text-base font-black text-emerald-950">
                    بەستەری پشتڕاستکردنەوە بۆ ({generatedResult.employee.fullName}) بە سەرکەوتوویی دروستکرا!
                  </h3>
                  <p className="text-xs text-emerald-800 font-bold mt-0.5">
                    کۆدی فەرمی: <strong className="font-mono text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">{generatedResult.employee.code}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGeneratedResult(null)}
                className="text-gray-400 hover:text-black p-1 text-xs font-bold"
              >
                داخستن
              </button>
            </div>

            {/* Link Box */}
            <div className="mt-4 p-3 bg-white rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="font-mono text-xs text-emerald-900 truncate px-2" dir="ltr">
                {generatedResult.link}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyLink(generatedResult.employee.code, 'newly_generated')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow cursor-pointer transition-all active:scale-95"
                >
                  {copiedId === 'newly_generated' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === 'newly_generated' ? 'کۆپیکرا!' : 'کۆپیکردنی بەستەر'}</span>
                </button>

                <a
                  href={generatedResult.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-xl text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer transition-all"
                >
                  <ExternalLink size={14} />
                  <span>تێستکردنی بەستەرەکە</span>
                </a>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`سڵاو، ئەمەش بەستەری فەرمی سەلماندنی ناسنامەی کارمەند (${generatedResult.employee.fullName}) لە کۆمپانیای کۆچ تراڤڵ بۆ گەشتوگوزار و فڕۆکەوانی:\n${generatedResult.link}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow cursor-pointer transition-all"
                  title="ناردن لە واتسئەپ"
                >
                  <MessageSquare size={14} />
                  <span>واتسئەپ</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List of Existing Verified Employees */}
      <div className="bg-white rounded-3xl p-6 border border-[#122E1F]/10 shadow-sm space-y-6">
        
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="گەڕان بەپێی ناو، کۆد، پۆست..."
              className="w-full bg-[#F4F7F5] border border-gray-200 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-bold text-gray-800 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filterStatus === 'all' ? 'bg-[#122E1F] text-[#F5DF97]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              هەموو ({employees.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('active')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filterStatus === 'active' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              چالاک ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('inactive')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filterStatus === 'inactive' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              ناچالاک ({employees.length - activeCount})
            </button>
          </div>
        </div>

        {/* Employees Cards / Grid */}
        {filteredEmployees.length === 0 ? (
          <div className="py-16 text-center text-gray-400 space-y-2 border-2 border-dashed border-gray-200 rounded-2xl">
            <ShieldCheck size={40} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold">هیچ کارمەندێک بەم مەرجانە نەدۆزرایەوە</p>
            <p className="text-[11px] text-gray-400">دەتوانیت لە فۆڕمەکەی سەرەوە کارمەندی نوێ زیاد بکەیت</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEmployees.map((emp) => {
              const directLink = buildVerificationUrl(emp.code);
              return (
                <div 
                  key={emp.id}
                  className="bg-[#F4F7F5] border border-gray-200 hover:border-[#D4AF37]/60 rounded-2xl p-5 shadow-xs transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#122E1F] text-[#D4AF37] flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                        {emp.fullName.slice(0, 1)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-extrabold text-sm text-[#0F2218]">{emp.fullName}</h4>
                          
                          {emp.status === 'active' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              <span>چالاک</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black inline-flex items-center gap-1">
                              <span>ناچالاککراو</span>
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-emerald-900 font-bold mt-0.5">
                          {emp.roleTitle || 'کارمەند'} • {emp.department || 'گەشتوگوزار'}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-black bg-white border border-gray-200 text-[#122E1F] px-2.5 py-1 rounded-lg">
                      {emp.code}
                    </span>
                  </div>

                  {emp.notes && (
                    <div className="text-[11px] text-gray-500 bg-white p-2 rounded-xl border border-gray-100">
                      <strong>تێبینی:</strong> {emp.notes}
                    </div>
                  )}

                  {/* Date & Phone */}
                  <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-200">
                    <span className="font-mono">
                      ڕێکەوت: {new Date(emp.issuedDate).toLocaleDateString('ku-IQ')}
                    </span>
                    {emp.phone && (
                      <span className="font-mono text-gray-700" dir="ltr">{emp.phone}</span>
                    )}
                  </div>

                  {/* Actions Toolbar */}
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-1.5">
                      
                      {/* Copy Link */}
                      <button
                        type="button"
                        onClick={() => handleCopyLink(emp.code, emp.id)}
                        className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        title="کۆپیکردنی بەستەری پشتڕاستکردنەوە"
                      >
                        {copiedId === emp.id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                        <span>{copiedId === emp.id ? 'کۆپیکرا!' : 'کۆپیکردنی بەستەر'}</span>
                      </button>

                      {/* Open Page */}
                      <a
                        href={directLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="کردنەوەی بڕوانامەی سەلماندن لە پەنجەرەی نوێ"
                      >
                        <ExternalLink size={13} />
                        <span className="hidden sm:inline">بینین</span>
                      </a>

                      {/* Share to WhatsApp */}
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`سڵاو، بەستەری فەرمی پشتڕاستکردنەوەی کارمەند (${emp.fullName}) لە کۆچ تراڤڵ:\n${directLink}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 bg-emerald-100 hover:bg-[#25D366] hover:text-white text-emerald-800 rounded-xl transition-colors cursor-pointer"
                        title="ناردن بە واتسئەپ"
                      >
                        <MessageSquare size={14} />
                      </a>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Toggle Active */}
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(emp)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                          emp.status === 'active' 
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                        title={emp.status === 'active' ? 'ناچالاککردنی کارمەند' : 'چالاککردنەوەی کارمەند'}
                      >
                        {emp.status === 'active' ? 'ناچالاککردن' : 'چالاککردن'}
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => setEmployeeToDelete(emp)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="سڕینەوەی ئەم کارمەندە"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {employeeToDelete && (
          <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir="rtl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl border border-rose-200 text-right"
            >
              <div className="flex items-center gap-3 text-rose-600 mb-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600">
                  <Trash2 size={20} />
                </div>
                <h3 className="text-lg font-black text-gray-900">سڕینەوەی کارمەند</h3>
              </div>

              <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                ئایا دڵنیایت لە سڕینەوەی بڕوانامەی سەلماندنی کارمەند <strong>{employeeToDelete.fullName}</strong> بە کۆدی ({employeeToDelete.code})؟
                پاش سڕینەوە، ئەو بەستەرە کار ناکات.
              </p>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setEmployeeToDelete(null)}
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

    </div>
  );
}
