/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Eye, 
  Plus, 
  LogOut, 
  Lock, 
  User as UserIcon,
  Search,
  Calendar,
  Database,
  Plane
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, User } from '../types';

interface AdminPortalProps {
  onLogout: () => void;
  pdfList: PDFMetadata[];
  onUpload: (pdf: PDFMetadata) => void;
  onDelete: (id: string) => void;
  onView: (pdf: PDFMetadata) => void;
}

export default function AdminPortal({ onLogout, pdfList, onUpload, onDelete, onView }: AdminPortalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const filteredPdfs = pdfList.filter(pdf => 
    pdf.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Please upload only PDF files.');
      return;
    }

    setPendingFile(file);
    setUploadTitle(file.name.replace(/\.pdf$/, ''));
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setShowUploadModal(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }

    setThumbnailFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setThumbnailPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const confirmUpload = () => {
    if (!pendingFile || !uploadTitle.trim()) return;

    setIsUploading(true);
    setShowUploadModal(false);

    // Simulate upload delay
    setTimeout(() => {
      try {
        if (pendingFile.size + (thumbnailFile?.size || 0) > 2 * 1024 * 1024) {
          alert('Warning: Total package size is large. Browser storage (localStorage) is limited. Highly recommended to use small files or set up a real database.');
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          const url = event.target?.result as string;
          
          const finalizeUpload = (thumbUrl?: string) => {
            const newPdf: PDFMetadata = {
              id: Math.random().toString(36).substring(7),
              title: uploadTitle.trim(),
              url: url,
              thumbnail: thumbUrl,
              uploadDate: Date.now(),
              size: pendingFile.size,
              authorId: 'admin'
            };
            onUpload(newPdf);
            setIsUploading(false);
            setPendingFile(null);
            setThumbnailFile(null);
            setThumbnailPreview(null);
            setUploadTitle('');
            if (fileInputRef.current) fileInputRef.current.value = '';
          };

          if (thumbnailFile) {
            const thumbReader = new FileReader();
            thumbReader.onload = (thumbEvent) => {
              finalizeUpload(thumbEvent.target?.result as string);
            };
            thumbReader.readAsDataURL(thumbnailFile);
          } else {
            finalizeUpload();
          }
        };
        reader.onerror = () => {
          alert('Failed to read the file. Please try again.');
          setIsUploading(false);
        };
        reader.readAsDataURL(pendingFile);
      } catch (err) {
        console.error('Upload error:', err);
        alert('An unexpected error occurred during upload.');
        setIsUploading(false);
      }
    }, 1500);
  };

  const confirmDelete = () => {
    if (showDeleteModal) {
      onDelete(showDeleteModal);
      setShowDeleteModal(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text font-sans flex flex-col overflow-hidden h-screen">
      {/* Top Navigation Bar */}
      <nav className="h-16 border-b border-brand-border flex items-center justify-between px-8 bg-white shrink-0 z-20">
        <div className="flex items-center gap-4">
          <img 
            src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
            alt="Coach Travel Logo" 
            className="h-10 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span className="font-sans text-xl tracking-tight font-black text-brand-text uppercase border-l border-brand-border pl-4">Admin Portal</span>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <span className="opacity-60 flex items-center gap-2">
            System Status: <span className="text-emerald-600 font-bold">Operational</span>
          </span>
          <div className="h-4 w-[1px] bg-brand-border"></div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-brand-surface flex items-center justify-center border border-brand-border">
               <UserIcon size={12} className="text-brand-accent" />
            </div>
            <span className="font-bold text-xs opacity-80 uppercase tracking-widest font-mono">Administrator</span>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="w-64 border-r border-brand-border bg-brand-surface p-6 flex flex-col gap-8 shrink-0">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-brand-muted mb-4 font-mono font-bold">Management</p>
            <ul className="space-y-2">
              <li className="bg-white border border-brand-border px-4 py-2.5 rounded-xl text-brand-accent flex items-center gap-3 text-xs font-bold uppercase tracking-widest shadow-sm">
                <Database size={16} />
                Documents
              </li>
              <li className="px-4 py-2 opacity-40 hover:opacity-80 cursor-not-allowed flex items-center gap-3 text-xs font-bold uppercase tracking-widest">
                <Lock size={16} />
                Security
              </li>
            </ul>
          </div>
          
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-brand-muted mb-4 font-mono font-bold">Storage</p>
            <div className="px-4">
              <div className="h-1.5 w-full bg-brand-border rounded-full overflow-hidden">
                <div className="h-full w-2/3 bg-brand-accent"></div>
              </div>
              <p className="text-[11px] mt-2 opacity-60 font-medium">12.4 GB of 20 GB used</p>
            </div>
          </div>

          <div className="mt-auto">
            <button 
              onClick={onLogout}
              className="w-full border border-brand-border text-brand-muted bg-white px-4 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-brand-surface transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <LogOut size={14} />
              Secure Logout
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-8 bg-white overflow-auto relative">
          <div className="max-w-5xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
              <div>
                <h1 className="text-4xl font-sans font-black tracking-tighter mb-2 text-brand-text uppercase">Itinerary Catalog</h1>
                <p className="text-sm text-brand-muted font-medium opacity-50">Manage and publish travel packages for clients</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto">
                 <div className="flex items-center gap-3 bg-brand-bg px-4 py-2.5 rounded-lg border border-brand-border focus-within:border-brand-accent/50 transition-all">
                  <Search size={14} className="opacity-30" />
                  <input 
                    type="text" 
                    placeholder="Search titles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs font-medium w-full sm:w-48 placeholder:text-white/20"
                  />
                </div>

                <button 
                  onClick={handleFileClick}
                  disabled={isUploading}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white px-6 py-2.5 rounded font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-amber-900/40 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isUploading ? <Upload className="animate-bounce" size={14} /> : <Plus size={14} />}
                  {isUploading ? 'Uploading...' : 'Add Trip Package'}
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="application/pdf" className="hidden" />
              </div>
            </header>

            {/* Document Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence mode="popLayout">
                {filteredPdfs.map((pdf) => (
                  <motion.div 
                    key={pdf.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white border border-brand-border rounded-2xl p-5 hover:border-brand-accent/30 hover:shadow-2xl hover:shadow-amber-900/5 transition-all cursor-default"
                  >
                    <div className="aspect-[4/5] bg-brand-surface rounded-xl mb-5 flex flex-col items-center justify-center border border-brand-border relative overflow-hidden group-hover:scale-[1.02] transition-transform">
                       {pdf.thumbnail ? (
                         <img 
                           src={pdf.thumbnail} 
                           alt={pdf.title}
                           className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-110"
                           referrerPolicy="no-referrer"
                         />
                       ) : (
                         <>
                           <FileText size={56} className="text-brand-muted opacity-20 group-hover:text-brand-accent/40 group-hover:opacity-100 transition-all mb-4" />
                           <div className="w-full h-1.5 bg-brand-border rounded-full mb-2 mx-8"></div>
                           <div className="w-2/3 h-1.5 bg-brand-border rounded-full mx-8"></div>
                         </>
                       )}
                       
                       {/* Overlay Actions */}
                       <div className="absolute inset-0 bg-brand-accent/5 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-4 backdrop-blur-[2px]">
                          <button 
                            onClick={() => onView(pdf)}
                            className="w-12 h-12 bg-white text-brand-accent rounded-full flex items-center justify-center shadow-xl hover:bg-brand-accent hover:text-white hover:scale-110 transition-all"
                            title="Preview"
                          >
                            <Eye size={20} />
                          </button>
                          <button 
                            onClick={() => setShowDeleteModal(pdf.id)}
                            className="w-12 h-12 bg-white text-red-500 rounded-full flex items-center justify-center shadow-xl hover:bg-red-500 hover:text-white hover:scale-110 transition-all"
                            title="Delete"
                          >
                            <Trash2 size={20} />
                          </button>
                       </div>
                    </div>
                    
                    <h3 className="font-bold truncate text-sm text-brand-text mb-2 tracking-tight" title={pdf.title}>{pdf.title}</h3>
                    <div className="flex justify-between items-center bg-brand-surface rounded-lg px-3 py-2 border border-brand-border">
                      <span className="text-[10px] text-brand-muted font-bold font-mono uppercase tracking-widest">
                        {new Date(pdf.uploadDate).toLocaleDateString()}
                      </span>
                      <span className="text-[9px] bg-white text-brand-accent px-2 py-1 rounded-md border border-brand-border font-black uppercase tracking-tighter shadow-sm">
                        Live
                      </span>
                    </div>
                  </motion.div>
                ))}

                {filteredPdfs.length === 0 && !isUploading && (
                  <div className="col-span-full py-32 border-2 border-dashed border-brand-border rounded-3xl flex flex-col items-center justify-center bg-brand-surface/50">
                    <Database size={64} className="mb-6 text-brand-muted opacity-10" />
                    <p className="text-xs uppercase tracking-[0.3em] font-mono text-brand-muted/40 font-bold">Package Index Empty</p>
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Recent Activity Footer Log */}
            <div className="mt-16 border-t border-brand-border pt-10">
              <h4 className="text-[10px] uppercase tracking-widest text-brand-muted opacity-30 mb-6 font-mono font-bold">Activity Ledger</h4>
              <div className="space-y-4">
                <div className="flex justify-between text-[11px] font-medium items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                    <span className="text-brand-muted opacity-70">
                      {filteredPdfs.length > 0 ? `Package updated: ${filteredPdfs[0].title}` : 'Catalog system active'}
                    </span>
                  </div>
                  <span className="text-brand-muted opacity-30 font-mono">Synced</span>
                </div>
                <div className="flex justify-between text-[11px] font-medium items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-brand-muted opacity-70">Agency database link active</span>
                  </div>
                  <span className="text-brand-muted opacity-30 font-mono">Online</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Upload Title Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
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
              className="bg-brand-bg border border-brand-border rounded-2xl p-8 w-full max-w-md relative z-10 shadow-2xl"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-10 h-10 bg-brand-accent/20 text-brand-accent rounded-lg flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-sans text-brand-text font-black uppercase tracking-tight">Package Details</h2>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-mono font-bold">Define itinerary metadata</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono opacity-50 uppercase tracking-widest ml-1">Package Title</label>
                  <input 
                    type="text" 
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Luxury Maldives Escape"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && confirmUpload()}
                    className="w-full bg-brand-surface border border-brand-border rounded-xl px-5 py-4 text-sm font-medium focus:outline-none focus:border-brand-accent transition-all text-brand-text placeholder:text-brand-muted/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono opacity-50 uppercase tracking-widest ml-1">Thumbnail Image (Optional)</label>
                  <div 
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full aspect-video bg-brand-surface border-2 border-dashed border-brand-border rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-brand-accent/50 transition-all overflow-hidden relative group"
                  >
                    {thumbnailPreview ? (
                      <img src={thumbnailPreview} className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <Plus size={24} className="text-brand-muted mb-2" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-muted">Select Image</span>
                      </>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-[10px] font-bold text-white uppercase tracking-widest">Change Image</span>
                    </div>
                  </div>
                  <input 
                    type="file" 
                    ref={imageInputRef} 
                    onChange={handleImageChange} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <p className="text-[9px] opacity-30 font-bold uppercase tracking-tighter ml-1 leading-relaxed">
                    Choose a high-quality cover image for this itinerary.
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                   <button 
                    onClick={() => setShowUploadModal(false)}
                    className="flex-1 px-6 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-white/10 hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmUpload}
                    className="flex-2 px-6 py-4 bg-brand-accent hover:bg-brand-accent-hover text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-amber-900/30 transition-all active:scale-95"
                  >
                    Finalize Upload
                  </button>
                </div>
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
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 size={28} />
              </div>
              <h2 className="text-xl font-sans font-black text-brand-text uppercase tracking-tight mb-2">Delete Package?</h2>
              <p className="text-sm text-brand-muted font-medium mb-8">
                This action is permanent and cannot be reversed. The document will be purged from the archive.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 px-6 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-brand-border text-brand-muted hover:bg-brand-surface transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-red-900/20 transition-all active:scale-95"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
