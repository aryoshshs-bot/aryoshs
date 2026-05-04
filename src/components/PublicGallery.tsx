/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  FileText, 
  Eye, 
  Download, 
  ArrowUpRight,
  Filter,
  Grid,
  List as ListIcon,
  ChevronRight,
  Plane
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata } from '../types';

interface PublicGalleryProps {
  pdfList: PDFMetadata[];
  onView: (pdf: PDFMetadata) => void;
  onAdminClick: () => void;
}

export default function PublicGallery({ pdfList, onView, onAdminClick }: PublicGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredPdfs = pdfList.filter(pdf => 
    pdf.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white">
      {/* Navigation Bar */}
      <nav className="fixed top-0 w-full bg-brand-bg/80 backdrop-blur-md p-6 z-30 border-b border-brand-border flex justify-between items-center px-8 md:px-12">
        <div className="flex items-center gap-4">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="لوگۆی کۆچ تراڤڵ" 
            className="h-12 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col border-r border-brand-border pr-4">
            <span className="font-sans text-xl leading-none text-brand-text font-bold tracking-tight uppercase">کۆچ تراڤڵ</span>
            <span className="text-[10px] font-sans uppercase tracking-[0.4em] text-brand-accent font-bold leading-none mt-1">پاکێجەکانی کۆمپانیا</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="hidden md:flex items-center gap-4 text-[10px] font-sans tracking-widest uppercase opacity-40 ml-4 font-bold">
             <span>دۆخ: چالاک</span>
             <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
           </div>
           <button 
            onClick={onAdminClick}
            className="px-6 py-2 border border-brand-accent text-brand-accent text-[10px] font-bold uppercase tracking-widest rounded hover:bg-brand-accent hover:text-white transition-all shadow-lg shadow-amber-900/10 active:scale-95"
          >
            چوونەژوورەوەی ئەدمین
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-48 pb-24 px-8 relative overflow-hidden bg-brand-surface border-b border-brand-border">
        <div className="max-w-5xl mx-auto flex flex-col items-center">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 mb-8"
            >
               <span className="text-[10px] font-sans uppercase tracking-[0.6em] text-brand-accent font-bold">ئەرشیفی گەشتیاریی نایاب</span>
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="font-sans font-bold text-6xl md:text-8xl text-brand-text mb-16 text-center leading-tight"
            >
              پاکێجەکانی کۆچ
            </motion.h1>

            <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.4 }}
               className="w-full max-w-xl flex items-center gap-4 bg-white border border-brand-border p-1.5 rounded-xl shadow-2xl relative z-10"
            >
               <div className="p-3 bg-brand-accent/10 text-brand-accent rounded-lg">
                <Search size={20} />
               </div>
               <input 
                type="text" 
                placeholder="گەڕان بۆ پاکێجەکانی گەشت..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none px-2 text-sm font-bold placeholder:text-brand-muted/40 text-brand-text"
               />
               <button className="hidden sm:flex items-center gap-2 px-5 py-3 bg-brand-surface hover:bg-brand-border rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all border border-brand-border text-brand-text">
                 کەتەلۆگ
               </button>
            </motion.div>
        </div>

        {/* Decorative Grid Accent */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      </section>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-16 border-b border-brand-border pb-10">
           <div>
              <h3 className="text-3xl font-sans font-bold tracking-tighter text-brand-text uppercase">کەتەلۆگی پاکێجەکان</h3>
              <p className="text-xs text-brand-muted font-bold tracking-widest uppercase mt-2">ئەرشیفی خشتەی گەشتی دیجیتاڵی</p>
           </div>

           <div className="flex items-center gap-4">
              <div className="flex items-center bg-brand-surface p-1 rounded border border-brand-border">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded transition-all ${viewMode === 'grid' ? 'bg-white/10 text-brand-accent' : 'opacity-30 hover:opacity-100'}`}
                >
                  <Grid size={16} />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded transition-all ${viewMode === 'list' ? 'bg-white/10 text-brand-accent' : 'opacity-30 hover:opacity-100'}`}
                >
                  <ListIcon size={16} />
                </button>
              </div>
              <div className="h-4 w-px bg-white/10 mx-2" />
              <span className="text-[10px] font-sans font-bold opacity-30 uppercase tracking-[0.2em]">
                {filteredPdfs.length} تۆمار
              </span>
           </div>
        </div>

        <AnimatePresence mode="popLayout">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredPdfs.map((pdf, idx) => (
                <motion.div 
                  key={pdf.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group"
                >
                  <div className="bg-brand-bg border border-brand-border rounded-xl p-4 hover:border-brand-accent/40 transition-all cursor-default relative overflow-hidden flex flex-col h-full shadow-lg hover:shadow-brand-accent/5">
                     <div className="aspect-[3/4] bg-brand-surface rounded mb-4 flex flex-col items-center justify-center border border-brand-border group-hover:bg-brand-bg transition-colors relative overflow-hidden">
                        {pdf.thumbnail ? (
                          <img 
                            src={pdf.thumbnail} 
                            alt={pdf.title}
                            className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-110"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <>
                            <FileText size={40} className="text-slate-700 opacity-40 group-hover:opacity-100 group-hover:text-brand-accent transition-all mb-2" />
                            <div className="w-full h-1 bg-slate-900 rounded-full mb-1 mx-6"></div>
                            <div className="w-2/3 h-1 bg-slate-900 rounded-full mx-6"></div>
                          </>
                        )}
                        
                        <button 
                          onClick={() => onView(pdf)}
                          className="absolute inset-0 bg-brand-accent/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]"
                        >
                           <div className="bg-white text-black p-3 rounded-full scale-50 group-hover:scale-100 transition-transform duration-500 shadow-2xl">
                             <Eye size={20} />
                           </div>
                        </button>
                     </div>

                     <div className="mt-auto">
                        <h3 className="font-bold text-sm text-brand-text truncate mb-1" title={pdf.title}>{pdf.title}</h3>
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] opacity-30 font-sans font-bold">
                            {new Date(pdf.uploadDate).toLocaleDateString()}
                           </span>
                           <span className="text-[9px] text-brand-accent/60 font-bold uppercase tracking-widest">
                             {pdf.size ? `${(pdf.size / 1024).toFixed(0)} KB` : '1.2 MB'}
                           </span>
                        </div>
                     </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
             <div className="space-y-3">
               {filteredPdfs.map((pdf) => (
                 <motion.div 
                    key={pdf.id}
                    layout
                    className="w-full bg-brand-surface p-5 rounded-xl border border-brand-border hover:border-brand-accent/30 transition-all group flex items-center justify-between"
                  >
                    <div className="flex items-center gap-6">
                       <div className="w-12 h-12 rounded bg-brand-bg flex items-center justify-center overflow-hidden border border-brand-border">
                         {pdf.thumbnail ? (
                           <img src={pdf.thumbnail} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                         ) : (
                           <FileText size={18} className="opacity-20 group-hover:text-brand-accent group-hover:opacity-100 transition-all" />
                         )}
                       </div>
                       <div className="flex flex-col">
                          <span className="text-base font-bold text-slate-200">{pdf.title}</span>
                          <span className="text-[10px] font-sans font-bold opacity-20 group-hover:opacity-40 uppercase tracking-widest">پڕۆتۆکۆڵی چوونەژوورەوە: کڕاوە</span>
                       </div>
                    </div>
                    <div className="flex items-center gap-8">
                       <span className="hidden sm:block text-[10px] font-sans font-bold opacity-30 uppercase tracking-widest">{new Date(pdf.uploadDate).toLocaleDateString()}</span>
                       <button 
                        onClick={() => onView(pdf)}
                        className="p-3 rounded-lg bg-white/5 border border-white/5 hover:bg-brand-accent hover:text-white transition-all text-brand-accent shadow-sm"
                       >
                        <ArrowUpRight size={16} className="rotate-270" />
                       </button>
                    </div>
                 </motion.div>
               ))}
             </div>
          )}
        </AnimatePresence>

        {filteredPdfs.length === 0 && (
          <div className="py-40 flex flex-col items-center opacity-10">
            <Search size={60} strokeWidth={1} />
            <span className="mt-6 text-xl font-sans font-bold uppercase tracking-tighter text-center">هیچ پاکێجێک نەدۆزرایەوە</span>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-24 px-8 border-t border-brand-border bg-brand-surface">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
           <div className="flex flex-col items-center md:items-start">
              <div className="flex items-center gap-4 mb-4">
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="لوگۆی کۆچ تراڤڵ" 
                  className="h-10 w-auto object-contain grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer"
                  referrerPolicy="no-referrer"
                />
                <div className="flex flex-col">
                  <span className="font-sans font-bold text-sm tracking-tight text-brand-text uppercase">کۆمپانیا کۆچ تراڤڵ</span>
                  <span className="text-[10px] font-sans font-bold text-brand-accent tracking-[0.2em] uppercase">لۆجستی نایاب</span>
                </div>
              </div>
              <p className="text-[10px] font-sans font-bold text-brand-muted opacity-40 uppercase tracking-widest">ئۆپەراسیۆنە جیهانییەکانی گەشت © ٢٠٢٦</p>
            </div>
            
            <div className="flex gap-12">
               <div className="flex flex-col gap-2 font-sans">
                  <span className="text-[10px] font-sans opacity-60 uppercase tracking-widest mb-2 font-bold">تۆڕ</span>
                  <span className="text-xs opacity-30 hover:opacity-100 cursor-pointer transition-opacity font-bold">گرێی جیهانی</span>
                  <span className="text-xs opacity-30 hover:opacity-100 cursor-pointer transition-opacity font-bold">سایتێکی هاوواتا</span>
               </div>
               <div className="flex flex-col gap-2 font-sans">
                  <span className="text-[10px] font-sans opacity-60 uppercase tracking-widest mb-2 font-bold">یاسایی</span>
                  <span className="text-xs opacity-30 hover:opacity-100 cursor-pointer transition-opacity font-bold">تایبەتمەندی</span>
                  <span className="text-xs opacity-30 hover:opacity-100 cursor-pointer transition-opacity font-bold">ئاسایش</span>
               </div>
            </div>
         </div>
      </footer>
    </div>
  );
}
