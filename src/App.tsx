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
import { packageService } from './lib/packageService';
import { auth, db } from './lib/firebase';
import { doc, getDocFromServer } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';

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
  const [pdfs, setPdfs] = useState<PDFMetadata[]>([]);
  const [viewingPdf, setViewingPdf] = useState<PDFMetadata | null>(null);

  // Auth Listener - Simplified for local password sessions
  useEffect(() => {
    // If we want to persist the "admin" mode across refreshes in this session
    const savedMode = sessionStorage.getItem('app_mode');
    if (savedMode === 'admin_dashboard') {
      setMode('admin_dashboard');
    }
  }, []);

  // Validate Connection to Firestore (As per instructions)
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  // Sync with Firebase for persistence
  useEffect(() => {
    const unsubscribe = packageService.subscribeToPackages((updatedPackages) => {
      setPdfs(updatedPackages);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = () => {
    setMode('admin_dashboard');
    sessionStorage.setItem('app_mode', 'admin_dashboard');
  };

  const handleLogout = async () => {
    setMode('public');
    sessionStorage.removeItem('app_mode');
  };

  const handleUpload = (newPdf: PDFMetadata) => {
    // metadata is now handled by the service in AdminPortal
  };

  const handleDelete = (id: string) => {
    const pkg = pdfs.find(p => p.id === id);
    if (pkg) {
      packageService.deletePackage(pkg);
    }
  };

  return (
    <div className="min-h-screen relative selection:bg-brand-accent selection:text-white" dir="rtl">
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
              className="fixed top-8 right-8 z-50 p-2.5 bg-brand-accent text-white rounded hover:scale-105 active:scale-95 transition-all font-mono text-[9px] uppercase tracking-widest flex items-center gap-2 border border-brand-accent shadow-lg shadow-amber-900/20"
            >
              <X size={14} /> داخستن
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
