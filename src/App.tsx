/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { PDFMetadata, User } from './types';
import PublicGallery from './components/PublicGallery';
import AdminPortal from './components/AdminPortal';
import LoginCard from './components/LoginCard';
import PDFViewer from './components/PDFViewer';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

// Initial Mock Data
const INITIAL_PDFS: PDFMetadata[] = [
  {
    id: 'doc-001',
    title: 'European Grand Tour - 14 Days Itinerary',
    url: 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    uploadDate: 1714819200000,
    size: 1024 * 450,
    authorId: 'admin'
  },
  {
    id: 'doc-002',
    title: 'Safari Expedition - Tanzania Package',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: 1714732800000,
    size: 1024 * 12,
    authorId: 'admin'
  }
];

type AppMode = 'public' | 'admin_login' | 'admin_dashboard';

export default function App() {
  const [mode, setMode] = useState<AppMode>('public');
  const [pdfs, setPdfs] = useState<PDFMetadata[]>(() => {
    const saved = localStorage.getItem('coach_travel_assets');
    return saved ? JSON.parse(saved) : INITIAL_PDFS;
  });
  const [viewingPdf, setViewingPdf] = useState<PDFMetadata | null>(null);

  // Sync with localStorage for persistence (until Firebase is ready)
  useEffect(() => {
    try {
      localStorage.setItem('coach_travel_assets', JSON.stringify(pdfs));
    } catch (err) {
      console.error('Storage limit reached:', err);
      // We don't want to alert every time, but maybe once
      if (pdfs.length > INITIAL_PDFS.length) {
        console.warn('Could not save latest changes to browser storage. Try using smaller PDF files.');
      }
    }
  }, [pdfs]);

  const handleLogin = (password: string) => {
    if (password === 'coachtravel@PACKAGES') {
      setMode('admin_dashboard');
    } else {
      alert('Invalid security token. Access denied.');
    }
  };

  const handleLogout = () => {
    setMode('public');
  };

  const handleUpload = (newPdf: PDFMetadata) => {
    setPdfs(prev => [newPdf, ...prev]);
  };

  const handleDelete = (id: string) => {
    setPdfs(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen relative selection:bg-brand-accent selection:text-white">
      {/* Dynamic Content */}
      <AnimatePresence mode="wait">
        {mode === 'public' && (
          <motion.div 
            key="public"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <PublicGallery 
              pdfList={pdfs} 
              onView={setViewingPdf} 
              onAdminClick={() => setMode('admin_login')} 
            />
          </motion.div>
        )}

        {mode === 'admin_login' && (
          <motion.div 
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative"
          >
            <button 
              onClick={() => setMode('public')}
              className="fixed top-8 left-8 z-50 p-2.5 bg-brand-accent text-white rounded hover:scale-105 active:scale-95 transition-all font-mono text-[9px] uppercase tracking-widest flex items-center gap-2 border border-brand-accent shadow-lg shadow-amber-900/20"
            >
              <X size={14} /> Close Vault
            </button>
            <LoginCard onLogin={handleLogin} />
          </motion.div>
        )}

        {mode === 'admin_dashboard' && (
          <motion.div 
            key="admin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <AdminPortal 
              pdfList={pdfs} 
              onLogout={handleLogout} 
              onUpload={handleUpload}
              onDelete={handleDelete}
              onView={setViewingPdf}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Viewer Modal */}
      <AnimatePresence>
        {viewingPdf && (
          <motion.div 
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="fixed inset-0 z-[100] bg-black"
          >
            <PDFViewer 
              url={viewingPdf.url} 
              title={viewingPdf.title} 
              onClose={() => setViewingPdf(null)} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
