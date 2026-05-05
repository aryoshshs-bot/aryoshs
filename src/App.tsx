/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useParams, Navigate } from 'react-router-dom';
import { PDFMetadata } from './types';
import PublicGallery from './components/PublicGallery';
import AdminPortal from './components/AdminPortal';
import LoginCard from './components/LoginCard';
import PDFViewer from './components/PDFViewer';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { packageService } from './lib/packageService';

function PackageRouter({ pdfs }: { pdfs: PDFMetadata[] }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pdf = pdfs.find(p => p.id === id);

  if (!pdf) return <Navigate to="/" />;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="fixed inset-0 z-[100] bg-black"
    >
      <PDFViewer 
        url={pdf.url} 
        title={pdf.title} 
        onClose={() => navigate('/')} 
      />
    </motion.div>
  );
}

function MainContent() {
  const [pdfs, setPdfs] = useState<PDFMetadata[]>([]);
  const navigate = useNavigate();
  const [isAdminMode, setIsAdminMode] = useState(false);

  useEffect(() => {
    const savedMode = sessionStorage.getItem('app_mode');
    if (savedMode === 'admin_dashboard') {
      setIsAdminMode(true);
    }
  }, []);

  const fetchPackages = async () => {
    try {
      const data = await packageService.getPackages();
      setPdfs(data);
    } catch (error) {
      console.error('Failed to fetch packages:', error);
    }
  };

  useEffect(() => {
    fetchPackages();
    // Poll every 10 seconds for updates since we moved away from Firestore snapshots
    const interval = setInterval(fetchPackages, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = () => {
    setIsAdminMode(true);
    sessionStorage.setItem('app_mode', 'admin_dashboard');
    navigate('/admin');
  };

  const handleLogout = () => {
    setIsAdminMode(false);
    sessionStorage.removeItem('app_mode');
    navigate('/');
  };

  const handleDelete = async (id: string) => {
    const pkg = pdfs.find(p => p.id === id);
    if (pkg) {
      try {
        await packageService.deletePackage(pkg);
        await fetchPackages();
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
  };

  const handlePackageAdded = () => {
    fetchPackages();
  };

  return (
    <div className="min-h-screen relative selection:bg-brand-accent selection:text-white" dir="rtl">
      <Routes>
        <Route path="/" element={
          <PublicGallery 
            pdfList={pdfs} 
            onView={(pdf) => navigate(`/package/${pdf.id}`)} 
            onAdminClick={() => navigate('/login')} 
          />
        } />
        
        <Route path="/package/:id" element={
          <>
            <PublicGallery 
              pdfList={pdfs} 
              onView={(pdf) => navigate(`/package/${pdf.id}`)} 
              onAdminClick={() => navigate('/login')} 
            />
            <PackageRouter pdfs={pdfs} />
          </>
        } />

        <Route path="/login" element={
          <div className="relative">
            <button 
              onClick={() => navigate('/')}
              className="fixed top-8 right-8 z-50 p-2.5 bg-brand-accent text-white rounded hover:scale-105 active:scale-95 transition-all font-mono text-[9px] uppercase tracking-widest flex items-center gap-2 border border-brand-accent shadow-lg shadow-amber-900/20"
            >
              <X size={14} /> داخستن
            </button>
            <LoginCard onLogin={handleLogin} />
          </div>
        } />

        <Route path="/admin" element={
          isAdminMode ? (
            <AdminPortal 
              pdfList={pdfs} 
              onLogout={handleLogout} 
              onUpload={handlePackageAdded}
              onDelete={handleDelete}
              onView={(pdf) => navigate(`/package/${pdf.id}`)}
            />
          ) : (
            <Navigate to="/login" />
          )
        } />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MainContent />
    </BrowserRouter>
  );
}
