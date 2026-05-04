/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Eye, 
  Plus, 
  LogOut, 
  Lock, 
  User as UserIcon,
  Search,
  Calendar,
  Database,
  Plane
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, User } from '../types';
import { packageService } from '../lib/packageService';

interface AdminPortalProps {
  onLogout: () => void;
  pdfList: PDFMetadata[];
  onUpload: (pdf: PDFMetadata) => void;
  onDelete: (id: string) => void;
  onView: (pdf: PDFMetadata) => void;
}

export default function AdminPortal({ onLogout, pdfList, onUpload, onDelete, onView }: AdminPortalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const filteredPdfs = pdfList.filter(pdf => 
    pdf.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('تکایە تەنها فایلی PDF باربکە.');
      return;
    }

    setIsUploading(true);
    try {
      const packageId = Math.random().toString(36).substring(7);
      const title = file.name.replace(/\.pdf$/, '');
      
      // 1. Upload PDF to Storage
      const pdfUrl = await packageService.uploadFile(file, `pdfs/${packageId}.pdf`);
      
      const newPdf: PDFMetadata = {
        id: packageId,
        title: title,
        url: pdfUrl,
        uploadDate: Date.now(),
        size: file.size,
        authorId: 'admin'
      };

      // 2. Save Metadata to Firestore
      await packageService.addPackage(newPdf);

      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error('Upload error:', err);
      alert('بارکردن سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.');
      setIsUploading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }

    setThumbnailFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setThumbnailPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const confirmUpload = async () => {
    if (!pendingFile || !uploadTitle.trim()) return;

    setIsUploading(true);
    setShowUploadModal(false);

    try {
      const packageId = Math.random().toString(36).substring(7);
      
      // 1. Upload PDF to Storage
      const pdfUrl = await packageService.uploadFile(pendingFile, `pdfs/${packageId}.pdf`);
      
      // 2. Upload Thumbnail if exists
      let thumbUrl = undefined;
      if (thumbnailFile) {
        thumbUrl = await packageService.uploadFile(thumbnailFile, `thumbnails/${packageId}`);
      }

      const newPdf: PDFMetadata = {
        id: packageId,
        title: uploadTitle.trim(),
        url: pdfUrl,
        thumbnail: thumbUrl,
        uploadDate: Date.now(),
        size: pendingFile.size,
        authorId: 'admin'
      };

      // 3. Save Metadata to Firestore
      await packageService.addPackage(newPdf);

      setIsUploading(false);
      setPendingFile(null);
      setThumbnailFile(null);
      setThumbnailPreview(null);
      setUploadTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error('Upload error:', err);
      alert('Failed to upload package. Please try again.');
      setIsUploading(false);
    }
  };

  const confirmDelete = () => {
    if (showDeleteModal) {
      onDelete(showDeleteModal);
      setShowDeleteModal(null);
    }
  };

  // Calculate Real Storage
  const totalSizeBytes = pdfList.reduce((acc, pdf) => acc + (pdf.size || 0), 0);
  const totalSizeMB = totalSizeBytes / (1024 * 1024);
  const STORAGE_LIMIT_MB = 1000; // 1GB limit for display
  const storagePercentage = Math.min((totalSizeMB / STORAGE_LIMIT_MB) * 100, 100);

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
              <li className="px-3 py-3 md:px-5 md:py-3 opacity-40 hover:opacity-80 cursor-not-allowed flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-widest">
                <Lock size={20} className="md:w-5 md:h-5" />
                <span className="hidden md:block">ئاسایش</span>
              </li>
            </ul>
          </div>
          
          <div className="hidden md:block">
            <p className="text-xs uppercase tracking-[0.2em] text-brand-muted mb-6 font-sans font-bold">کۆگای زانیاری</p>
            <div className="px-5">
              <div className="h-2.5 w-full bg-brand-border rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand-accent transition-all duration-1000 ease-out"
                  style={{ width: `${storagePercentage}%` }}
                ></div>
              </div>
              <p className="text-xs mt-3 opacity-60 font-bold">
                {totalSizeMB.toFixed(2)} مێگابایت لە {STORAGE_LIMIT_MB} مێگابایت بەکارهاتووە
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
        <main className="flex-1 p-6 md:p-10 bg-white overflow-auto relative">
          <div className="max-w-6xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 md:gap-8 mb-10 md:mb-12">
              <div className="text-right">
                <h1 className="text-3xl md:text-5xl font-sans font-bold tracking-tighter mb-2 md:mb-3 text-brand-text uppercase">کەتەلۆگی خشتەی گەشتەکان</h1>
                <p className="text-sm md:text-base text-brand-muted font-bold opacity-50">بەڕێوەبردن و بڵاوکردنەوەی پاکێجەکانی گەشت بۆ کڕیاران</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 md:gap-5 w-full md:w-auto">
                 <div className="flex items-center gap-3 md:gap-4 bg-brand-bg px-4 py-2.5 md:px-5 md:py-3 rounded-xl border border-brand-border focus-within:border-brand-accent/50 transition-all font-bold">
                  <Search size={16} className="md:w-[18px] md:h-[18px] opacity-30" />
                  <input 
                    type="text" 
                    placeholder="گەڕان..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs md:text-sm font-bold w-full sm:w-48 md:w-60 placeholder:text-white/20"
                  />
                </div>

                <button 
                  onClick={handleFileClick}
                  disabled={isUploading}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-3 md:px-8 md:py-3.5 rounded-lg font-bold text-xs md:text-sm uppercase tracking-widest flex items-center justify-center gap-2 md:gap-3 shadow-lg shadow-amber-900/40 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isUploading ? <Upload size={16} className="animate-bounce md:w-[18px] md:h-[18px]" /> : <Plus size={16} className="md:w-[18px] md:h-[18px]" />}
                  <span className="whitespace-nowrap">{isUploading ? 'خەریکی بارکردنە...' : 'زیادکردنی پاکێج'}</span>
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="application/pdf" className="hidden" />
              </div>
            </header>

            {/* Document Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
              <AnimatePresence mode="popLayout">
                {filteredPdfs.map((pdf) => (
                  <motion.div 
                    key={pdf.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white border border-brand-border rounded-2xl p-6 hover:border-brand-accent/30 hover:shadow-2xl hover:shadow-amber-900/5 transition-all cursor-default"
                  >
                    <div className="aspect-[4/5] bg-brand-surface rounded-xl mb-6 flex flex-col items-center justify-center border border-brand-border relative overflow-hidden group-hover:scale-[1.02] transition-transform">
                       {pdf.thumbnail ? (
                         <img 
                           src={pdf.thumbnail} 
                           alt={pdf.title}
                           className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-110"
                           referrerPolicy="no-referrer"
                         />
                       ) : (
                         <>
                           <FileText size={72} className="text-brand-muted opacity-20 group-hover:text-brand-accent/40 group-hover:opacity-100 transition-all mb-6" />
                           <div className="w-full h-2 bg-brand-border rounded-full mb-3 mx-10"></div>
                           <div className="w-2/3 h-2 bg-brand-border rounded-full mx-10"></div>
                         </>
                       )}
                       
                       {/* Overlay Actions */}
                       <div className="absolute inset-0 bg-brand-accent/5 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-5 backdrop-blur-[2px]">
                          <button 
                            onClick={() => onView(pdf)}
                            className="w-14 h-14 bg-white text-brand-accent rounded-full flex items-center justify-center shadow-xl hover:bg-brand-accent hover:text-white hover:scale-110 transition-all"
                            title="Preview"
                          >
                            <Eye size={24} />
                          </button>
                          <button 
                            onClick={() => setShowDeleteModal(pdf.id)}
                            className="w-14 h-14 bg-white text-red-500 rounded-full flex items-center justify-center shadow-xl hover:bg-red-500 hover:text-white hover:scale-110 transition-all"
                            title="Delete"
                          >
                            <Trash2 size={24} />
                          </button>
                       </div>
                    </div>
                    
                    <h3 className="font-bold truncate text-base text-brand-text mb-3 tracking-tight" title={pdf.title}>{pdf.title}</h3>
                    <div className="flex justify-between items-center bg-brand-surface rounded-lg px-4 py-3 border border-brand-border">
                      <span className="text-xs text-brand-muted font-bold font-mono uppercase tracking-widest">
                        {new Date(pdf.uploadDate).toLocaleDateString()}
                      </span>
                      <span className="text-[10px] bg-white text-brand-accent px-3 py-1.5 rounded-md border border-brand-border font-black uppercase tracking-tighter shadow-sm">
                        Live
                      </span>
                    </div>
                  </motion.div>
                ))}

                {filteredPdfs.length === 0 && !isUploading && (
                  <div className="col-span-full py-32 border-2 border-dashed border-brand-border rounded-3xl flex flex-col items-center justify-center bg-brand-surface/50">
                    <Database size={64} className="mb-6 text-brand-muted opacity-10" />
                    <p className="text-xs uppercase tracking-[0.3em] font-sans text-brand-muted/40 font-bold">پێڕستی پاکێجەکان بەتاڵە</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

      {/* Recent Activity Footer Log */}
      <div className="mt-16 border-t border-brand-border pt-10">
        <h4 className="text-[10px] uppercase tracking-widest text-brand-muted opacity-30 mb-6 font-sans font-bold text-right">تۆماری چالاکییەکان</h4>
        <div className="space-y-4">
          <div className="flex justify-between text-[11px] font-bold items-center">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-accent transition-all duration-500" />
              <span className="text-brand-muted opacity-70">
                {filteredPdfs.length > 0 ? `نوێترین پاکێج: ${filteredPdfs[0].title}` : 'سیستەمی کەتەلۆگ چالاکە'}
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
    </div>
  );
}
