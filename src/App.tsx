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
import { PDFMetadata, AppSettings } from './types';
import PublicGallery from './components/PublicGallery';
import AdminPortal from './components/AdminPortal';
import LoginCard from './components/LoginCard';
import PDFViewer from './components/PDFViewer';
import ESimSection from './components/ESimSection';
import EmployeeVerificationPage from './components/EmployeeVerificationPage';
import SpinWheelSection from './components/SpinWheelSection';
import QistStaffPortal from './components/QistStaffPortal';
import QistCustomerPage from './components/QistCustomerPage';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { packageService } from './lib/packageService';

function PackageRouter({ pdfs, isLoading }: { pdfs: PDFMetadata[], isLoading: boolean }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pdf = pdfs.find(p => p.id === id);

  if (isLoading) return null;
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
        pdf={pdf}
      />
    </motion.div>
  );
}

function MainContent() {
  const [pdfs, setPdfs] = useState<PDFMetadata[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const [isAdminMode, setIsAdminMode] = useState(false);

  useEffect(() => {
    const savedMode = sessionStorage.getItem('app_mode');
    if (savedMode === 'admin_dashboard') {
      setIsAdminMode(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribePdfs = packageService.subscribeToPackages((updatedPackages) => {
      setPdfs(updatedPackages);
      setIsLoading(false);
    });

    const unsubscribeSettings = packageService.subscribeToSettings((updatedSettings) => {
      setSettings(updatedSettings);
    });

    return () => {
      unsubscribePdfs();
      unsubscribeSettings();
    };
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
    setPdfs(prev => prev.filter(p => p.id !== id));
    const pkg = pdfs.find(p => p.id === id);
    if (pkg) {
      try {
        await packageService.deletePackage(pkg);
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
  };

  const handlePackageAdded = () => {
    // Real-time updates via subscription
  };

  return (
    <div className="min-h-screen relative selection:bg-brand-accent selection:text-white" dir="rtl">
      <Routes>
        <Route path="/" element={
          <PublicGallery 
            pdfList={pdfs} 
            settings={settings}
            onView={(pdf) => navigate(`/package/${pdf.id}`)} 
            onAdminClick={() => navigate('/login')} 
          />
        } />

        <Route path="/panel/:tag" element={
          <PublicGallery 
            pdfList={pdfs} 
            settings={settings}
            onView={(pdf) => navigate(`/package/${pdf.id}`)} 
            onAdminClick={() => navigate('/login')} 
          />
        } />

        <Route path="/esim" element={
          <ESimSection 
            settings={settings}
            onBackToPackages={() => navigate('/')}
          />
        } />

        <Route path="/spin" element={
          <SpinWheelSection
            settings={settings}
            standalone
            onBackToPackages={() => navigate('/')}
          />
        } />

        <Route path="/wheel" element={
          <SpinWheelSection
            settings={settings}
            standalone
            onBackToPackages={() => navigate('/')}
          />
        } />
        
        <Route path="/package/:id" element={
          <>
            <PublicGallery 
              pdfList={pdfs} 
              settings={settings}
              onView={(pdf) => navigate(`/package/${pdf.id}`)} 
              onAdminClick={() => navigate('/login')} 
            />
            <PackageRouter pdfs={pdfs} isLoading={isLoading} />
          </>
        } />

        <Route path="/p/:id" element={
          <PackageRouter pdfs={pdfs} isLoading={isLoading} />
        } />

        <Route path="/verify-employee/:code" element={<EmployeeVerificationPage />} />
        <Route path="/verify-employee" element={<EmployeeVerificationPage />} />
        <Route path="/verify/:code" element={<EmployeeVerificationPage />} />
        <Route path="/verify" element={<EmployeeVerificationPage />} />

        <Route path="/qist-staff" element={<QistStaffPortal />} />
        <Route path="/qist/:code" element={<QistCustomerPage />} />
        <Route path="/qist" element={<QistCustomerPage />} />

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
              settings={settings}
              onUpdateSettings={(newSettings) => setSettings(newSettings)}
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
