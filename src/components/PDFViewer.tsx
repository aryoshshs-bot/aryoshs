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
  FileText
} from 'lucide-react';
import { motion } from 'motion/react';
import { PDFMetadata } from '../types';
import { packageService } from '../lib/packageService';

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

  useEffect(() => {
    if (pdf && pdf.id) {
      packageService.incrementViews(pdf.id).catch((err) => {
        console.error('Error incrementing views:', err);
      });
    }
  }, [pdf?.id]);

  const isExternal = !url.includes('firebasestorage.googleapis.com');
  
  // Transform Google Drive links for embedding
  const displayUrl = React.useMemo(() => {
    if (url.includes('drive.google.com')) {
      return url.replace(/\/view(\?.*)?$/, '/preview')
                .replace(/\/edit(\?.*)?$/, '/preview');
    }
    return url;
  }, [url]);

  function onDocumentLoadSuccess(pdfProxy: any) {
    setNumPages(pdfProxy.numPages);
    setIsLoading(false);
  }

  const changeScale = (delta: number) => {
    setScale(prevScale => {
        const next = prevScale + delta;
        return Math.max(0.5, Math.min(3, next));
    });
  };

  return (
    <div className="flex flex-col h-full bg-brand-bg text-brand-text font-sans selection:bg-[#D4AF37] selection:text-black relative">
      {/* Header/Controls */}
      <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-[#D4AF37]/30 bg-[#122E1F] text-white shrink-0 z-10 shadow-lg">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="p-2 bg-[#1B402B] text-[#D4AF37] rounded-lg hidden lg:block border border-[#D4AF37]/30">
            <FileText size={20} />
          </div>
          <div className="flex flex-col text-right">
            <h2 className="text-xs md:text-sm font-sans font-extrabold tracking-tight truncate max-w-[150px] sm:max-w-xs md:max-w-md text-[#F5DF97]">
              {title}
            </h2>
            {numPages && !isExternal && (
              <span className="text-[8px] md:text-[9px] font-sans text-emerald-100/70 uppercase tracking-normal font-bold">
                پەڕە {numPages}
              </span>
            )}
            {isExternal && (
               <span className="text-[8px] md:text-[9px] font-sans text-emerald-100/70 uppercase tracking-normal font-bold">بەستەری دەرەکی (External Link)</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          {/* Zoom Controls (Only show for native PDFs) */}
          {!isExternal && (
            <div className="hidden sm:flex items-center bg-[#1B402B] rounded-lg border border-[#D4AF37]/30 h-9 shadow-sm text-white" dir="ltr">
              <button 
                onClick={() => changeScale(-0.2)} 
                className="px-2.5 h-full hover:bg-[#D4AF37]/20 transition-colors border-r border-[#D4AF37]/30 text-[#D4AF37]"
              >
                <ZoomOut size={16} />
              </button>
              <div className="px-3 text-[10px] font-mono min-w-[5ch] text-center text-[#F5DF97] font-bold">
                {Math.round(scale * 100)}%
              </div>
              <button 
                onClick={() => changeScale(0.2)} 
                className="px-2.5 h-full hover:bg-[#D4AF37]/20 transition-colors border-l border-[#D4AF37]/30 text-[#D4AF37]"
              >
                <ZoomIn size={16} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 md:gap-3">
            <a 
              href={url} 
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 flex items-center justify-center hover:bg-[#D4AF37]/20 rounded-lg border border-[#D4AF37]/30 text-[#D4AF37] transition-colors hidden lg:flex shadow-sm"
              title="کردنەوەی بەستەر"
            >
              {isExternal ? <Maximize size={16} className="text-[#D4AF37]" /> : <Download size={16} className="text-[#D4AF37]" />}
            </a>
            {onClose && (
              <button 
                onClick={onClose}
                className="h-8 md:h-9 px-4 md:px-6 bg-[#1B402B] hover:bg-[#235037] text-white border border-[#D4AF37]/40 text-[11px] font-extrabold uppercase tracking-wide rounded-lg transition-all shadow-md active:scale-95 cursor-pointer"
              >
                داخستن
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Viewer Area */}
      <div className="flex-1 overflow-auto bg-[#F4F7F5] flex justify-center scrollbar-hide relative">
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
    </div>
  );
}
