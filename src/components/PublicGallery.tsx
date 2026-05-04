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
      <nav className="fixed top-0 w-full bg-brand-bg/80 backdrop-blur-md py-4 md:py-8 z-30 border-b border-brand-border flex justify-between items-center px-6 md:px-16">
        <div className="flex items-center gap-3 md:gap-6">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="لوگۆی کۆچ تراڤڵ" 
            className="h-10 md:h-14 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col border-r border-brand-border pr-3 md:pr-6">
            <span className="font-sans text-lg md:text-2xl leading-none text-brand-text font-bold tracking-tight uppercase">کۆچ تراڤڵ</span>
            <span className="text-[10px] md:text-xs font-sans uppercase tracking-[0.4em] text-brand-accent font-bold leading-none mt-1 md:mt-2">پاکێجەکانی کۆمپانیا</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="hidden lg:flex items-center gap-5 text-sm font-sans tracking-widest uppercase opacity-40 ml-6 font-bold">
             <span>دۆخ: چالاک</span>
             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
           </div>
           <button 
            onClick={onAdminClick}
            className="px-4 py-2 md:px-8 md:py-3 border-2 border-brand-accent text-brand-accent text-[10px] md:text-xs font-bold uppercase tracking-widest rounded hover:bg-brand-accent hover:text-white transition-all shadow-lg shadow-amber-900/10 active:scale-95"
          >
            ئەدمین
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 md:pt-60 md:pb-32 px-6 md:px-10 relative overflow-hidden bg-brand-surface border-b border-brand-border">
        <div className="max-w-6xl mx-auto flex flex-col items-center">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 mb-6 md:mb-10"
            >
               <span className="text-[10px] md:text-xs font-sans uppercase tracking-[0.6em] text-brand-accent font-bold">ئەرشیفی گەشتیاریی نایاب</span>
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="font-sans font-bold text-4xl sm:text-6xl md:text-9xl text-brand-text mb-12 md:mb-20 text-center leading-tight tracking-tighter"
            >
              پاکێجەکانی کۆچ
            </motion.h1>

            <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.4 }}
               className="w-full max-w-2xl flex items-center gap-3 md:gap-5 bg-white border border-brand-border p-1.5 md:p-2 rounded-xl md:rounded-2xl shadow-2xl relative z-10"
            >
               <div className="p-2.5 md:p-4 bg-brand-accent/10 text-brand-accent rounded-lg md:rounded-xl">
                <Search size={20} className="md:w-6 md:h-6" />
               </div>
               <input 
                type="text" 
                placeholder="گەڕان..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none px-2 md:px-3 text-base md:text-lg font-bold placeholder:text-brand-muted/40 text-brand-text"
               />
               <button className="hidden sm:flex items-center gap-3 px-8 py-4 bg-brand-surface hover:bg-brand-border rounded-xl text-xs font-bold uppercase tracking-widest transition-all border border-brand-border text-brand-text">
                 کەتەلۆگ
               </button>
            </motion.div>
        </div>

        {/* Decorative Grid Accent */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-8 mb-12 md:mb-20 border-b border-brand-border pb-10 md:pb-12 text-right md:text-right">
           <div>
              <h3 className="text-2xl md:text-4xl font-sans font-bold tracking-tighter text-brand-text uppercase">کەتەلۆگی پاکێجەکان</h3>
              <p className="text-[10px] md:text-sm text-brand-muted font-bold tracking-widest uppercase mt-2 md:mt-3">ئەرشیفی خشتەی گەشتی دیجیتاڵی</p>
           </div>

           <div className="flex items-center justify-between md:justify-end gap-4 md:gap-6">
              <div className="flex items-center bg-brand-surface p-1 md:p-1.5 rounded-lg border border-brand-border">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={`p-2 md:p-3 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white/10 text-brand-accent' : 'opacity-30 hover:opacity-100'}`}
                >
                  <Grid size={18} className="md:w-5 md:h-5" />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={`p-2 md:p-3 rounded-md transition-all ${viewMode === 'list' ? 'bg-white/10 text-brand-accent' : 'opacity-30 hover:opacity-100'}`}
                >
                  <ListIcon size={18} className="md:w-5 md:h-5" />
                </button>
              </div>
              <div className="h-4 md:h-6 w-px bg-white/10 mx-1 md:mx-3" />
              <span className="text-[10px] md:text-xs font-sans font-bold opacity-30 uppercase tracking-[0.2em]">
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
                        <h3 className="font-bold text-base text-brand-text truncate mb-2" title={pdf.title}>{pdf.title}</h3>
                        <div className="flex justify-between items-center">
                           <span className="text-xs opacity-30 font-sans font-bold">
                            {new Date(pdf.uploadDate).toLocaleDateString()}
                           </span>
                           <span className="text-[10px] text-brand-accent/60 font-bold uppercase tracking-widest">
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
                    className="w-full bg-brand-surface p-7 rounded-2xl border border-brand-border hover:border-brand-accent/30 transition-all group flex items-center justify-between"
                  >
                    <div className="flex items-center gap-8">
                       <div className="w-16 h-16 rounded-xl bg-brand-bg flex items-center justify-center overflow-hidden border border-brand-border">
                         {pdf.thumbnail ? (
                           <img src={pdf.thumbnail} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                         ) : (
                           <FileText size={24} className="opacity-20 group-hover:text-brand-accent group-hover:opacity-100 transition-all" />
                         )}
                       </div>
                       <div className="flex flex-col">
                          <span className="text-xl font-bold text-slate-200">{pdf.title}</span>
                          <span className="text-xs font-sans font-bold opacity-20 group-hover:opacity-40 uppercase tracking-widest">پڕۆتۆکۆڵی چوونەژوورەوە: کڕاوە</span>
                       </div>
                    </div>
                    <div className="flex items-center gap-10">
                       <span className="hidden sm:block text-xs font-sans font-bold opacity-30 uppercase tracking-widest">{new Date(pdf.uploadDate).toLocaleDateString()}</span>
                       <button 
                        onClick={() => onView(pdf)}
                        className="p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-brand-accent hover:text-white transition-all text-brand-accent shadow-sm"
                       >
                        <ArrowUpRight size={20} className="rotate-270" />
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
