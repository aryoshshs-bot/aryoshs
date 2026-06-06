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
  Check,
  Settings as SettingsIcon,
  X,
  Sparkles,
  Loader2,
  Edit as EditIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, AppSettings, Panel } from '../types';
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
  const [selectedPanelTag, setSelectedPanelTag] = useState<string>('');
  const [uploadAdultPrice, setUploadAdultPrice] = useState('');
  const [uploadChildPrice, setUploadChildPrice] = useState('');
  const [uploadCurrency, setUploadCurrency] = useState('$');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [copyingId, setCopyingId] = useState<string | null>(null);

  // Edit Package States
  const [editingPdf, setEditingPdf] = useState<PDFMetadata | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editExternalUrl, setEditExternalUrl] = useState('');
  const [editIsEidPackage, setEditIsEidPackage] = useState(false);
  const [editSelectedPanelTag, setEditSelectedPanelTag] = useState<string>('');
  const [editAdultPrice, setEditAdultPrice] = useState('');
  const [editChildPrice, setEditChildPrice] = useState('');
  const [editCurrency, setEditCurrency] = useState('$');
  const [showEditModal, setShowEditModal] = useState(false);

  const handleEditClick = (pdf: PDFMetadata) => {
    setEditingPdf(pdf);
    setEditTitle(pdf.title);
    setEditExternalUrl(pdf.url);
    setEditIsEidPackage(!!pdf.isEidPackage);
    setEditSelectedPanelTag(pdf.panelTag || '');
    setEditAdultPrice(pdf.adultPrice !== undefined && pdf.adultPrice !== null ? String(pdf.adultPrice) : '');
    setEditChildPrice(pdf.childPrice !== undefined && pdf.childPrice !== null ? String(pdf.childPrice) : '');
    setEditCurrency(pdf.currency || '$');
    setShowEditModal(true);
  };

  const confirmEdit = async () => {
    if (!editingPdf) return;
    if (!editTitle.trim()) {
      alert('تکایە ناونیشانی پاکێجەکە بنووسە.');
      return;
    }
    
    if (!editExternalUrl.trim()) {
      alert('تکایە دینگی پاکێجەکە بنووسە.');
      return;
    }

    setIsUploading(true);

    try {
      const updatedPdf: PDFMetadata = {
        ...editingPdf,
        title: editTitle.trim(),
        url: editExternalUrl.trim(),
        isEidPackage: editIsEidPackage,
        panelTag: editSelectedPanelTag || undefined,
        adultPrice: editAdultPrice.trim() ? Number(editAdultPrice) : undefined,
        childPrice: editChildPrice.trim() ? Number(editChildPrice) : undefined,
        currency: editCurrency,
      };

      if (updatedPdf.adultPrice === undefined || isNaN(updatedPdf.adultPrice)) {
        delete updatedPdf.adultPrice;
      }
      if (updatedPdf.childPrice === undefined || isNaN(updatedPdf.childPrice)) {
        delete updatedPdf.childPrice;
      }
      if (!updatedPdf.panelTag) {
        delete updatedPdf.panelTag;
      }

      await packageService.addPackage(updatedPdf);

      setIsUploading(false);
      setShowEditModal(false);
      setEditingPdf(null);
      onUpload();
    } catch (err: any) {
      console.error('Edit process error:', err);
      alert(err.message || 'کرداری نوێکردنەوەکە سەرکەوتوو نەبوو.');
      setIsUploading(false);
    }
  };

  // Gemini Automatic Price Extraction States & Handler
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [extractionSuccess, setExtractionSuccess] = useState(false);

  const handleAutoExtractPrices = async (urlToExtract: string) => {
    if (!urlToExtract || !urlToExtract.trim().startsWith('http')) {
      alert('تکایە سەرەتا لینکێکی فایلی PDF دروست بنووسە.');
      return;
    }
    setIsExtracting(true);
    setExtractionError(null);
    setExtractionSuccess(false);

    try {
      const response = await fetch('/api/gemini/extract-prices-from-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: urlToExtract.trim(),
          title: uploadTitle.trim() || 'گەشتی نوێ',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'سیستەم نەیتوانی نرخەکان لەم لینکەوە بخوێنێتەوە، تکایە دڵنیابەرەوە لینکەکە گشتییە.');
      }

      const data = await response.json();
      if (data.adultPrice !== undefined && data.adultPrice !== null) {
        setUploadAdultPrice(String(data.adultPrice));
        if (data.childPrice !== undefined && data.childPrice !== null) {
          setUploadChildPrice(String(data.childPrice));
        } else {
          setUploadChildPrice('');
        }
        if (data.currency) {
          // Normalise currency for consistent dropdown selections
          if (data.currency.includes('$') || data.currency.toLowerCase().includes('usd')) {
            setUploadCurrency('$');
          } else if (data.currency.includes('د.ع') || data.currency.toLowerCase().includes('iqd') || data.currency.includes('دینار')) {
            setUploadCurrency('د.ع');
          } else {
            setUploadCurrency(data.currency);
          }
        }
        setExtractionSuccess(true);
      } else {
        throw new Error('هیچ نرخێک نەدۆزرایەوە لە ناو دەقی فایلی گەشتەکەدا.');
      }
    } catch (err: any) {
      console.error('Extraction handler failed:', err);
      setExtractionError(err.message || 'وەشاندنی ژیری دەستکرد بۆ شیکردنەوەی فایلەکە سەرکەوتوو نەبوو.');
    } finally {
      setIsExtracting(false);
    }
  };

  // Announcement local state for the modal
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings || {
    showAnnouncement: false,
    announcementText: 'پاکێجی تایبەتی جەژن ئێستا بەردەستە!',
    announcementTitle: 'ئۆفەری تایبەتی جەژن',
    announcementColor: '#e11d48', // rose-600 default
    announcementIconUrl: '',
    panels: []
  });

  useEffect(() => {
    if (settings) {
      setLocalSettings({
        ...settings,
        panels: settings.panels || []
      });
    }
  }, [settings]);

  const handleAddPackageClick = () => {
    setUploadTitle('');
    setPdfExternalUrl('');
    setIsEidPackage(false);
    setSelectedPanelTag('');
    setUploadAdultPrice('');
    setUploadChildPrice('');
    setUploadCurrency('$');
    setShowUploadModal(true);
  };

  const handleOpenSettings = () => {
    if (settings) {
      setLocalSettings({
        ...settings,
        panels: settings.panels || []
      });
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

  const addPanel = () => {
    const newPanel: Panel = {
      id: Math.random().toString(36).substring(7),
      title: 'بەشی نوێ',
      text: 'دەقی پانێڵ لێرە بنووسە',
      color: '#e11d48',
      isActive: true,
      tag: 'panel_' + Math.random().toString(36).substring(7)
    };
    setLocalSettings(prev => ({
      ...prev,
      panels: [...(prev.panels || []), newPanel]
    }));
  };

  const updatePanel = (id: string, updates: Partial<Panel>) => {
    setLocalSettings(prev => ({
      ...prev,
      panels: (prev.panels || []).map(p => p.id === id ? { ...p, ...updates } : p)
    }));
  };

  const removePanel = (id: string) => {
    setLocalSettings(prev => ({
      ...prev,
      panels: (prev.panels || []).filter(p => p.id !== id)
    }));
  };

  const handleCopyLink = (id: string) => {
    const link = `${window.location.origin}/p/${id}`;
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
      let finalAdultPrice = uploadAdultPrice.trim();
      let finalChildPrice = uploadChildPrice.trim();
      let finalCurrency = uploadCurrency.trim();

      // If the admin did not input prices, automatically run Gemini PDF Reader first!
      if (!finalAdultPrice) {
        try {
          const res = await fetch('/api/gemini/extract-prices-from-url', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              url: pdfExternalUrl.trim(),
              title: uploadTitle.trim(),
            }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.adultPrice !== undefined && data.adultPrice !== null) {
              finalAdultPrice = String(data.adultPrice);
              if (data.childPrice !== undefined && data.childPrice !== null) {
                finalChildPrice = String(data.childPrice);
              }
              if (data.currency) {
                if (data.currency.includes('$') || data.currency.toLowerCase().includes('usd')) {
                  finalCurrency = '$';
                } else if (data.currency.includes('د.ع') || data.currency.toLowerCase().includes('iqd') || data.currency.includes('دینار')) {
                  finalCurrency = 'د.ع';
                } else {
                  finalCurrency = data.currency;
                }
              }
            }
          }
        } catch (autoErr) {
          console.error('Failed to auto-extract prices during confirmUpload:', autoErr);
        }
      }

      const packageId = Math.random().toString(36).substring(7);
      
      const newPdf: PDFMetadata = {
        id: packageId,
        title: uploadTitle.trim(),
        url: pdfExternalUrl.trim(),
        uploadDate: Date.now(),
        authorId: 'admin',
        isEidPackage: isEidPackage,
      };

      // Only add optional fields if they have values to avoid Firestore 'undefined' errors
      if (selectedPanelTag) {
        newPdf.panelTag = selectedPanelTag;
      }

      if (finalAdultPrice) {
        const parsedAdult = Number(finalAdultPrice);
        if (!isNaN(parsedAdult)) {
          newPdf.adultPrice = parsedAdult;
        }
      }
      if (finalChildPrice) {
        const parsedChild = Number(finalChildPrice);
        if (!isNaN(parsedChild)) {
          newPdf.childPrice = parsedChild;
        }
      }
      if (finalCurrency) {
        newPdf.currency = finalCurrency;
      }
      
      // Keep size as 0 or valid number
      newPdf.size = 0;

      await packageService.addPackage(newPdf);

      setIsUploading(false);
      setShowUploadModal(false);
      setPdfExternalUrl('');
      setUploadTitle('');
      setUploadAdultPrice('');
      setUploadChildPrice('');
      setUploadCurrency('$');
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
            <span className="font-bold text-xs md:text-sm opacity-80 uppercase tracking-normal font-sans truncate max-w-[80px] sm:max-w-none">بەڕێوەبەر</span>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden text-right" dir="rtl">
        {/* Sidebar Navigation */}
        <aside className="w-20 md:w-72 border-l border-brand-border bg-brand-surface p-4 md:p-8 flex flex-col gap-6 md:gap-10 shrink-0">
          <div>
            <p className="hidden md:block text-xs uppercase tracking-normal text-brand-muted mb-6 font-sans font-bold">بەڕێوەبردن</p>
            <ul className="space-y-3">
              <li className="bg-white border border-brand-border px-3 py-3 md:px-5 md:py-3.5 rounded-xl text-brand-accent flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-widest shadow-sm">
                <Database size={20} className="md:w-5 md:h-5" />
                <span className="hidden md:block">بەڵگەنامەکان</span>
              </li>
              <li 
                onClick={handleOpenSettings}
                className="px-3 py-3 md:px-5 md:py-3.5 rounded-xl hover:bg-white/50 cursor-pointer flex items-center justify-center md:justify-start gap-4 text-sm font-bold uppercase tracking-normal transition-all"
              >
                <Plus size={20} className="md:w-5 md:h-5 text-brand-accent" />
                <span className="hidden md:block">پانێڵەکان</span>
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
                <h1 className="text-2xl md:text-5xl font-sans font-bold tracking-tighter mb-2 md:mb-3 text-brand-text uppercase">بەڕێوەبردنی پاکێجەکان</h1>
                <p className="text-sm md:text-base text-brand-muted font-bold opacity-50">بڵاوکردنەوەی خشتەی گەشتە نوێیەکان</p>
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
                    className="group bg-white border border-brand-border rounded-2xl p-6 hover:border-brand-accent/30 hover:shadow-2xl hover:shadow-amber-900/5 transition-all cursor-default flex flex-col items-center justify-center text-center min-h-[300px]"
                  >
                    <div className="mb-4 p-4 bg-brand-surface rounded-full group-hover:bg-brand-accent/10 transition-colors">
                      <FileText size={40} className="text-brand-accent opacity-20 group-hover:opacity-85 transition-all" />
                    </div>
                    
                    <h3 className="font-bold truncate text-lg text-brand-text mb-2 tracking-tight w-full" title={pdf.title}>{pdf.title}</h3>
                    
                    {/* Render prices clearly in the admin list */}
                    <div className="mb-3 w-full flex flex-col gap-1 items-center justify-center">
                      {pdf.adultPrice ? (
                        <div className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100 flex items-center justify-center gap-1.5 text-xs font-bold leading-none">
                          <span className="opacity-75">گەورە:</span>
                          <span className="font-mono text-emerald-600 font-extrabold">{pdf.adultPrice}{pdf.currency || '$'}</span>
                          {pdf.childPrice !== undefined && pdf.childPrice !== null && (
                            <>
                              <span className="text-emerald-200">|</span>
                              <span className="opacity-75">منداڵ:</span>
                              <span className="font-mono text-emerald-600 font-extrabold">{pdf.childPrice}{pdf.currency || '$'}</span>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-amber-600 px-2.5 py-1 bg-amber-50 rounded-full border border-amber-100 font-medium">⚠️ نرخ بە ئۆتۆماتیکی پاشەکەوت دەکرێت</span>
                      )}
                      
                      {pdf.panelTag && (
                        <span className="text-[9px] font-semibold text-sky-600 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-100 mt-1">
                          بەش: {pdf.panelTag}
                        </span>
                      )}
                    </div>
                    
                    {pdf.isEidPackage && (
                      <div className="mb-4 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-normal border"
                        style={{ 
                          backgroundColor: `${settings?.announcementColor}15` || '#ffe4e6', 
                          color: settings?.announcementColor || '#e11d48',
                          borderColor: `${settings?.announcementColor}30` || '#fecdd3'
                        }}
                      >
                        {settings?.announcementTitle || 'پاکێجی تایبەت'}
                      </div>
                    )}
                    
                    <div className="flex items-center justify-center gap-2 w-full mt-auto">
                       <button 
                        onClick={() => onView(pdf)}
                        className="p-2.5 bg-brand-surface hover:bg-brand-accent hover:text-white rounded-xl border border-brand-border transition-all text-brand-accent shadow-sm cursor-pointer"
                        title="بینین"
                       >
                        <Eye size={18} />
                       </button>
                       <button 
                        onClick={() => handleEditClick(pdf)}
                        className="p-2.5 bg-brand-surface hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-xl border border-brand-border transition-all text-blue-600 shadow-sm cursor-pointer"
                        title="دەستکاریکردنی نرخ"
                       >
                        <EditIcon size={18} />
                       </button>
                       <button 
                        onClick={() => handleCopyLink(pdf.id)}
                        className="p-2.5 bg-brand-surface hover:bg-brand-accent hover:text-white rounded-xl border border-brand-border transition-all text-brand-accent shadow-sm cursor-pointer"
                        title="کۆپی لینکی پاکێج"
                       >
                        {copyingId === pdf.id ? <Check size={18} /> : <LinkIcon size={18} />}
                       </button>
                       <button 
                        onClick={() => setShowDeleteModal(pdf.id)}
                        className="p-2.5 bg-brand-surface hover:bg-rose-500 hover:text-white rounded-xl border border-brand-border transition-all text-brand-muted hover:border-rose-500 shadow-sm cursor-pointer"
                        title="سڕینەوە"
                       >
                        <Trash2 size={18} />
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
        <h4 className="text-[10px] uppercase tracking-normal text-brand-muted opacity-30 mb-4 font-sans font-bold text-right">تۆماری چالاکییەکان</h4>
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
                  <p className="text-[9px] md:text-xs uppercase tracking-normal opacity-40 font-sans font-bold">خشتەی میتاداتای دیاری بکە</p>
                </div>
              </div>

                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">ناونیشانی پاکێج (ناوی گەشت)</label>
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
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">لینکی PDF (Google Drive یان بەستەری تر)</label>
                    <div className="relative">
                      <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-accent opacity-50" />
                      <input 
                        type="url" 
                        dir="ltr"
                        value={pdfExternalUrl}
                        onChange={(e) => {
                          setPdfExternalUrl(e.target.value);
                          setExtractionSuccess(false);
                          setExtractionError(null);
                        }}
                        placeholder="https://drive.google.com/file/..."
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 pl-10 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                      />
                    </div>

                    {/* Gemini PDF Reader & Price Extractor Controls */}
                    <div className="flex flex-col gap-2 pt-1 pb-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleAutoExtractPrices(pdfExternalUrl)}
                          disabled={isExtracting || !pdfExternalUrl.trim().startsWith('http')}
                          className="px-4 py-2 bg-emerald-600/90 hover:bg-emerald-600 disabled:bg-brand-border disabled:opacity-50 text-white rounded-xl text-[11px] font-bold flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-md shadow-emerald-950/20"
                        >
                          {isExtracting ? (
                            <>
                              <Loader2 size={12} className="animate-spin text-emerald-100" />
                              <span className="text-emerald-100 font-bold">خەریکی دۆزینەوەی نرخەکانین بە Gemini...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={12} className="text-amber-300 animate-pulse animate-duration-1000" />
                              <span>خوێندنەوەی بەهای نرخەکان بە Gemini AI</span>
                            </>
                          )}
                        </button>
                        
                        {extractionSuccess && (
                          <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-3 py-1 rounded-lg flex items-center gap-1.5 animate-pulse">
                            <Check size={12} />
                            نرخەکان بە سەرکەوتوویی دۆزرانەوە!
                          </span>
                        )}
                      </div>

                      {extractionError && (
                        <p className="text-[10px] text-rose-300 font-bold bg-rose-950/30 border border-rose-500/20 p-2.5 rounded-xl">
                          ⚠️ {extractionError}
                        </p>
                      )}
                    </div>

                    <p className="text-[8px] md:text-[9px] opacity-30 font-bold uppercase leading-relaxed font-sans mr-1">دڵنیابەرەوە لینکەکە بۆ هەموان دەستکراوە بێت (Public).</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-brand-bg rounded-xl border border-brand-border">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-brand-text">پاکێجی تایبەتی جەژن</span>
                      <span className="text-[10px] text-brand-muted uppercase font-bold tracking-normal">پیشاندان لە پانێڵی جەژن</span>
                    </div>
                    <button 
                      onClick={() => setIsEidPackage(!isEidPackage)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${isEidPackage ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isEidPackage ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>

                  {/* Pricing Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-brand-surface/30 rounded-xl border border-brand-border">
                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">نرخ بۆ هەر گەورەیەک (Adult)</label>
                      <input 
                        type="number" 
                        value={uploadAdultPrice}
                        onChange={(e) => setUploadAdultPrice(e.target.value)}
                        placeholder="نموونە: 250"
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">نرخی منداڵ (Child)</label>
                      <input 
                        type="number" 
                        value={uploadChildPrice}
                        onChange={(e) => setUploadChildPrice(e.target.value)}
                        placeholder="نموونە: 125"
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">جۆری دراو (Currency)</label>
                      <select 
                        value={uploadCurrency}
                        onChange={(e) => setUploadCurrency(e.target.value)}
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text"
                      >
                        <option value="$">دۆلار ($)</option>
                        <option value="د.ع">دینار (د.ع)</option>
                      </select>
                    </div>
                  </div>

                  {localSettings.panels && localSettings.panels.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">بەستنەوە بە پانێڵێکی تایبەت</label>
                      <select 
                        value={selectedPanelTag}
                        onChange={(e) => setSelectedPanelTag(e.target.value)}
                        className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text shadow-inner"
                      >
                        <option value="">هیچ (بەشە گشتییەکە)</option>
                        {localSettings.panels.map(panel => (
                          <option key={panel.id} value={panel.tag}>{panel.title}</option>
                        ))}
                      </select>
                    </div>
                  )}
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
                         <span className="text-sm font-bold uppercase tracking-normal text-brand-accent block animate-pulse">خەریکی بارکردنی فایلەکەین...</span>
                         <p className="text-[10px] opacity-40 font-bold uppercase tracking-tight">تکایە لاپەڕەکە دامەخە تا پڕۆسەکە تەواو دەبێت</p>
                       </div>
                     </div>
                   ) : (
                     <>
                       <button 
                        onClick={() => setShowUploadModal(false)}
                        className="flex-1 px-6 py-4 md:px-8 md:py-5 rounded-xl text-xs font-bold uppercase tracking-normal border border-white/10 hover:bg-white/5 transition-all order-2 sm:order-1"
                      >
                        پاشگەزبوونەوە
                      </button>
                      <button 
                        onClick={confirmUpload}
                        className="flex-2 px-6 py-4 md:px-8 md:py-5 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-xl shadow-amber-900/30 transition-all active:scale-95 order-1 sm:order-2"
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

      {/* Edit Package Modal */}
      <AnimatePresence>
        {showEditModal && editingPdf && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-brand-bg border border-brand-border rounded-xl p-6 w-full max-w-lg relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]"
              dir="rtl"
            >
              <div className="flex items-center gap-4 md:gap-6 mb-6 md:mb-10">
                <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-accent/25 text-brand-accent rounded-xl flex items-center justify-center shrink-0">
                  <EditIcon size={24} className="md:w-7 md:h-7" />
                </div>
                <div>
                  <h2 className="text-lg md:text-2xl font-sans text-brand-text font-black uppercase tracking-tight">دەستکاریکردنی پاکێج</h2>
                  <p className="text-[9px] md:text-xs uppercase tracking-normal opacity-40 font-sans font-bold">زانیاری و نرخەکانی ئەم پاکێجە دەستکاری بکە</p>
                </div>
              </div>

              <div className="space-y-5 md:space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">ناونیشانی پاکێج (ناوی گەشت)</label>
                  <input 
                    type="text" 
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="بۆ نموونە: گەشتی مالدیڤی ناوازە"
                    className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 md:px-6 md:py-5 text-sm md:text-base font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">لینکی PDF (Google Drive یان بەستەری تر)</label>
                  <div className="relative">
                    <LinkIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-accent opacity-50" />
                    <input 
                      type="url" 
                      dir="ltr"
                      value={editExternalUrl}
                      onChange={(e) => setEditExternalUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/..."
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 pl-10 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20 shadow-inner"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-brand-bg rounded-xl border border-brand-border">
                  <div className="flex flex-col text-right">
                    <span className="text-sm font-bold text-brand-text">پاکێجی تایبەتی جەژن</span>
                    <span className="text-[10px] text-brand-muted uppercase font-bold tracking-normal">پیشاندان لە پانێڵی جەژن</span>
                  </div>
                  <button 
                    onClick={() => setEditIsEidPackage(!editIsEidPackage)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${editIsEidPackage ? 'bg-brand-accent' : 'bg-brand-border'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${editIsEidPackage ? 'left-1' : 'left-7'}`} />
                  </button>
                </div>

                {/* Pricing Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-brand-surface/30 rounded-xl border border-brand-border">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">نرخ بۆ گەورە (Adult)</label>
                    <input 
                      type="number" 
                      value={editAdultPrice}
                      onChange={(e) => setEditAdultPrice(e.target.value)}
                      placeholder="نموونە: 250"
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">نرخ بۆ منداڵ (Child)</label>
                    <input 
                      type="number" 
                      value={editChildPrice}
                      onChange={(e) => setEditChildPrice(e.target.value)}
                      placeholder="نموونە: 125"
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-60 uppercase tracking-normal mr-1 font-bold">دراو (Currency)</label>
                    <select 
                      value={editCurrency}
                      onChange={(e) => setEditCurrency(e.target.value)}
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-3 py-2.5 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text font-sans"
                    >
                      <option value="$">دۆلار ($)</option>
                      <option value="د.ع">دینار (د.ع)</option>
                    </select>
                  </div>
                </div>

                {localSettings.panels && localSettings.panels.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-sans opacity-50 uppercase tracking-normal mr-1 font-bold">بەستنەوە بە پانێڵێکی تایبەت</label>
                    <select 
                      value={editSelectedPanelTag}
                      onChange={(e) => setEditSelectedPanelTag(e.target.value)}
                      className="w-full bg-brand-surface border border-brand-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:border-brand-accent transition-all text-brand-text shadow-inner"
                    >
                      <option value="">هیچ (بەشە گشتییەکە)</option>
                      {localSettings.panels.map(panel => (
                        <option key={panel.id} value={panel.tag}>{panel.title}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-6">
                {isUploading ? (
                  <div className="w-full flex flex-col items-center justify-center py-6">
                    <Loader2 size={24} className="animate-spin text-brand-accent mb-2" />
                    <span className="text-xs font-bold text-brand-accent">خەریکی نوێکردنەوەین...</span>
                  </div>
                ) : (
                  <>
                    <button 
                      onClick={() => setShowEditModal(false)}
                      className="flex-1 px-5 py-3.5 rounded-xl text-xs font-bold uppercase tracking-normal border border-white/10 hover:bg-white/5 transition-all order-2 sm:order-1"
                    >
                      پاشگەزبوونەوە
                    </button>
                    <button 
                      onClick={confirmEdit}
                      className="flex-2 px-5 py-3.5 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-xs uppercase tracking-normal shadow-xl shadow-amber-900/30 transition-all active:scale-95 order-1 sm:order-2"
                    >
                      پاشەکەوتکردنی دەستکارییەکان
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
                  className="flex-1 px-6 py-4 rounded-xl text-[10px] font-bold uppercase tracking-normal border border-brand-border text-brand-muted hover:bg-brand-surface transition-all"
                >
                  پاشگەزبوونەوە
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-[10px] uppercase tracking-normal shadow-lg shadow-red-900/20 transition-all active:scale-95"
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
              className="bg-white rounded-2xl p-8 w-full max-w-2xl relative z-10 shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-brand-text">ڕێکخستنی پانێڵەکان</h2>
                <button 
                  onClick={addPanel}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg text-xs font-bold uppercase shadow-md active:scale-95 transition-all"
                >
                  <Plus size={16} />
                  <span>زیادکردنی پانێڵ</span>
                </button>
              </div>
              
              <div className="space-y-6 overflow-y-auto max-h-[65vh] pl-2 h-full">
                {/* Global Exclusive Panel (Original) */}
                <div className="p-6 bg-brand-surface rounded-2xl border border-brand-border space-y-4">
                  <div className="flex items-center justify-between border-b border-brand-border pb-4">
                     <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
                          <SettingsIcon size={16} />
                        </div>
                        <h3 className="font-bold text-brand-text">پانێڵی جەژنی بنەڕەتی</h3>
                     </div>
                     <button 
                      onClick={() => setLocalSettings(prev => ({ ...prev, showAnnouncement: !prev.showAnnouncement }))}
                      className={`w-12 h-6 rounded-full transition-colors relative ${localSettings.showAnnouncement ? 'bg-brand-accent' : 'bg-brand-border'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${localSettings.showAnnouncement ? 'left-1' : 'left-7'}`} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ناوی بەش</label>
                      <input 
                        type="text"
                        value={localSettings.announcementTitle}
                        onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementTitle: e.target.value }))}
                        className="w-full bg-white border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ڕەنگ</label>
                       <div className="flex gap-2">
                          <input 
                            type="color"
                            value={localSettings.announcementColor || '#e11d48'}
                            onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementColor: e.target.value }))}
                            className="w-10 h-10 rounded border border-brand-border bg-transparent p-0 cursor-pointer"
                          />
                          <input 
                            type="text"
                            value={localSettings.announcementColor || '#e11d48'}
                            onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementColor: e.target.value }))}
                            className="flex-1 bg-white border border-brand-border rounded-lg px-3 py-2 text-xs font-mono font-bold focus:border-brand-accent outline-none"
                          />
                       </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">دەقی پانێڵ</label>
                    <textarea 
                      value={localSettings.announcementText}
                      onChange={(e) => setLocalSettings(prev => ({ ...prev, announcementText: e.target.value }))}
                      className="w-full bg-white border border-brand-border rounded-lg px-4 py-2 text-sm font-bold focus:border-brand-accent outline-none h-16 resize-none"
                    />
                  </div>
                </div>

                {/* Additional Panels */}
                {localSettings.panels?.map((panel) => (
                  <motion.div 
                    key={panel.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-white rounded-2xl border border-brand-border space-y-4 shadow-sm relative group/panel"
                  >
                    <button 
                      onClick={() => removePanel(panel.id)}
                      className="absolute left-4 top-4 p-2 text-brand-muted hover:text-red-600 opacity-0 group-hover/panel:opacity-100 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>

                    <div className="flex items-center justify-between border-b border-brand-border pb-4">
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: panel.color }}>
                            <SettingsIcon size={16} />
                          </div>
                          <div className="flex flex-col">
                            <h3 className="font-bold text-brand-text leading-none">{panel.title}</h3>
                            <span className="text-[9px] text-brand-muted uppercase font-bold mt-1">Tag: {panel.tag}</span>
                          </div>
                       </div>
                       <button 
                        onClick={() => updatePanel(panel.id, { isActive: !panel.isActive })}
                        className={`w-12 h-6 rounded-full transition-colors relative ${panel.isActive ? 'bg-brand-accent' : 'bg-brand-border'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${panel.isActive ? 'left-1' : 'left-7'}`} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ناوی پانێڵ</label>
                        <input 
                          type="text"
                          value={panel.title}
                          onChange={(e) => updatePanel(panel.id, { title: e.target.value })}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">ڕەنگ</label>
                         <div className="flex gap-2">
                            <input 
                              type="color"
                              value={panel.color}
                              onChange={(e) => updatePanel(panel.id, { color: e.target.value })}
                              className="w-10 h-10 rounded border border-brand-border bg-transparent p-0 cursor-pointer"
                            />
                            <input 
                              type="text"
                              value={panel.color}
                              onChange={(e) => updatePanel(panel.id, { color: e.target.value })}
                              className="flex-1 bg-brand-surface border border-brand-border rounded-lg px-3 py-2 text-xs font-mono font-bold focus:border-brand-accent outline-none"
                            />
                         </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">لینکی ئایکۆن</label>
                        <input 
                          type="url"
                          placeholder="https://..."
                          value={panel.iconUrl || ''}
                          onChange={(e) => updatePanel(panel.id, { iconUrl: e.target.value })}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-brand-muted uppercase mr-1">دەقی پانێڵ</label>
                        <input 
                          type="text"
                          value={panel.text}
                          onChange={(e) => updatePanel(panel.id, { text: e.target.value })}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg px-4 py-2.5 text-sm font-bold focus:border-brand-accent outline-none"
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}

                {(!localSettings.panels || localSettings.panels.length === 0) && (
                  <div className="py-8 text-center border-2 border-dashed border-brand-border rounded-2xl opacity-40">
                    <p className="text-xs font-bold uppercase tracking-widest">هیچ پانێڵێکی تر زیاد نەکراوە</p>
                  </div>
                )}

                <div className="flex gap-4 pt-4 pb-4">
                  <button 
                    onClick={() => setShowSettingsModal(false)}
                    className="flex-1 px-6 py-4 rounded-xl text-xs font-bold uppercase border border-brand-border hover:bg-brand-surface transition-all"
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button 
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="flex-2 px-6 py-4 bg-brand-accent text-white rounded-xl font-bold text-xs uppercase shadow-lg shadow-amber-900/20 disabled:opacity-50"
                  >
                    {isSavingSettings ? 'خەریکی پاشەکەوتە...' : 'پاشەکەوتکردنی هەموو ڕێکخستنەکان'}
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
