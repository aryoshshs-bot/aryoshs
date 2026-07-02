/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Eye, 
  Download, 
  ArrowUpRight,
  Filter,
  Grid,
  List as ListIcon,
  ChevronRight,
  Plane,
  Plus,
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, AppSettings } from '../types';

interface PublicGalleryProps {
  pdfList: PDFMetadata[];
  onView: (pdf: PDFMetadata) => void;
  onAdminClick: () => void;
  settings: AppSettings | null;
}

interface PanelSectionProps {
  title: string;
  text: string;
  color?: string;
  iconUrl?: string;
  pdfs: PDFMetadata[];
  onView: (pdf: PDFMetadata) => void;
}

const PanelSection: React.FC<PanelSectionProps> = ({ title, text, color, iconUrl, pdfs, onView }) => {
  return (
    <section 
      className="text-white py-10 md:py-28 px-6 border-y relative overflow-hidden group transition-all duration-700"
      style={{ 
        backgroundColor: color || '#e11d48',
        borderColor: color ? `${color}33` : '#be123c'
      }}
    >
      <div className="max-w-6xl mx-auto relative z-10">
        <div className="flex flex-col items-center text-center mb-8 md:mb-24">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="bg-white/20 backdrop-blur-md px-6 py-2 rounded-full text-xs md:text-sm font-black uppercase tracking-normal mb-6 border border-white/30 shadow-2xl flex items-center gap-3"
          >
            {iconUrl && (
              <img 
                src={iconUrl} 
                alt="" 
                className="w-4 h-4 md:w-6 md:h-6 object-contain rounded-sm"
                referrerPolicy="no-referrer"
              />
            )}
            {title}
          </motion.div>
          <h2 className="text-3xl md:text-7xl font-sans font-bold tracking-tight mb-6 leading-tight max-w-4xl drop-shadow-lg">
            {text}
          </h2>
          <div className="flex items-center gap-4">
            <div className="w-12 h-1 bg-white/40 rounded-full" />
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <div className="w-12 h-1 bg-white/40 rounded-full" />
          </div>
        </div>

        {pdfs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
            {pdfs.map((pdf) => (
              <motion.div 
                key={pdf.id}
                whileHover={{ y: -10, scale: 1.02 }}
                className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl p-8 flex flex-col items-center text-center group/card transition-all hover:bg-white/20 shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover/card:opacity-30 transition-opacity">
                  <Plane size={80} className="-rotate-12" />
                </div>
                
                <div className="p-5 bg-white/20 rounded-2xl mb-6 group-hover/card:bg-white/40 transition-all group-hover/card:scale-110">
                  <FileText size={40} className="text-white" />
                </div>
                
                <h3 className="font-bold text-xl md:text-2xl mb-6 line-clamp-2 min-h-[4rem] flex items-center justify-center drop-shadow-md text-center">{pdf.title}</h3>

                <button 
                  onClick={() => onView(pdf)}
                  className="w-full py-4 bg-white rounded-xl font-black text-xs md:text-sm uppercase tracking-[0.2em] shadow-xl hover:bg-white/90 transition-all active:scale-95 group-hover/card:bg-white mt-auto"
                  style={{ color: color || '#e11d48' }}
                >
                  ببینە
                </button>
                
                <div className="mt-6 flex items-center gap-2 opacity-40 text-[10px] font-black uppercase tracking-normal">
                   <Plus size={10} />
                   <span>{title}</span>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 opacity-40 italic font-bold">تکایە چاوەڕێ بکەن بۆ پاکێجە نوێیەکان...</div>
        )}
      </div>
      
      <div className="absolute top-1/2 -translate-y-1/2 left-[-100px] md:left-0 opacity-5 md:opacity-20 rotate-12 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-1000 pointer-events-none">
        <Plane size={400} className="md:w-[600px] md:h-[600px]" />
      </div>
      <div className="absolute top-1/2 -translate-y-1/2 right-[-100px] md:right-0 opacity-5 md:opacity-20 -rotate-12 group-hover:scale-110 group-hover:rotate-6 transition-all duration-1000 pointer-events-none">
        <Plane size={400} className="rotate-180 md:w-[600px] md:h-[600px]" />
      </div>
      
      <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/10" />
    </section>
  );
};

export default function PublicGallery({ pdfList, onView, onAdminClick, settings }: PublicGalleryProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showCheapTripsModal, setShowCheapTripsModal] = useState(false);

  useEffect(() => {
    const checkHashAndQuery = () => {
      const hash = decodeURIComponent(window.location.hash).toLowerCase();
      const params = new URLSearchParams(window.location.search);
      
      const shouldOpen = 
        hash === '#cheap-trips' || 
        hash === '#cheap_trips' || 
        hash === '#گەشتە-هەرزانەکان' ||
        params.has('cheap-trips') ||
        params.get('panel') === 'cheap-trips' ||
        params.get('panel') === 'cheap_trips';

      if (shouldOpen) {
        setShowCheapTripsModal(true);
      }
    };

    // Check on mount and listen to hash change
    checkHashAndQuery();
    window.addEventListener('hashchange', checkHashAndQuery);
    return () => window.removeEventListener('hashchange', checkHashAndQuery);
  }, []);

  const handleOpenCheapTrips = () => {
    setShowCheapTripsModal(true);
    // Push the hash to the URL so that users can copy/share it as a custom link
    if (window.location.hash !== '#cheap-trips') {
      window.location.hash = 'cheap-trips';
    }
  };

  const handleCloseCheapTripsModal = () => {
    setShowCheapTripsModal(false);
    const hash = decodeURIComponent(window.location.hash).toLowerCase();
    if (hash === '#cheap-trips' || hash === '#cheap_trips' || hash === '#گەشتە-هەرزانەکان') {
      // Clean up the hash from the URL without triggering a page scroll
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white">
      {/* Navigation Bar */}
      <nav className="fixed top-0 w-full bg-brand-bg/80 backdrop-blur-md py-3 md:py-8 z-30 border-b border-brand-border flex justify-between items-center px-6 md:px-16">
        <div className="flex items-center gap-3 md:gap-6">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="لوگۆی کۆچ تراڤڵ" 
            className="h-10 md:h-14 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col border-r border-brand-border pr-3 md:pr-6">
            <span className="font-sans text-lg md:text-2xl leading-none text-brand-text font-bold tracking-tight uppercase">کۆچ تراڤڵ</span>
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
      <section className="pt-28 pb-4 md:pt-60 md:pb-32 px-6 md:px-10 relative overflow-hidden bg-brand-surface border-b border-brand-border">
        <div className="max-w-6xl mx-auto flex flex-col items-center">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="font-sans font-bold text-4xl sm:text-6xl md:text-9xl text-brand-text mb-6 md:mb-10 text-center leading-tight tracking-tighter"
            >
              پاکێجەکانی کۆچ
            </motion.h1>

            {/* Beautiful Interactive Button for Cheap Trips Info */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10 md:mb-16 bg-brand-surface/40 border border-brand-border/60 px-6 py-4 rounded-2xl max-w-xl shadow-xl backdrop-blur-sm mx-auto"
            >
              <span className="text-xs sm:text-sm font-sans font-black text-brand-text/90 tracking-normal flex items-center gap-2">
                <Sparkles size={16} className="text-brand-accent animate-pulse" />
                وردەکاری گەشتە هەرزانەکان :
              </span>
              <button
                onClick={handleOpenCheapTrips}
                className="px-6 py-2.5 bg-gradient-to-r from-brand-accent to-amber-500 hover:from-brand-accent/90 hover:to-amber-500/90 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-md hover:shadow-brand-accent/25 active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                ببینە
              </button>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 mb-8 md:mb-10"
            >
               <span className="text-[10px] md:text-xs font-sans uppercase tracking-normal text-brand-accent font-bold">ئەرشیفی گەشتیاریی نایاب</span>
            </motion.div>
        </div>

        {/* Decorative Grid Accent */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      </section>

      {/* Announcement Panel (Original Exclusive) */}
      {settings?.showAnnouncement && (
        <PanelSection 
          title={settings.announcementTitle}
          text={settings.announcementText}
          color={settings.announcementColor}
          iconUrl={settings.announcementIconUrl}
          pdfs={pdfList.filter(p => p.isEidPackage)}
          onView={onView}
        />
      )}

      {/* Dynamic Panels */}
      {settings?.panels?.filter(p => p.isActive).map(panel => (
        <PanelSection 
          key={panel.id}
          title={panel.title}
          text={panel.text}
          color={panel.color}
          iconUrl={panel.iconUrl}
          pdfs={pdfList.filter(p => p.panelTag === panel.tag)}
          onView={onView}
        />
      ))}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-10 py-12 md:py-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-8 mb-8 md:mb-20 border-b border-brand-border pb-10 md:pb-12 text-right md:text-right">
           <div>
              <h3 className="text-2xl md:text-4xl font-sans font-bold tracking-tighter text-brand-text uppercase">پاکێجەکان</h3>
              <p className="text-[10px] md:text-sm text-brand-muted font-bold tracking-normal uppercase mt-2 md:mt-3">هەموو گەشتە بڵاوکراوەکان</p>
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
                {pdfList.length} تۆمار
              </span>
           </div>
        </div>

        <AnimatePresence mode="popLayout">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {pdfList.map((pdf, idx) => (
                <motion.div 
                  key={pdf.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group"
                >
                  <div className="bg-brand-bg border border-brand-border rounded-2xl p-6 hover:border-brand-accent/40 transition-all cursor-default relative overflow-hidden flex flex-col h-full shadow-lg hover:shadow-brand-accent/5 min-h-[280px] items-center text-center">
                    <div className="mb-4 p-4 bg-brand-surface rounded-full group-hover:bg-brand-accent/10 transition-colors">
                      <FileText size={32} className="text-brand-accent opacity-40 group-hover:opacity-100 transition-colors" />
                    </div>
                    <h3 className="font-bold text-base md:text-lg text-brand-text line-clamp-2 w-full mb-3 min-h-[2.5rem]" title={pdf.title}>{pdf.title}</h3>
                    
                    <div className="mt-auto w-full pt-4">
                      <button 
                        onClick={() => onView(pdf)}
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-brand-surface group-hover:bg-brand-accent group-hover:text-white border border-brand-border rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer hover:shadow-md"
                      >
                        <Eye size={16} />
                        ببینە
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
             <div className="space-y-3">
               {pdfList.map((pdf) => (
                 <motion.div 
                    key={pdf.id}
                    layout
                    className="w-full bg-brand-surface p-6 rounded-2xl border border-brand-border hover:border-brand-accent/30 transition-all group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-6">
                       <div className="w-14 h-14 rounded-xl bg-brand-bg flex items-center justify-center overflow-hidden border border-brand-border shrink-0">
                         <FileText size={24} className="opacity-20 group-hover:text-brand-accent group-hover:opacity-100 transition-all" />
                       </div>
                       <div className="flex flex-col text-right">
                          <span className="text-lg font-bold text-slate-200 group-hover:text-brand-accent transition-colors leading-normal">{pdf.title}</span>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5">
                            <span className="text-[10px] font-sans font-bold opacity-30 uppercase tracking-widest">پاکێجی گەشت</span>
                          </div>
                       </div>
                    </div>
                    <div className="flex items-center justify-end w-full sm:w-auto pr-2 sm:pr-0">
                       <button 
                        onClick={() => onView(pdf)}
                        className="p-3.5 rounded-xl bg-white/5 border border-white/5 hover:bg-brand-accent hover:text-white transition-all text-brand-accent shadow-sm cursor-pointer"
                       >
                        <ArrowUpRight size={18} className="rotate-270" />
                       </button>
                    </div>
                  </motion.div>
               ))}
             </div>
          )}
        </AnimatePresence>

        {pdfList.length === 0 && (
          <div className="py-40 flex flex-col items-center opacity-10">
            <FileText size={60} strokeWidth={1} />
            <span className="mt-6 text-xl font-sans font-bold uppercase tracking-tighter text-center">هیچ پاکێجێک نەدۆزرایەوە</span>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-16 md:py-24 px-6 md:px-8 border-t border-brand-border bg-brand-surface">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 md:gap-12">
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
                  <span className="text-[10px] font-sans font-bold text-brand-accent tracking-normal uppercase">لۆجستی نایاب</span>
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

      {/* Cheap Trips Modal Pop-up */}
      <AnimatePresence>
        {showCheapTripsModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            dir="rtl"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-brand-bg border border-brand-border rounded-3xl p-6 md:p-10 shadow-2xl overflow-y-auto max-h-[90vh] text-right"
            >
              {/* Header */}
              <div className="flex justify-between items-center border-b border-brand-border pb-5 mb-6 text-right w-full">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-accent/10 rounded-xl text-brand-accent">
                    <Info size={22} className="animate-pulse" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-sans font-bold text-brand-text">وردەکاری گەشتە هەرزانەکان</h3>
                </div>
                <button 
                  onClick={handleCloseCheapTripsModal}
                  className="p-2 bg-brand-surface border border-brand-border hover:bg-brand-accent hover:text-white rounded-full transition-all duration-300 cursor-pointer active:scale-90"
                >
                  <Plus size={18} className="rotate-45" />
                </button>
              </div>

              {/* Body Content */}
              <div className="space-y-6 text-brand-text/90 leading-relaxed text-sm md:text-base font-medium text-right">
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 mb-2">
                  <p className="font-sans leading-loose text-amber-200">
                    ئەو پاکێجانەی دانراون نرخەکانیان بەو شێوەیە نییە
                  </p>
                </div>

                <div className="bg-brand-surface/50 border border-brand-border/60 rounded-2xl p-6 space-y-4">
                  <p className="font-sans leading-loose">
                    بۆ نموونە، پاکێجی لوبنان بە <span className="text-brand-accent font-bold font-mono">$۵۹۹</span> بێت؛ کاتێک لە فڕۆکەخانەی کەرکووکەوە دەفڕیت، پێش ڕۆژی سەفەرەکەت (بە چەند ڕۆژێک، بۆ نموونە ٣ بۆ ٤ ڕۆژ پێش گەشتەکەت) لە سلێمانی دەتوانیت بچیتە نووسینگەیەک کە دەکەوێتە ژێر هۆتێل پاڕێژ، ئەوانی تریشیان لە ژێر بینای (View Lounge)ن لە لای هۆتێل پاڵاس.
                  </p>

                  <div className="h-px bg-brand-border/40 w-full" />

                  <p className="font-sans leading-loose">
                    ئەو ٣٠ وەرەقەیەی (٣٠٠٠ دۆلار) کە دەیگۆڕیتەوە، بۆ نموونە لەوانەیە <span className="text-emerald-400 font-bold font-mono">$٤٠٠</span> بۆ <span className="text-emerald-400 font-bold font-mono">$٤٥٠</span> قازانج بکەیت لەو نێوەندەدا. ئێمە پارەی تەواوی پاکێجەکە وەردەگرین، بەڵام ئەو پارەیەی کە دەیگۆڕیتەوە و قازانجی لێ دەکەیت، وەک ئەوە وایە کە تەنها بڕە پارەیەکی زۆر کەم لەسەر پاکێجەکەت کەوتبێت، یان نیوەی زیاتری پارەکە لە قازانجەکەتدا بێتەوە.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-5 border-t border-brand-border flex justify-end">
                <button
                  onClick={handleCloseCheapTripsModal}
                  className="px-6 py-2.5 bg-brand-surface hover:bg-brand-accent hover:text-white border border-brand-border hover:border-brand-accent rounded-xl text-xs font-bold uppercase tracking-widest transition-all cursor-pointer"
                >
                  داخستن
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
