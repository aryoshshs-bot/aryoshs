import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  KeyRound,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
  Power,
  X,
  Loader2,
  AlertCircle,
  Users,
  FileSpreadsheet,
} from 'lucide-react';
import { QistStaffAccount } from '../types';
import {
  buildQistStaffPortalUrl,
  generateRandomPassword,
  normalizeUsername,
  qistService,
} from '../lib/qistService';
import QistContractsManager from './QistContractsManager';

interface CreatedCredentialsBanner {
  fullName: string;
  username: string;
  password: string;
}

export default function AdminQistTab() {
  const [subTab, setSubTab] = useState<'staff' | 'contracts'>('staff');
  const [staffList, setStaffList] = useState<QistStaffAccount[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);

  // Create staff form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState(() => generateRandomPassword(8));
  const [showPassword, setShowPassword] = useState(true);
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdBanner, setCreatedBanner] = useState<CreatedCredentialsBanner | null>(null);

  // Actions state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyStaffId, setBusyStaffId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<QistStaffAccount | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessBanner, setResetSuccessBanner] = useState<CreatedCredentialsBanner | null>(null);

  // Delete staff modal
  const [deleteTarget, setDeleteTarget] = useState<QistStaffAccount | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const unsub = qistService.subscribeToStaff((list) => {
      setStaffList(list);
      setIsLoadingStaff(false);
    });
    return () => unsub();
  }, []);

  const staffPortalUrl = buildQistStaffPortalUrl();

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setActionError('نەتوانرا کۆپی بکرێت.');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionError(null);

    const normalizedUser = normalizeUsername(username);
    if (!fullName.trim()) {
      setFormError('تکایە ناوی تەواوی کارمەند بنووسە.');
      return;
    }
    if (normalizedUser.length < 3) {
      setFormError('ناوی بەکارهێنەر (Username) دەبێت لانیکەم ٣ پیتی ئینگلیزی یان ژمارە بێت.');
      return;
    }
    if (password.length < 4) {
      setFormError('وشەی نهێنی دەبێت لانیکەم ٤ پیت یان ژمارە بێت.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await qistService.createStaffAccount({
        fullName,
        username: normalizedUser,
        password,
        phone,
        branch,
      });
      setCreatedBanner({
        fullName: created.fullName,
        username: created.username,
        password,
      });
      setFullName('');
      setUsername('');
      setPassword(generateRandomPassword(8));
      setPhone('');
      setBranch('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'دروستکردنی هەژمار سەرکەوتوو نەبوو.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleActive = async (staff: QistStaffAccount) => {
    setBusyStaffId(staff.id);
    setActionError(null);
    try {
      await qistService.toggleStaffStatus(staff);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'گۆڕینی دۆخی کارمەند سەرکەوتوو نەبوو.');
    } finally {
      setBusyStaffId(null);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPasswordVal.length < 4) {
      setActionError('وشەی نهێنی نوێ دەبێت لانیکەم ٤ پیت بێت.');
      return;
    }
    setIsResetting(true);
    setActionError(null);
    try {
      await qistService.resetStaffPassword(resetTarget, resetPasswordVal);
      setResetSuccessBanner({
        fullName: resetTarget.fullName,
        username: resetTarget.username,
        password: resetPasswordVal,
      });
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'گۆڕینی وشەی نهێنی سەرکەوتوو نەبوو.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await qistService.deleteStaffAccount(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'سڕینەوەی کارمەند سەرکەوتوو نەبوو.');
    } finally {
      setIsDeleting(false);
    }
  };

  const buildCredentialsShareText = (info: CreatedCredentialsBanner) =>
    [
      `زانیاری چوونەژوورەوەی پۆرتاڵی قیستی کۆچ تراڤڵ`,
      `کارمەند: ${info.fullName}`,
      `لینکی پۆرتاڵ: ${staffPortalUrl}`,
      `ناوی بەکارهێنەر: ${info.username}`,
      `وشەی نهێنی: ${info.password}`,
    ].join('\n');

  const activeBanner = createdBanner || resetSuccessBanner;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Section Header + Sub-tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#122E1F]">
            سیستەمی قیستی موچەخۆران
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            دروستکردنی هەژماری چوونەژوورەوە بۆ کارمەندانی قیست و بەڕێوەبردنی تەواوی تۆمارەکانی قیست.
          </p>
        </div>

        <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setSubTab('staff')}
            className={`inline-flex items-center gap-2 px-4 min-h-[40px] rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
              subTab === 'staff'
                ? 'bg-[#122E1F] text-[#F5DF97]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users size={15} />
            <span>کارمەندانی قیست ({staffList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('contracts')}
            className={`inline-flex items-center gap-2 px-4 min-h-[40px] rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
              subTab === 'contracts'
                ? 'bg-[#122E1F] text-[#F5DF97]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet size={15} />
            <span>تۆمارەکانی قیست</span>
          </button>
        </div>
      </div>

      {subTab === 'contracts' ? (
        <QistContractsManager
          actorId="admin"
          actorName="بەڕێوەبەر (Admin)"
          canDelete={true}
        />
      ) : (
        <div className="space-y-6">
          {/* Staff Portal Link Banner */}
          <div className="bg-[#122E1F] rounded-2xl p-4 sm:p-5 text-white border border-[#D4AF37]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#F5DF97] font-extrabold text-sm">
                <ShieldCheck size={17} />
                <span>لینکی پۆرتاڵی کارمەندانی قیست</span>
              </div>
              <p className="text-xs text-emerald-100/75">
                کارمەندانی قیست لە ڕێگەی ئەم لینکەوە بە ناوی بەکارهێنەر و وشەی نهێنی خۆیان دەچنە ژوورەوە:
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-[#0d2217] border border-[#D4AF37]/25 rounded-xl p-2">
              <code dir="ltr" className="text-xs font-mono text-[#F5DF97] px-2.5 py-1.5 text-left">
                {staffPortalUrl}
              </code>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(staffPortalUrl, 'portal_url')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-lg bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] font-extrabold text-xs whitespace-nowrap cursor-pointer transition-colors"
                >
                  {copiedKey === 'portal_url' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedKey === 'portal_url' ? 'کۆپیکرا' : 'کۆپیکردن'}</span>
                </button>
                <a
                  href={staffPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs whitespace-nowrap transition-colors"
                >
                  <ExternalLink size={14} />
                  <span>کردنەوە</span>
                </a>
              </div>
            </div>
          </div>

          {actionError && (
            <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="p-1 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* One-Time Credentials Confirmation Card */}
          {activeBanner && (
            <div className="bg-emerald-50 border-2 border-emerald-500/40 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-sm text-[#122E1F]">
                    {createdBanner
                      ? `هەژماری کارمەند «${activeBanner.fullName}» دروستکرا`
                      : `وشەی نهێنی کارمەند «${activeBanner.fullName}» نوێکرایەوە`}
                  </h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    وشەی نهێنی بە شێوەی پارێزراو هەڵدەگیرێت و تەنها ئێستا پیشان دەدرێت. تکایە کۆپی بکە و بینێرە بۆ کارمەندەکە:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedBanner(null);
                    setResetSuccessBanner(null);
                  }}
                  className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white rounded-xl p-3.5 border border-emerald-200">
                <div>
                  <div className="text-[11px] font-bold text-slate-400">ناوی بەکارهێنەر (Username)</div>
                  <div dir="ltr" className="text-sm font-mono font-extrabold text-slate-900 text-left mt-0.5">
                    {activeBanner.username}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-400">وشەی نهێنی (Password)</div>
                  <div dir="ltr" className="text-sm font-mono font-extrabold text-[#122E1F] text-left mt-0.5">
                    {activeBanner.password}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(buildCredentialsShareText(activeBanner), 'creds_copy')}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-bold text-xs cursor-pointer transition-colors"
              >
                {copiedKey === 'creds_copy' ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copiedKey === 'creds_copy'
                    ? 'هەموو زانیارییەکان کۆپیکران'
                    : 'کۆپیکردنی لینک و زانیاری چوونەژوورەوە'}
                </span>
              </button>
            </div>
          )}

          {/* Create Qist Staff Form */}
          <form
            onSubmit={handleCreateStaff}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <UserPlus size={18} className="text-[#122E1F]" />
              <h3 className="font-extrabold text-base text-[#122E1F]">
                دروستکردنی هەژماری نوێ بۆ کارمەندی قیست
              </h3>
            </div>

            {formError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-bold">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ناوی تەواوی کارمەند <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="بۆ نموونە: سۆران کەریم"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ناوی بەکارهێنەر (Username) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="soran.qist"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-semibold text-slate-900 text-left"
                />
                {username && (
                  <p className="text-[11px] text-slate-400">
                    ناوی تۆمارکراو: <span dir="ltr" className="font-mono text-slate-600">{normalizeUsername(username)}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  وشەی نهێنی (Password) <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-slate-900 text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      aria-label="پیشاندان یان شاردنەوە"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generateRandomPassword(8));
                      setShowPassword(true);
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer shrink-0"
                    title="دروستکردنی وشەی نهێنی هەڕەمەکی"
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ژمارە مۆبایل (ئارەزوومەندانە)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0770 000 0000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono text-slate-900 text-left"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  لق یان بەش (ئارەزوومەندانە)
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="بۆ نموونە: لقی سلێمانی"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm text-slate-900"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-extrabold text-sm transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {isCreating ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                  <span>دروستکردنی هەژمار</span>
                </button>
              </div>
            </div>
          </form>

          {/* Staff Accounts Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#122E1F]">
                لیستی کارمەندانی قیست ({staffList.length})
              </h3>
            </div>

            {isLoadingStaff ? (
              <div className="py-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 size={18} className="animate-spin text-[#122E1F]" />
                <span>بارکردنی کارمەندان...</span>
              </div>
            ) : staffList.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <Users size={32} className="mx-auto text-slate-300 mb-2.5" />
                <div className="text-sm font-bold text-slate-700">
                  هێشتا هیچ کارمەندێکی قیست دروست نەکراوە
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  لە فۆرمی سەرەوە ناوی بەکارهێنەر و وشەی نهێنی بۆ کارمەندەکانت دروست بکە.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {staffList.map((staff) => {
                  const isBusy = busyStaffId === staff.id;
                  return (
                    <div
                      key={staff.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {staff.fullName}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              staff.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {staff.isActive ? 'چالاک' : 'ڕاگیراوە'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span dir="ltr" className="font-mono font-bold text-[#122E1F]">
                            @{staff.username}
                          </span>
                          {staff.branch && (
                            <>
                              <span>·</span>
                              <span>{staff.branch}</span>
                            </>
                          )}
                          {staff.phone && (
                            <>
                              <span>·</span>
                              <span dir="ltr" className="font-mono">
                                {staff.phone}
                              </span>
                            </>
                          )}
                          {staff.lastLoginAt && (
                            <>
                              <span>·</span>
                              <span>
                                دوایین چوونەژوورەوە:{' '}
                                <span dir="ltr" className="font-mono">
                                  {new Date(staff.lastLoginAt).toLocaleDateString('en-CA')}
                                </span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(staff)}
                          className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                            staff.isActive
                              ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                              : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Power size={13} />}
                          <span>{staff.isActive ? 'ڕاگرتن' : 'چالاککردن'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(staff);
                            setResetPasswordVal(generateRandomPassword(8));
                          }}
                          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border border-slate-200 hover:border-[#122E1F] text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <KeyRound size={13} />
                          <span>گۆڕینی وشەی نهێنی</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(staff)}
                          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <Trash2 size={13} />
                          <span>سڕینەوە</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmResetPassword}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900">
                گۆڕینی وشەی نهێنی — {resetTarget.fullName}
              </h4>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">وشەی نهێنی نوێ</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  minLength={4}
                  dir="ltr"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#122E1F] focus:outline-none text-sm font-mono font-bold text-slate-900 text-left"
                />
                <button
                  type="button"
                  onClick={() => setResetPasswordVal(generateRandomPassword(8))}
                  className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                  title="دروستکردنی وشەی نهێنی نوێ"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="submit"
                disabled={isResetting}
                className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-xl bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                {isResetting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>پاشەکەوتکردن</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Staff Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-base text-slate-900">سڕینەوەی هەژماری کارمەند</h4>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              دڵنیایت لە سڕینەوەی هەژماری کارمەند{' '}
              <strong className="text-slate-900">{deleteTarget.fullName}</strong> (
              <span dir="ltr" className="font-mono">@{deleteTarget.username}</span>)؟ تۆمارە قیستەکانی
              پێشتر ناسڕێنەوە، تەنها ناتوانێت بچێتە ژوورەوە.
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
