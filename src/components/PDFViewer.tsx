/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Minimize,
  Download,
  Loader2,
  FileText,
  Calculator,
  X,
  HelpCircle,
  Sparkles,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata } from '../types';

// Set up the worker for PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  url: string;
  title: string;
  onClose?: () => void;
  pdf?: PDFMetadata;
}

export default function PDFViewer({ url, title, onClose, pdf }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.0);
  const [isLoading, setIsLoading] = useState(true);

  // Smart price extraction states
  const [pdfText, setPdfText] = useState('');
  const [extractedAdultPrice, setExtractedAdultPrice] = useState<number | null>(null);
  const [extractedChildPrice, setExtractedChildPrice] = useState<number | null>(null);
  const [extractedCurrency, setExtractedCurrency] = useState('$');
  const [isExtractingPrices, setIsExtractingPrices] = useState(false);
  const [isGeminiExtracted, setIsGeminiExtracted] = useState(false);

  // Interactive Calculator states
  const [showCalculator, setShowCalculator] = useState(false);
  const [adultsCount, setAdultsCount] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [customAdultPrice, setCustomAdultPrice] = useState<number | null>(null);
  const [customChildPrice, setCustomChildPrice] = useState<number | null>(null);

  // Sync pricing state when prop changes or extraction succeeds
  useEffect(() => {
    if (pdf?.adultPrice !== undefined && pdf?.adultPrice !== null) {
      setCustomAdultPrice(pdf.adultPrice);
    } else if (extractedAdultPrice !== null) {
      setCustomAdultPrice(extractedAdultPrice);
    } else {
      setCustomAdultPrice(0);
    }
  }, [pdf?.adultPrice, extractedAdultPrice]);

  useEffect(() => {
    if (pdf?.childPrice !== undefined && pdf?.childPrice !== null) {
      setCustomChildPrice(pdf.childPrice);
    } else if (extractedChildPrice !== null) {
      setCustomChildPrice(extractedChildPrice);
    } else {
      setCustomChildPrice(0);
    }
  }, [pdf?.childPrice, extractedChildPrice]);

  // Proactively run Gemini extraction on the URL if we do not have prices in the database
  useEffect(() => {
    let active = true;

    const autoExtract = async () => {
      if (!url || !pdf) return;
      if (pdf.adultPrice !== undefined && pdf.adultPrice !== null && pdf.adultPrice > 0) {
        // Price already exists in metadata, no need to run backend extractor
        return;
      }

      setIsExtractingPrices(true);
      setIsGeminiExtracted(false);

      try {
        console.log("PDFViewer: Proactively fetching price using native Gemini PDF API...");
        const res = await fetch('/api/gemini/extract-prices-from-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url, title: title }),
        });

        if (!active) return;

        if (res.ok) {
          const data = await res.json();
          if (data.adultPrice !== undefined && data.adultPrice !== null) {
            setExtractedAdultPrice(data.adultPrice);
            setCustomAdultPrice(data.adultPrice);

            if (data.childPrice !== undefined && data.childPrice !== null) {
              setExtractedChildPrice(data.childPrice);
              setCustomChildPrice(data.childPrice);
            } else {
              setExtractedChildPrice(null);
              setCustomChildPrice(null);
            }

            if (data.currency) {
              // Normalize currency for dropdown stability
              if (data.currency.includes('$') || data.currency.toLowerCase().includes('usd')) {
                setExtractedCurrency('$');
              } else if (data.currency.includes('د.ع') || data.currency.toLowerCase().includes('iqd') || data.currency.includes('دینار')) {
                setExtractedCurrency('د.ع');
              } else {
                setExtractedCurrency(data.currency);
              }
            }
            
            setIsGeminiExtracted(true);
            setIsExtractingPrices(false);

            // Save extracted price back to Firestore permanently
            try {
              const { packageService } = await import('../lib/packageService');
              const updatedPdf: PDFMetadata = {
                ...pdf,
                adultPrice: data.adultPrice,
                childPrice: data.childPrice !== undefined && data.childPrice !== null ? data.childPrice : undefined,
                currency: data.currency && (data.currency.includes('$') || data.currency.toLowerCase().includes('usd')) ? '$' : (data.currency && (data.currency.includes('د.ع') || data.currency.toLowerCase().includes('iqd')) ? 'د.ع' : data.currency || pdf.currency || '$')
              };
              await packageService.addPackage(updatedPdf);
              console.log("PDFViewer: Permanently saved extracted price to Firestore:", updatedPdf);
            } catch (fsErr) {
              console.error("PDFViewer: Failed to save extracted price to Firestore:", fsErr);
            }
          }
        }
      } catch (err) {
        console.error("PDFViewer: Failed proactive extraction:", err);
      } finally {
        if (active) {
          setIsExtractingPrices(false);
        }
      }
    };

    autoExtract();

    return () => {
      active = false;
    };
  }, [url, title, pdf]);

  const currency = pdf?.currency || extractedCurrency;

  function convertArabicKurdishNumbers(str: string): string {
    const persianKurdishDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
    const arabicDigits = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
    let result = str;
    for (let i = 0; i < 10; i++) {
      result = result.replace(persianKurdishDigits[i], String(i))
                    .replace(arabicDigits[i], String(i));
    }
    return result;
  }

  const parseAndSetPrices = (text: string) => {
    const normalizedText = convertArabicKurdishNumbers(text).toLowerCase();
    const candidates: { value: number; currency: string; type: 'adult' | 'child' | 'unknown'; index: number }[] = [];
    
    const dollarRegex1 = /(\d[\d,]*\s*)\$/g;
    const dollarRegex2 = /\$(\s*\d[\d,]*)/g;
    const dollarKurdishRegex = /(\d[\d,]*)\s*(دۆلار|dollar|usd)/g;
    const dinarKurdishRegex = /(\d[\d,]*)\s*(دینار|iqd|د\.ع)/g;
    
    const cleanNumber = (s: string) => Number(s.replace(/,/g, '').trim());

    let match;
    
    while ((match = dollarRegex1.exec(normalizedText)) !== null) {
      const val = cleanNumber(match[1]);
      if (val >= 10 && val <= 5000) {
        candidates.push({ value: val, currency: '$', type: 'unknown', index: match.index });
      }
    }
    while ((match = dollarRegex2.exec(normalizedText)) !== null) {
      const val = cleanNumber(match[1]);
      if (val >= 10 && val <= 5000) {
        candidates.push({ value: val, currency: '$', type: 'unknown', index: match.index });
      }
    }
    while ((match = dollarKurdishRegex.exec(normalizedText)) !== null) {
      const val = cleanNumber(match[1]);
      if (val >= 10 && val <= 5000) {
        candidates.push({ value: val, currency: '$', type: 'unknown', index: match.index });
      }
    }
    while ((match = dinarKurdishRegex.exec(normalizedText)) !== null) {
      const val = cleanNumber(match[1]);
      if (val >= 1000 && val <= 10000000) {
        candidates.push({ value: val, currency: 'د.ع', type: 'unknown', index: match.index });
      }
    }

    if (candidates.length === 0) return;

    candidates.forEach(cand => {
      const start = Math.max(0, cand.index - 60);
      const end = Math.min(normalizedText.length, cand.index + 60);
      const context = normalizedText.substring(start, end);
      
      if (context.includes('منداڵ') || context.includes('بچوک') || context.includes('child') || context.includes('kid')) {
        cand.type = 'child';
      } else if (context.includes('کەس') || context.includes('گەورە') || context.includes('adult') || context.includes('person')) {
        cand.type = 'adult';
      }
    });

    const adultCands = candidates.filter(c => c.type === 'adult');
    const childCands = candidates.filter(c => c.type === 'child');
    const unknownCands = candidates.filter(c => c.type === 'unknown');

    let finalAdult: number | null = null;
    let finalChild: number | null = null;
    let finalCurr = '$';

    if (adultCands.length > 0) {
      finalAdult = adultCands[0].value;
      finalCurr = adultCands[0].currency;
    } else if (unknownCands.length > 0) {
      const dollarCands = unknownCands.filter(c => c.currency === '$');
      if (dollarCands.length > 0) {
        finalAdult = dollarCands[0].value;
        finalCurr = '$';
      } else {
        finalAdult = unknownCands[0].value;
        finalCurr = unknownCands[0].currency;
      }
    }

    if (childCands.length > 0) {
      finalChild = childCands[0].value;
    } else {
      if (finalAdult) {
        finalChild = Math.round(finalAdult / 2);
      }
    }

    if (finalAdult) setExtractedAdultPrice(finalAdult);
    if (finalChild) setExtractedChildPrice(finalChild);
    setExtractedCurrency(finalCurr);
  };

  const extractText = async (pdfProxy: any) => {
    if (isGeminiExtracted || (pdf?.adultPrice !== undefined && pdf?.adultPrice !== null && pdf.adultPrice > 0)) {
      return;
    }
    try {
      setIsExtractingPrices(true);
      setIsGeminiExtracted(false);
      let fullText = '';
      const maxPages = Math.min(pdfProxy.numPages, 5);
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdfProxy.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + ' \n';
      }
      setPdfText(fullText);

      // Attempt server-side Gemini price extraction
      try {
        const res = await fetch('/api/gemini/extract-prices', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: fullText,
            title: title,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.adultPrice !== undefined && data.adultPrice !== null) {
            setExtractedAdultPrice(data.adultPrice);
            if (data.childPrice !== undefined && data.childPrice !== null) {
              setExtractedChildPrice(data.childPrice);
            } else {
              setExtractedChildPrice(null);
            }
            if (data.currency) {
              setExtractedCurrency(data.currency);
            }
            setIsGeminiExtracted(true);
            setIsExtractingPrices(false);
            return; // Successfully extracted via Gemini!
          }
        }
      } catch (geminiError) {
        console.error('Failed to extract pricing via Gemini endpoint:', geminiError);
      }

      // Fallback: local regex-based parsing
      parseAndSetPrices(fullText);
    } catch (e) {
      console.error('Failed to extract text from PDF:', e);
    } finally {
      setIsExtractingPrices(false);
    }
  };

  function onDocumentLoadSuccess(pdfProxy: any) {
    setNumPages(pdfProxy.numPages);
    setIsLoading(false);
    extractText(pdfProxy);
  }

  const changeScale = (delta: number) => {
    setScale(prevScale => {
        const next = prevScale + delta;
        return Math.max(0.5, Math.min(3, next));
    });
  };

  const isExternal = !url.includes('firebasestorage.googleapis.com');
  
  // Transform Google Drive links for embedding
  const displayUrl = React.useMemo(() => {
    if (url.includes('drive.google.com')) {
      return url.replace(/\/view(\?.*)?$/, '/preview')
                .replace(/\/edit(\?.*)?$/, '/preview');
    }
    return url;
  }, [url]);

  return (
    <div className="flex flex-col h-full bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white">
      {/* Header/Controls */}
      <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-brand-border bg-white shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="p-2 bg-brand-accent/10 text-brand-accent rounded hidden lg:block border border-brand-accent/10">
            <FileText size={20} />
          </div>
          <div className="flex flex-col">
            <h2 className="text-xs md:text-sm font-sans font-bold tracking-tight truncate max-w-[150px] sm:max-w-xs md:max-w-md text-brand-text uppercase">
              {title}
            </h2>
            {numPages && !isExternal && (
              <span className="text-[8px] md:text-[9px] font-sans opacity-40 uppercase tracking-normal font-bold">
                پەڕە {numPages}
              </span>
            )}
            {isExternal && (
               <span className="text-[8px] md:text-[9px] font-sans opacity-40 uppercase tracking-normal font-bold">بەستەری دەرەکی (External Link)</span>
            )}
          </div>

          {/* Pricing indicator badge in the header layout */}
          <div className="hidden sm:block">
            {(pdf?.adultPrice !== undefined || extractedAdultPrice !== null || isExtractingPrices) && (
              <div>
                {isExtractingPrices ? (
                  <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20 flex items-center gap-1.5 animate-pulse">
                    <Loader2 size={10} className="animate-spin text-amber-500" />
                    شیکردنەوەی بەهای نرخ...
                  </span>
                ) : (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm">
                    {!pdf?.adultPrice && extractedAdultPrice !== null && <Sparkles size={11} className="text-amber-500 animate-[pulse_1.5s_infinite]" />}
                    <span>گەورە:</span>
                    <span className="font-mono text-emerald-700 tracking-tight">{pdf?.adultPrice ?? extractedAdultPrice}{pdf?.currency ?? extractedCurrency}</span>
                    {((pdf?.childPrice !== undefined && pdf?.childPrice !== null) || extractedChildPrice !== null) && (
                      <>
                        <span className="text-emerald-300">|</span>
                        <span>منداڵ:</span>
                        <span className="font-mono text-emerald-700 tracking-tight">{pdf?.childPrice ?? extractedChildPrice}{pdf?.currency ?? extractedCurrency}</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-5">
          {/* Zoom Controls (Only show for native PDFs) */}
          {!isExternal && (
            <div className="hidden sm:flex items-center bg-brand-surface rounded border border-brand-border h-9 shadow-sm" dir="ltr">
              <button 
                onClick={() => changeScale(-0.2)} 
                className="px-2.5 h-full hover:bg-black/5 transition-colors border-r border-brand-border"
              >
                <ZoomOut size={16} />
              </button>
              <div className="px-3 text-[10px] font-mono min-w-[5ch] text-center opacity-60 font-bold">
                {Math.round(scale * 100)}%
              </div>
              <button 
                onClick={() => changeScale(0.2)} 
                className="px-2.5 h-full hover:bg-black/5 transition-colors border-l border-brand-border"
              >
                <ZoomIn size={16} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-3">
            {/* Calculator (ژمێریار) trigger */}
            <button
              onClick={() => setShowCalculator(true)}
              className="h-8 md:h-9 px-4 gap-2 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white rounded font-sans font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer"
              title="ژمێریار"
            >
              <Calculator size={15} />
              <span>ژمێریار</span>
            </button>

            <a 
              href={url} 
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 flex items-center justify-center hover:bg-black/5 rounded border border-brand-border transition-colors hidden lg:flex shadow-sm"
              title="کردنەوەی بەستەر"
            >
              {isExternal ? <Maximize size={16} className="opacity-60 text-brand-text" /> : <Download size={16} className="opacity-60 text-brand-text" />}
            </a>
            {onClose && (
              <button 
                onClick={onClose}
                className="h-8 md:h-9 px-4 md:px-6 bg-brand-accent hover:bg-brand-accent-hover text-white text-[10px] font-bold uppercase tracking-widest rounded transition-all shadow-lg shadow-amber-900/10 active:scale-95"
              >
                داخستن
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Viewer Area */}
      <div className="flex-1 overflow-auto bg-slate-100 flex justify-center scrollbar-hide relative">
        {isExternal ? (
          <iframe 
            src={displayUrl}
            className="w-full h-full border-none"
            allow="autoplay"
            title={title}
          />
        ) : (
          <div className="p-2 md:p-12">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4 md:gap-8 max-w-full"
            >
              <Document
                file={url}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={
                  <div className="flex flex-col items-center justify-center py-20 md:py-40 px-6 md:px-20 gap-6 bg-white rounded-2xl shadow-2xl border border-brand-border">
                    <div className="relative">
                      <div className="w-10 h-10 md:w-12 md:h-12 border-2 border-brand-accent/20 rounded-full animate-[spin_3s_linear_infinite]" />
                      <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-2 h-2 bg-brand-accent rounded-full animate-pulse" />
                      </div>
                    </div>
                    <span className="text-[10px] font-sans uppercase tracking-normal opacity-30 font-bold">وەرگرتنەوەی ئەرشیف</span>
                  </div>
                }
              >
                {Array.from({ length: numPages || 0 }, (_, index) => (
                  <div key={`page_${index + 1}`} className="shadow-2xl border border-brand-border mb-2 md:mb-8 last:mb-0 max-w-full overflow-hidden">
                    <Page 
                      pageNumber={index + 1} 
                      scale={scale} 
                      width={window.innerWidth < 768 ? window.innerWidth - 32 : undefined}
                      renderAnnotationLayer={true}
                      renderTextLayer={true}
                      className="bg-white rounded-sm"
                    />
                  </div>
                ))}
              </Document>
            </motion.div>
          </div>
        )}
      </div>

      {/* Mobile Footer (Zoom Only - only for native PDFs) */}
      {!isExternal && (
        <div className="md:hidden flex items-center justify-center px-6 py-4 border-t border-brand-border bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-4 w-full justify-center">
              <div className="flex items-center bg-brand-surface rounded-lg border border-brand-border h-11 shadow-sm px-1">
                <button 
                  onClick={() => changeScale(-0.2)} 
                  className="p-2 hover:bg-black/5 transition-colors border-l border-brand-border"
                >
                  <ZoomOut size={18} className="text-brand-text" />
                </button>
                <div className="px-3 text-xs font-sans min-w-[5ch] text-center opacity-80 font-bold">
                  {Math.round(scale * 100)}%
                </div>
                <button 
                  onClick={() => changeScale(0.2)} 
                  className="p-2 hover:bg-black/5 transition-colors border-r border-brand-border"
                >
                  <ZoomIn size={18} className="text-brand-text" />
                </button>
              </div>
          </div>
        </div>
      )}

      {/* Sliding Calculator Drawer */}
      <AnimatePresence>
        {showCalculator && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCalculator(false)}
              className="fixed inset-0 bg-black z-[110] cursor-pointer"
            />
            
            {/* Drawer */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white border-l border-brand-border z-[120] flex flex-col shadow-2xl text-right"
              dir="rtl"
            >
              {/* Header */}
              <div className="p-5 border-b border-brand-border flex items-center justify-between bg-brand-surface shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg">
                    <Calculator size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-brand-text">ژمێریاری نرخەکان</h3>
                    <p className="text-[10px] text-brand-muted uppercase font-bold tracking-normal opacity-60">حسابکردنی بودجەی گەشت</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowCalculator(false)}
                  className="p-1.5 hover:bg-black/5 rounded-full transition-colors text-brand-text cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-brand-text uppercase mb-2">١. ڕێکخستنی نرخە بنەڕەتییەکان</h4>
                  <p className="text-[10px] text-brand-muted leading-relaxed font-semibold mb-4">
                    لێرەدا دەتوانیت نرخەکان بگۆڕیت یان پشت بەو نرخە ببەستیت کە بە ئۆتۆماتیکی لەم پاکێجەوە دۆزراوەتەوە.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-brand-muted mr-1">نرخی گەورە</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={customAdultPrice ?? ''}
                          onChange={(e) => setCustomAdultPrice(e.target.value ? Number(e.target.value) : 0)}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-brand-text focus:outline-none focus:border-emerald-600 transition-colors"
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-brand-muted">{currency}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-brand-muted mr-1">نرخی منداڵ</label>
                      <div className="relative">
                        <input 
                          type="number"
                          value={customChildPrice ?? ''}
                          onChange={(e) => setCustomChildPrice(e.target.value ? Number(e.target.value) : 0)}
                          className="w-full bg-brand-surface border border-brand-border rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-brand-text focus:outline-none focus:border-emerald-600 transition-colors"
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-brand-muted">{currency}</span>
                      </div>
                    </div>
                  </div>

                  {/* Auto Extraction Indicator */}
                  {pdf?.adultPrice !== undefined && pdf?.adultPrice !== null && (
                    <div className="mt-3 flex items-center gap-1.5 text-brand-accent bg-brand-surface px-3 py-2 rounded-lg border border-brand-accent/20 text-[10px] font-bold">
                      <Check size={12} className="shrink-0 text-brand-accent" />
                      <span>ئەم نرخە ئامادەکراوە لەلایەن بەڕێوبەرەوە.</span>
                    </div>
                  )}

                  {pdf?.adultPrice === undefined && isGeminiExtracted && extractedAdultPrice !== null && (
                    <div className="mt-3 flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-100 text-[10px] font-bold">
                      <Sparkles size={12} className="shrink-0 text-emerald-600" />
                      <span>ئەم نرخە بە هاوکاری ژیری دەستکردی Gemini لە دەقی پاکێجەکەوە خوێندرایەوە!</span>
                    </div>
                  )}

                  {pdf?.adultPrice === undefined && !isGeminiExtracted && extractedAdultPrice !== null && (
                    <div className="mt-3 flex items-center gap-1.5 text-teal-700 bg-teal-50 px-3 py-2 rounded-lg border border-teal-100 text-[10px] font-bold">
                      <Check size={12} className="shrink-0 text-teal-600" />
                      <span>ئەم نرخە بە شێوەی ئۆتۆماتیکی لە فایلەکەوە خوێندرایەوە (سیستەمی ناوخۆ).</span>
                    </div>
                  )}

                  {pdf?.adultPrice === undefined && extractedAdultPrice === null && !isExtractingPrices && (
                    <div className="mt-3 flex items-center gap-1.5 text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100 text-[10px] font-semibold">
                      <HelpCircle size={12} className="shrink-0" />
                      <span>نرخی بنەڕەتی لە دەقی فایلەکە نەدۆزرایەوە، دەتوانیت نرخەکە دەستکاری بکەیت.</span>
                    </div>
                  )}

                  {isExtractingPrices && (
                    <div className="mt-3 flex items-center gap-1.5 text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg border border-indigo-100 text-[10px] font-semibold font-sans animate-pulse">
                      <Loader2 size={12} className="animate-spin shrink-0" />
                      <span>خەریکی شیکردنەوە و خوێندنەوەی دەقی فایلەکەین بە دۆستی ھەمیشەییت Gemini AI...</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-brand-border pt-5">
                  <h4 className="text-xs font-bold text-brand-text uppercase mb-4">٢. دیاریکردنی گەشتیارەکان</h4>
                  
                  <div className="space-y-4">
                    {/* Adults Counter */}
                    <div className="flex items-center justify-between p-3.5 bg-brand-surface rounded-xl border border-brand-border">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-brand-text">کەسانی گەورە</span>
                        <span className="text-[9px] text-brand-muted font-semibold">تەمەن سەروو ١٢ ساڵ</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setAdultsCount(prev => Math.max(1, prev - 1))}
                          className="w-8 h-8 rounded-full border border-brand-border bg-white flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all font-bold text-lg cursor-pointer"
                        >
                          -
                        </button>
                        <span className="text-sm font-black w-6 text-center">{adultsCount}</span>
                        <button 
                          onClick={() => setAdultsCount(prev => prev + 1)}
                          className="w-8 h-8 rounded-full border border-brand-border bg-white flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all font-bold text-lg cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Children Counter */}
                    <div className="flex items-center justify-between p-3.5 bg-brand-surface rounded-xl border border-brand-border">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-brand-text">منداڵەکان</span>
                        <span className="text-[9px] text-brand-muted font-semibold">تەمەن خوار ١٢ ساڵ</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setChildrenCount(prev => Math.max(0, prev - 1))}
                          className="w-8 h-8 rounded-full border border-brand-border bg-white flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all font-bold text-lg cursor-pointer"
                        >
                          -
                        </button>
                        <span className="text-sm font-black w-6 text-center">{childrenCount}</span>
                        <button 
                          onClick={() => setChildrenCount(prev => prev + 1)}
                          className="w-8 h-8 rounded-full border border-brand-border bg-white flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all font-bold text-lg cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calculation Breakdown Result Box */}
                <div className="p-5 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 hover:from-emerald-500/15 transition-all rounded-2xl border border-emerald-500/20 shadow-xl shadow-emerald-950/5 relative overflow-hidden">
                  <div className="absolute top-0 left-0 bg-emerald-500 text-white font-mono text-[8px] px-2 py-0.5 rounded-br uppercase tracking-widest font-black">
                    کۆتا حیساب
                  </div>
                  
                  <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-800 mb-4 font-sans text-center">کورتەی نرخەکان</h4>
                  
                  <div className="space-y-2 text-xs font-bold text-emerald-900 leading-normal">
                    <div className="flex justify-between items-center bg-white/50 px-2.5 py-1.5 rounded border border-emerald-500/5">
                      <span className="opacity-60">گەورەکان ({adultsCount} کەس)</span>
                      <span>{adultsCount} × {customAdultPrice ?? 0} {currency}</span>
                    </div>
                    {childrenCount > 0 && (
                      <div className="flex justify-between items-center bg-white/50 px-2.5 py-1.5 rounded border border-emerald-500/5">
                        <span className="opacity-60">منداڵەکان ({childrenCount} کەس)</span>
                        <span>{childrenCount} × {customChildPrice ?? 0} {currency}</span>
                      </div>
                    )}
                    
                    <div className="border-t border-emerald-500/20 my-3 pt-3 flex justify-between items-end">
                      <span className="text-[11px] uppercase tracking-normal opacity-55 font-black text-emerald-800">کۆی گشتی تێچوو</span>
                      <span className="text-2xl font-black text-emerald-600 font-sans tracking-tight">
                        {(adultsCount * (customAdultPrice ?? 0) + childrenCount * (customChildPrice ?? 0)).toLocaleString()} {currency}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-5 border-t border-brand-border bg-brand-surface shrink-0">
                <button 
                  onClick={() => setShowCalculator(false)}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg shadow-emerald-900/15 active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check size={14} /> تەواو (داخستن)
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
