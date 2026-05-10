/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Eye, 
  Plus, 
  LogOut, 
  Lock, 
  User as UserIcon,
  Calendar,
  Database,
  Plane,
  Link as LinkIcon,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, AppSettings } from '../types';
import { packageService } from '../lib/packageService';

interface AdminPortalProps {
  onLogout: () => void;
  pdfList: PDFMetadata[];
  onUpload: () => void;
  onDelete: (id: string) => void;
  onView: (pdf: PDFMetadata) => void;
  settings: AppSettings | null;
  onUpdateSettings: (settings: AppSettings) => void;
}

export default function AdminPortal({ onLogout, pdfList, onUpload, onDelete, onView, settings, onUpdateSettings }: AdminPortalProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [pdfExternalUrl, setPdfExternalUrl] = useState('');
  const [isEidPackage, setIsEidPackage] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [copyingId, setCopyingId] = useState<string | null>(null);

  // Announcement local state for the modal
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings || {
    showAnnouncement: false,
    announcementText: 'پاکێجی تایبەتی جەژن ئێستا بەردەستە!',
    announcementTitle: 'ئۆفەری تایبەتی جەژن'
  });

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings);
    }
  }, [settings]);

  const handleAddPackageClick = () => {
    setUploadTitle('');
    setPdfExternalUrl('');
    setIsEidPackage(false);
    setShowUploadModal(true);
  };

  const handleOpenSettings = () => {
    if (settings) {
      setLocalSettings(settings);
    }
    setShowSettingsModal(true);
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      await packageService.updateSettings(localSettings);
      onUpdateSettings(localSettings);
      setShowSettingsModal(false);
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('هەڵەیەک ڕوویدا لە کاتی پاشەکەوتکردنی ڕێکخستنەکان.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleCopyLink = (id: string) => {
    const link = `${window.location.origin}/package/${id}`;
    navigator.clipboard.writeText(link);
    setCopyingId(id);
    setTimeout(() => setCopyingId(null), 2000);
  };

  const confirmUpload = async () => {
    if (!uploadTitle.trim()) {
      alert('تکایە ناونیشانی پاکێجەکە بنووسە.');
      return;
    }
    
    if (!pdfExternalUrl.trim()) {
      alert('تکایە لینکی پاکێجەکە بنووسە.');
      return;
    }

    setIsUploading(true);

    try {
      const packageId = Math.random().toString(36).substring(7);
      
      const newPdf: PDFMetadata = {
        id: packageId,
        title: uploadTitle.trim(),
        url: pdfExternalUrl.trim(),
        uploadDate: Date.now(),
        size: 0,
        authorId: 'admin',
        isEidPackage: isEidPackage
      };

      await packageService.addPackage(newPdf);

      setIsUploading(false);
      setShowUploadModal(false);
      setPdfExternalUrl('');
      setUploadTitle('');
      onUpload();
    } catch (err: any) {
      console.error('Upload process error:', err);
      alert(err.message || 'پاشەکەوتکردن سەرکەوتوو نەبوو.');
      setIsUploading(false);
    }
  };

  const confirmDelete = () => {
    if (showDeleteModal) {
      onDelete(showDeleteModal);
      setShowDeleteModal(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text font-sans flex flex-col overflow-hidden h-screen focus-within:selection:bg-brand-accent">
      {/* Top Navigation Bar */}
      <nav className="h-16 md:h-20 border-b border-brand-border flex items-center justify-between px-6 md:px-10 bg-white shrink-0 z-20">
        <div className="flex items-center gap-4 md:gap-6">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="لوگۆی کۆچ تراڤڵ" 
            className="h-8 md:h-12 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span className="font-sans text-lg md:text-2xl tracking-tight font-bold text-brand-text uppercase border-r border-brand-border pr-4 md:pr-6">پۆرتاڵی ئەدمین</span>
        </div>
        <div className="flex items-center gap-4 md:gap-8 text-xs md:text-base font-bold">
          <span className="hidden sm:flex opacity-60 items-center gap-3">
            دۆخی سیستەم: <span className="text-emerald-600 font-bold">چالاکە</span>
          </span>
          <div className="h-5 md:h-6 w-[1px] bg-brand-border hidden sm:block"></div>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-brand-surface flex items-center justify-center border border-brand-border">
               <UserIcon size={14} className="text-brand-accent sm:w-4 sm:h-4 md:w-4 md:h-4" />
            </div>
            <span className="font-bold text-xs md:text-sm opacity-80 uppercase tracking-widest font-sans truncate max-w-[80px] sm:max-w-none">بەڕێوەبەر</span>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden text-right" dir="rtl">
        {/* Sidebar Navigation */}
        <aside className="w-20 md:w-72 border-l border-brand-border bg-brand-surface p-4 md:p-8 flex flex-col gap-6 md:gap-10 shrink-0">
          <div>
            <p className="hidden md:block text-xs uppercase tracking-[0.2em] text-brand-muted mb-6 font-sans font-bold">بەڕێوەبردن</p>
            <ul className="space-y-3">
              <li className="bg-white border border-brand-border px-3 py-3 md:px-5 md:py-3.5 rounded-xl text-brand-accent flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-widest shadow-sm">
                <Database size={20} className="md:w-5 md:h-5" />
                <span className="hidden md:block">بەڵگەنامەکان</span>
              </li>
              <li 
                onClick={handleOpenSettings}
                className="px-3 py-3 md:px-5 md:py-3.5 rounded-xl hover:bg-white/50 cursor-pointer flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-widest transition-all"
              >
                <Plus size={20} className="md:w-5 md:h-5 text-brand-accent" />
                <span className="hidden md:block">ڕێکخستنی جەژن</span>
              </li>
              <li className="px-3 py-3 md:px-5 md:py-3 opacity-40 hover:opacity-80 cursor-not-allowed flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-widest">
                <Lock size={20} className="md:w-5 md:h-5" />
                <span className="hidden md:block">ئاسایش</span>
              </li>
            </ul>
          </div>
          
          <div className="hidden md:block">
            <p className="text-xs uppercase tracking-[0.2em] text-brand-muted mb-6 font-sans font-bold">دۆخی بنکەدراوە</p>
            <div className="px-5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs opacity-60 font-bold uppercase tracking-widest">Cloud Database: Online</span>
              </div>
              <p className="text-[10px] mt-3 opacity-30 font-bold leading-relaxed mr-1">
                پاکێجەکان لەسەر بنکەدراوەی هەوری (Firebase) پاشەکەوت دەکرێن.
              </p>
            </div>
          </div>

          <div className="mt-auto">
            <button 
              onClick={onLogout}
              className="w-full border border-brand-border text-brand-muted bg-white p-3 md:px-5 md:py-4 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-brand-surface transition-all flex items-center justify-center gap-3 shadow-sm"
              title="دەرچوون"
            >
              <LogOut size={20} className="md:w-[18px] md:h-[18px] rotate-180" />
              <span className="hidden md:block">چوونەدەرەوە</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-5 md:p-10 bg-white overflow-auto relative">
          <div className="max-w-6xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 md:gap-8 mb-8 md:mb-12">
              <div className="text-right">
                <h1 className="text-2xl md:text-5xl font-sans font-bold tracking-tighter mb-2 md:mb-3 text-brand-text uppercase">کەتەلۆگی خشتەی گەشتەکان</h1>
                <p className="text-sm md:text-base text-brand-muted font-bold opacity-50">بەڕێوەبردن و بڵاوکردنەوەی پاکێجەکانی گەشت بۆ کڕیاران</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 md:gap-5 w-full md:w-auto">
                <button 
                  onClick={handleAddPackageClick}
                  disabled={isUploading}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-3 md:px-8 md:py-3.5 rounded-lg font-bold text-xs md:text-sm uppercase tracking-widest flex items-center justify-center gap-2 md:gap-3 shadow-lg shadow-amber-900/40 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isUploading ? <Upload size={16} className="animate-bounce md:w-[18px] md:h-[18px]" /> : <Plus size={16} className="md:w-[18px] md:h-[18px]" />}
                  <span className="whitespace-nowrap">{isUploading ? 'خەریکی پاشەکەوتکردنە...' : 'زیادکردنی پاکێج'}</span>
                </button>
              </div>
            </header>

            {/* Document Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
              <AnimatePresence mode="popLayout">
                {pdfList.map((pdf) => (
                  <motion.div 
                    key={pdf.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white border border-brand-border rounded-2xl p-6 hover:border-brand-accent/30 hover:shadow-2xl hover:shadow-amber-900/5 transition-all cursor-default aspect-[4/3] flex flex-col items-center justify-center text-center"
                  >
                    <div className="mb-6 p-5 bg-brand-surface rounded-full group-hover:bg-brand-accent/10 transition-colors">
                      <FileText size={48} className="text-brand-accent opacity-20 group-hover:opacity-60 transition-all" />
                    </div>
                    
                    <h3 className="font-bold truncate text-xl text-brand-text mb-3 tracking-tight w-full" title={pdf.title}>{pdf.title}</h3>
                    
                    {pdf.isEidPackage && (
                      <div className="mb-4 px-3 py-1 bg-rose-100 text-rose-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-200">
                        پاکێجی جەژن
                      </div>
                    )}
                    
                    <div className="flex items-center justify-center gap-3 w-full mt-auto">
                       <button 
                        onClick={() => onView(pdf)}
                        className="p-3 bg-brand-surface hover:bg-brand-accent hover:text-white rounded-xl border border-brand-border transition-all text-brand-accent shadow-sm"
                        title="بینین"
                       >
                        <Eye size={20} />
                       </button>
                       <button 
                        onClick={() => handleCopyLink(pdf.id)}
                        className="p-3 bg-brand-surface hover:bg-brand-accent hover:text-white rounded-xl border border-brand-border transition-all text-brand-accent shadow-sm"
                        title="کۆپی لینکی پاکێج"
                       >
                        {copyingId === pdf.id ? <Check size={20} /> : <LinkIcon size={20} />}
                       </button>
                       <button 
                        onClick={() => setShowDeleteModal(pdf.id)}
                        className="p-3 bg-brand-surface hover:bg-rose-500 hover:text-white rounded-xl border border-brand-border transition-all text-brand-muted hover:border-rose-500 shadow-sm"
                        title="سڕینەوە"
                       >
                        <Trash2 size={20} />
                       </button>
                    </div>
                  </motion.div>
                ))}

                {pdfList.length === 0 && !isUploading && (
                  <div className="col-span-full py-32 border-2 border-dashed border-brand-border rounded-3xl flex flex-col items-center justify-center bg-brand-surface/50">
                    <Database size={64} className="mb-6 text-brand-muted opacity-10" />
                    <p className="text-xs uppercase tracking-[0.3em] font-sans text-brand-muted/40 font-bold">پێڕستی پاکێجەکان بەتاڵە</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

      {/* Recent Activity Footer Log */}
      <div className="mt-12 border-t border-brand-border pt-8 pb-6">
        <h4 className="text-[10px] uppercase tracking-widest text-brand-muted opacity-30 mb-4 font-sans font-bold text-right">تۆماری چالاکییەکان</h4>
        <div className="space-y-4">
          <div className="flex justify-between text-[11px] font-bold items-center">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-accent transition-all duration-500" />
              <span className="text-brand-muted opacity-70">
                {pdfList.length > 0 ? `نوێترین پاکێج: ${pdfList[0].title}` : 'سیستەمی کەتەلۆگ چالاکە'}
              </span>
            </div>
            <span className="text-brand-muted opacity-30 font-sans">هاوکات کرا</span>
          </div>
          <div className="flex justify-between text-[11px] font-bold items-center">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-brand-muted opacity-70">بەستەری بنکەدراوەی ئاژانس چالاکە</span>
            </div>
            <span className="text-brand-muted opacity-30 font-sans font-bold">پەیوەستە</span>
          </div>
        </div>
      </div>
          </div>
        </main>
      </div>

      {/* Upload Title Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUploadModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-brand-bg border border-brand-border rounded-2xl p-6 w-full max-w-lg relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]"
              dir="rtl"
            >
              <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-10">
                <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-accent/20 text-brand-accent rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={24} className="md:w-7 md:h-7" />
                </div>
                <div>
                  <h2 className="text-lg md:text-2xl font-sans text-brand-text font-black uppercase tracking-tight">زانیاریی پاکێج</h2>
                  <p className="text-[9px] md:text-xs uppercase tracking-widest opacity-40 font-sans font-bold">خشتەی میتاداتای دیاری بکە</p>
                </div>
              </div>

                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-widest mr-1 font-bold">ناونیشانی پاکێج (ناوی گەشت)</label>
                    <input 
                      type="text" 
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="بۆ نموونە: گەشتی مالدیڤی ناوازە"
                      autoFocus
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 md:px-6 md:py-5 text-sm md:text-base font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-widest mr-1 font-bold">لینکی PDF (Google Drive یان بەستەری تر)</label>
                    <div className="relative">
                      <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-accent opacity-50" />
                      <input 
                        type="url" 
                        dir="ltr"
                        value={pdfExternalUrl}
                        onChange={(e) => setPdfExternalUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/..."
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 pl-10 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                      />
                    </div>
                    <p className="text-[8px] md:text-[9px] opacity-30 font-bold uppercase leading-relaxed font-sans mr-1">دڵنیابەرەوە لینکەکە بۆ هەموان دەستکراوە بێت (Public).</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-brand-bg rounded-xl border border-brand-border">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-brand-text">پاکێجی تایبەتی جەژن</span>
                      <span className="text-[10px] text-brand-muted uppercase font-bold tracking-widest">پیشاندان لە پانێڵی جەژن</span>
                    </div>
                    <button 
                      onClick={() => setIsEidPackage(!isEidPackage)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${isEidPackage ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isEidPackage ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4 md:pt-6">
                   {isUploading ? (
                     <div className="w-full flex flex-col items-center justify-center py-8 space-y-6">
                       <div className="relative">
                         <motion.div 
                           className="w-16 h-16 border-4 border-brand-accent/20 border-t-brand-accent rounded-full"
                           animate={{ rotate: 360 }}
                           transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                         />
                         <div className="absolute inset-0 flex items-center justify-center">
                           <FileText size={20} className="text-brand-accent" />
                         </div>
                       </div>
                       <div className="text-center space-y-2">
                         <span className="text-sm font-bold uppercase tracking-widest text-brand-accent block animate-pulse">خەریکی بارکردنی فایلەکەین...</span>
                         <p className="text-[10px] opacity-40 font-bold uppercase tracking-tight">تکایە لاپەڕەکە دامەخە تا پڕۆسەکە تەواو دەبێت</p>
                       </div>
                     </div>
                   ) : (
                     <>
                       <button 
                        onClick={() => setShowUploadModal(false)}
                        className="flex-1 px-6 py-4 md:px-8 md:py-5 rounded-xl text-xs font-bold uppercase tracking-widest border border-white/10 hover:bg-white/5 transition-all order-2 sm:order-1"
                      >
                        پاشگەزبوونەوە
                      </button>
                      <button 
                        onClick={confirmUpload}
                        className="flex-2 px-6 py-4 md:px-8 md:py-5 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-widest shadow-xl shadow-amber-900/30 transition-all active:scale-95 order-1 sm:order-2"
                      >
                        تەواوکردنی بارکردن
                      </button>
                    </>
                   )}
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl p-8 w-full max-w-sm relative z-10 shadow-2xl text-center"
              dir="rtl"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 size={28} />
              </div>
              <h2 className="text-xl font-sans font-black text-brand-text uppercase tracking-tight mb-2">سڕینەوەی پاکێج؟</h2>
              <p className="text-sm text-brand-muted font-medium mb-8">
                ئەو کردارە هەمیشەیییە و ناگەڕێتەوە. بەڵگەنامەکە لە ئەرشیف دەسڕێتەوە.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 px-6 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-brand-border text-brand-muted hover:bg-brand-surface transition-all"
                >
                  پاشگەزبوونەوە
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-red-900/20 transition-all active:scale-95"
                >
                  سڕینەوەی پاکێج
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettingsModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-8 w-full max-w-md relative z-10 shadow-2xl"
              dir="rtl"
            >
              <h2 className="text-2xl font-black text-brand-text mb-6">ڕێکخستنی پاکێجی جەژن</h2>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-brand-surface rounded-xl border border-brand-border">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-brand-text">چالاککردنی پانێڵ</span>
                    <span className="text-[10px] text-brand-muted uppercase font-bold tracking-widest">پیشاندانی پانێڵی سووری جەژن</span>
                  </div>
                  <button 
                    onClick={() => setLocalSettings(prev => ({ ...prev, showAnnouncement: !prev.showAnnouncement }))}
                    className={`w-12 h-6 rounded-full transition-colors relative ${localSettings.showAnnouncement ? 'bg-brand-accent' : 'bg-brand-border'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${localSettings.showAnnouncement ? 'left-1' : 'left-7'}`} />
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-brand-muted uppercase tracking-widest mr-1">ناونیشانی پانێڵ</label>
                  <input 
                    type="text"
                    value={localSettings.announcementTitle}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementTitle: e.target.value }))}
                    className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-3 text-sm font-bold focus:border-brand-accent outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-brand-muted uppercase tracking-widest mr-1">دەقی پانێڵ</label>
                  <textarea 
                    value={localSettings.announcementText}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementText: e.target.value }))}
                    className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-3 text-sm font-bold focus:border-brand-accent outline-none h-24 resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => setShowSettingsModal(false)}
                    className="flex-1 px-6 py-4 rounded-xl text-xs font-bold uppercase border border-brand-border hover:bg-brand-surface transition-all"
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button 
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="flex-1 px-6 py-4 bg-brand-accent text-white rounded-xl font-bold text-xs uppercase shadow-lg shadow-amber-900/20 disabled:opacity-50"
                  >
                    {isSavingSettings ? 'خەریکی پاشەکەوتە...' : 'پاشەکەوتکردن'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
