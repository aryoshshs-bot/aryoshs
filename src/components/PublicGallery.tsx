/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { 
  FileText, 
  Eye, 
  ArrowUpRight, 
  Grid, 
  List as ListIcon, 
  Plane, 
  Plus, 
  Search, 
  X, 
  Sparkles, 
  Calendar, 
  Layers, 
  ArrowLeftRight, 
  Link as LinkIcon, 
  Check,
  Wifi,
  User,
  LogIn,
  ShoppingBag,
  LogOut,
  ChevronDown,
  Disc3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFMetadata, AppSettings, CustomerUser } from '../types';
import ESimSection from './ESimSection';
import SpinWheelSection from './SpinWheelSection';
import CustomerAuthModal from './CustomerAuthModal';
import CustomerOrdersModal from './CustomerOrdersModal';
import { customerAuthService } from '../lib/customerAuthService';

interface PublicGalleryProps {
  pdfList: PDFMetadata[];
  onView: (pdf: PDFMetadata) => void;
  onAdminClick: () => void;
  settings: AppSettings | null;
}

interface PanelSectionProps {
  tag: string;
  title: string;
  text: string;
  color?: string;
  iconUrl?: string;
  pdfs: PDFMetadata[];
  onView: (pdf: PDFMetadata) => void;
  customLink?: string;
}

// Highly polished, modern Showcase Panel with improved legibility
const PanelSection: React.FC<PanelSectionProps> = ({ tag, title, text, color, iconUrl, pdfs, onView, customLink }) => {
  const brandColor = color || '#122E1F';
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSection, setCopiedSection] = useState(false);

  const handleCopyLink = (id: string) => {
    const url = `${window.location.origin}/p/${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    }).catch((err) => {
      console.error('Failed to copy: ', err);
    });
  };

  const handleCopySectionLink = () => {
    const url = `${window.location.origin}/panel/${tag}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedSection(true);
      setTimeout(() => {
        setCopiedSection(false);
      }, 2000);
    }).catch((err) => {
      console.error('Failed to copy: ', err);
    });
  };

  return (
    <section 
      id={`panel-${tag}`}
      className="relative py-10 sm:py-14 md:py-24 px-4 sm:px-6 md:px-12 overflow-hidden border-b transition-all duration-500 scroll-mt-28"
      style={{ 
        background: `linear-gradient(145deg, ${brandColor}12, ${brandColor}05)`,
        borderColor: `${brandColor}18`
      }}
    >
      {/* Abstract Background Accents */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col items-center text-center mb-10 md:mb-16">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="px-5 py-2 rounded-full text-xs font-black uppercase tracking-wider mb-5 flex items-center gap-2.5 shadow-sm border"
            style={{ 
              backgroundColor: `${brandColor}15`, 
              color: brandColor,
              borderColor: `${brandColor}25`
            }}
          >
            {iconUrl ? (
              <img 
                src={iconUrl} 
                alt="" 
                className="w-5 h-5 object-contain rounded"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Sparkles size={14} />
            )}
            {title}
          </motion.div>
          
          <h2 className="text-2xl md:text-5xl font-sans font-bold tracking-tight text-brand-text mb-4 leading-tight max-w-3xl">
            {text}
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
            {customLink && (
              <motion.a 
                href={customLink}
                target="_blank"
                rel="noreferrer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-5 py-2.5 bg-white hover:bg-brand-accent hover:text-white text-brand-text rounded-xl border border-brand-border hover:border-brand-accent transition-all duration-300 shadow-sm text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <LinkIcon size={14} className="text-brand-accent" />
                <span>پێوەندی دەرەکی / زانیاری زیاتر</span>
              </motion.a>
            )}

            <motion.button 
              onClick={handleCopySectionLink}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-5 py-2.5 bg-white hover:bg-brand-accent hover:text-white text-brand-text rounded-xl border border-brand-border hover:border-brand-accent transition-all duration-300 shadow-sm text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              {copiedSection ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span className="text-emerald-600">بەستەری ئەم بەشە کۆپی کرا!</span>
                </>
              ) : (
                <>
                  <LinkIcon size={14} className="text-brand-accent" />
                  <span>کۆپی کردنی بەستەری ئەم بەشە</span>
                </>
              )}
            </motion.button>
          </div>
          
          <div className="w-16 h-1 bg-brand-accent/20 rounded-full mt-4" />
        </div>

        {pdfs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {pdfs.map((pdf) => (
              <motion.div 
                key={pdf.id}
                whileHover={{ y: -8 }}
                className="bg-white border border-brand-border rounded-2xl p-6 md:p-8 flex flex-col items-center text-center group/card transition-all hover:border-brand-accent/30 hover:shadow-xl relative overflow-hidden"
              >
                {/* Airplane dynamic watermark on hover */}
                <div className="absolute -top-6 -right-6 p-4 opacity-5 group-hover/card:opacity-10 group-hover/card:scale-110 transition-all duration-500 pointer-events-none">
                  <Plane size={90} className="-rotate-12 text-brand-text" />
                </div>

                {/* Views count badge */}
                <div className="absolute top-4 left-4 flex items-center gap-1 bg-brand-surface border border-brand-border px-2 py-1 rounded-lg text-[10px] font-bold text-brand-muted/80 z-10">
                  <Eye size={12} className="text-brand-accent" />
                  <span>{pdf.views || 0}</span>
                </div>
                
                {/* Elegant icon bubble */}
                <div 
                  className="p-4 rounded-2xl mb-6 transition-all group-hover/card:scale-105"
                  style={{ backgroundColor: `${brandColor}08` }}
                >
                  <FileText size={36} style={{ color: brandColor }} />
                </div>
                
                <h3 className="font-bold text-lg md:text-xl text-brand-text mb-5 line-clamp-2 min-h-[3rem] flex items-center justify-center text-center leading-snug">
                  {pdf.title}
                </h3>

                <div className="mt-auto w-full flex flex-row gap-2.5 pt-2">
                  <button 
                    onClick={() => onView(pdf)}
                    className="flex-1 min-h-[44px] py-2.5 px-4 sm:px-5 rounded-xl text-white font-bold text-xs md:text-sm uppercase tracking-wider transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-md whitespace-nowrap"
                    style={{ 
                      backgroundColor: brandColor,
                      boxShadow: `0 4px 14px ${brandColor}25`
                    }}
                  >
                    <Eye size={16} />
                    <span>ببینە و دایبگرە</span>
                  </button>
                  <button
                    onClick={() => handleCopyLink(pdf.id)}
                    aria-label="کۆپی لینک"
                    className="min-h-[44px] py-2.5 px-3.5 sm:px-4 rounded-xl bg-brand-surface border border-brand-border hover:bg-brand-border/45 hover:border-brand-accent/20 text-brand-text font-bold text-xs md:text-sm transition-all duration-200 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {copiedId === pdf.id ? (
                      <>
                        <Check size={16} className="text-emerald-500" />
                        <span className="text-emerald-600 hidden sm:inline">کۆپی کرا!</span>
                      </>
                    ) : (
                      <>
                        <LinkIcon size={16} className="text-brand-accent" />
                        <span className="hidden sm:inline">کۆپی لینک</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-brand-muted/60 italic font-bold text-sm">
            تکایە چاوەڕێ بکەن بۆ بڵاوکردنەوەی گەشتی نوێ...
          </div>
        )}
      </div>
    </section>
  );
};

export default function PublicGallery({ pdfList, onView, onAdminClick, settings }: PublicGalleryProps) {
  const { tag } = useParams<{ tag: string }>();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'packages' | 'esim' | 'spin'>('packages');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Customer Authentication & Orders State
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(() => customerAuthService.getCurrentUser());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    const unsubscribe = customerAuthService.subscribeToAuth((user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab') || searchParams.get('section');
    if (tabParam === 'esim') {
      setActiveTab('esim');
    } else if (tabParam === 'spin' || tabParam === 'wheel') {
      setActiveTab('spin');
    }
  }, [searchParams]);

  useEffect(() => {
    // Determine target panel tag from route parameter, query parameter, or hash anchor
    const targetTag = tag || searchParams.get('panel') || window.location.hash.replace('#panel-', '').replace('#', '');
    
    if (targetTag && settings) {
      // Find matching panel in the loaded panels
      const isAnnouncement = targetTag.toLowerCase() === 'announcement' || targetTag.toLowerCase() === 'eid';
      const matchingPanel = isAnnouncement || settings.panels?.some(p => p.tag === targetTag && p.isActive);
      
      if (matchingPanel) {
        // Wait a little bit for the DOM to completely render
        const timer = setTimeout(() => {
          const element = document.getElementById(`panel-${targetTag}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // Highlight effect - add a subtle pulse animation or flash border
            element.classList.add('ring-4', 'ring-brand-accent/20');
            setTimeout(() => {
              element.classList.remove('ring-4', 'ring-brand-accent/20');
            }, 3000);
          }
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [tag, searchParams, settings]);

  const handleCopyLink = (id: string) => {
    const url = `${window.location.origin}/p/${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    }).catch((err) => {
      console.error('Failed to copy: ', err);
    });
  };

  // Handle auto-scroll to search results or filter action
  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    // Smooth scroll down to main content area to showcase filter results clearly
    const mainSection = document.getElementById('main-packages-section');
    if (mainSection) {
      mainSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Extract list of unique active categories/panels from database
  const activePanels = settings?.panels?.filter(p => p.isActive) || [];

  // Filter package archive in real-time based on both Search input and selected Category filter
  const filteredPdfList = pdfList.filter((pdf) => {
    const matchesSearch = pdf.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (selectedCategory === 'all') {
      return matchesSearch;
    } else if (selectedCategory === 'special-offers') {
      return matchesSearch && pdf.isEidPackage;
    } else {
      return matchesSearch && pdf.panelTag === selectedCategory;
    }
  });

  return (
    <div className="min-h-screen overflow-x-clip bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white" dir="rtl">
      
      {/* Modern High-contrast Responsive Navigation Header */}
      <nav className="fixed top-0 inset-x-0 bg-[#122E1F]/95 backdrop-blur-md z-40 border-b border-[#D4AF37]/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-12 py-2.5 md:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Lockup */}
          <div
            className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 shrink cursor-pointer"
            onClick={() => setActiveTab('packages')}
          >
            <img 
              src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
              alt="لوگۆی کۆچ تراڤڵ" 
              className="h-8 sm:h-10 md:h-11 w-auto object-contain transition-all hover:scale-105 filter drop-shadow shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col border-r border-[#D4AF37]/40 pr-2.5 sm:pr-3.5 min-w-0">
              <span className="font-sans text-sm sm:text-lg md:text-xl leading-tight text-white font-extrabold tracking-tight whitespace-nowrap">
                کۆچ تراڤڵ
              </span>
              <span className="hidden sm:block text-[8px] md:text-[9px] text-[#D4AF37] font-bold tracking-widest mt-0.5 uppercase whitespace-nowrap">
                COACH TRAVEL CO.
              </span>
            </div>
          </div>

          {/* Desktop Switch Tabs: Packages vs eSIM */}
          <div className="hidden lg:flex items-center gap-1 bg-[#0d2217]/90 p-1 rounded-xl border border-[#D4AF37]/30 shadow-inner shrink-0">
            <button 
              onClick={() => setActiveTab('packages')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'packages'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/90 hover:text-white'
              }`}
            >
              <Plane size={14} className={activeTab === 'packages' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>پاکێجەکان</span>
            </button>

            <button 
              onClick={() => setActiveTab('esim')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'esim'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/90 hover:text-white'
              }`}
            >
              <Wifi size={14} className={activeTab === 'esim' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>سیمکارتی eSIM</span>
            </button>

            <button 
              onClick={() => setActiveTab('spin')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'spin'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/90 hover:text-white'
              }`}
            >
              <Disc3 size={14} className={activeTab === 'spin' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>چەرخی بەخت</span>
            </button>
          </div>
          
          {/* Right Actions: Customer Auth + Admin */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-1.5 sm:gap-2 min-h-[40px] px-2.5 sm:px-3.5 py-1.5 bg-[#1B402B] hover:bg-[#245238] text-[#F5DF97] border border-[#D4AF37]/40 rounded-xl text-xs font-extrabold transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <div className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#0d2217] flex items-center justify-center font-black text-[10px] shrink-0">
                    <User size={12} />
                  </div>
                  <span className="max-w-[72px] sm:max-w-[120px] truncate">{currentUser.fullName || currentUser.phoneNumber}</span>
                  <ChevronDown size={14} className="text-[#D4AF37] opacity-80 shrink-0" />
                </button>

                {/* User Dropdown */}
                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute left-0 mt-2 w-56 bg-[#122E1F] border border-[#D4AF37]/40 rounded-2xl p-2 shadow-2xl z-50 text-right backdrop-blur-xl"
                    >
                      <div className="p-2.5 border-b border-[#D4AF37]/20 mb-1">
                        <div className="text-xs font-extrabold text-white truncate">{currentUser.fullName}</div>
                        <div className="text-[10px] text-emerald-100/60 font-mono mt-0.5" dir="ltr">{currentUser.phoneNumber}</div>
                      </div>

                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          setShowOrdersModal(true);
                        }}
                        className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-[#F5DF97] hover:bg-[#1B402B] rounded-xl transition-colors cursor-pointer text-right"
                      >
                        <ShoppingBag size={15} className="text-[#D4AF37]" />
                        <span>داواکارییەکانم (eSIM Orders)</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          customerAuthService.signOut();
                        }}
                        className="w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer text-right mt-1"
                      >
                        <LogOut size={15} className="text-rose-400" />
                        <span>دەرچوون لە هەژمار</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-1.5 bg-white/10 hover:bg-[#D4AF37]/20 text-[#F5DF97] hover:text-white border border-[#D4AF37]/40 text-[11px] sm:text-xs font-extrabold tracking-wide rounded-xl transition-all duration-200 active:scale-95 shadow-sm cursor-pointer whitespace-nowrap flex items-center gap-1.5"
              >
                <LogIn size={14} className="text-[#D4AF37] shrink-0" />
                <span>چوونەژوورەوە</span>
              </button>
            )}

            {/* Admin Button */}
            <button 
              onClick={onAdminClick}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] text-[11px] sm:text-xs font-bold tracking-wider rounded-xl transition-all duration-200 active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
            >
              ئەدمین
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Compact Segmented Tab Switcher */}
        <div className="lg:hidden border-t border-[#D4AF37]/20 bg-[#0d2217]/80 px-3 py-1.5">
          <div className="grid grid-cols-3 gap-1.5 max-w-lg mx-auto">
            <button 
              onClick={() => setActiveTab('packages')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'packages'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/85 hover:text-white bg-white/5'
              }`}
            >
              <Plane size={13} className={activeTab === 'packages' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>پاکێجەکان</span>
            </button>

            <button 
              onClick={() => setActiveTab('esim')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'esim'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/85 hover:text-white bg-white/5'
              }`}
            >
              <Wifi size={13} className={activeTab === 'esim' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>eSIM</span>
            </button>

            <button 
              onClick={() => setActiveTab('spin')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'spin'
                  ? 'bg-[#D4AF37] text-[#0d2217] shadow-sm'
                  : 'text-emerald-100/85 hover:text-white bg-white/5'
              }`}
            >
              <Disc3 size={13} className={activeTab === 'spin' ? 'text-[#0d2217]' : 'text-[#D4AF37]'} />
              <span>چەرخی بەخت</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Conditionally Render eSIM View, Spin the Wheel, or Regular Packages Gallery */}
      {activeTab === 'esim' ? (
        <ESimSection settings={settings} onBackToPackages={() => setActiveTab('packages')} />
      ) : activeTab === 'spin' ? (
        <SpinWheelSection settings={settings} onBackToPackages={() => setActiveTab('packages')} />
      ) : (
        <>
          {/* Hero Header Presentation */}
          <section className="relative pt-32 pb-12 sm:pt-36 sm:pb-16 lg:pt-32 lg:pb-24 px-4 sm:px-6 md:px-12 overflow-hidden bg-gradient-to-b from-[#122E1F] via-[#1B402B] to-brand-bg text-white border-b border-[#D4AF37]/20">
            {/* Abstract background flight paths */}
            <div className="absolute top-1/4 left-10 text-[#D4AF37]/10 rotate-45 pointer-events-none hidden md:block">
              <Plane size={350} />
            </div>
            
            <div className="max-w-5xl mx-auto flex flex-col items-center text-center relative z-10">
              <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 bg-[#D4AF37]/15 text-[#F5DF97] px-4 py-1.5 rounded-full text-xs font-black border border-[#D4AF37]/30"
                >
                  <Sparkles size={12} className="animate-pulse text-[#D4AF37]" />
                  باشترین بریکاری گەشتوگوزار لە عێراق
                </motion.div>

                {/* Quick Button to Jump to eSIM Section */}
                <motion.button
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => setActiveTab('esim')}
                  className="inline-flex items-center gap-1.5 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] px-3.5 py-1.5 rounded-full text-xs font-black transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <Wifi size={13} />
                  <span>کڕینی سیمکارتی eSIM نێودەوڵەتی</span>
                  <ArrowUpRight size={13} />
                </motion.button>
              </div>

          {/* Official Coach Travel Co. Package Banner (Identical to Official Package PDF Banners) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full coach-banner-bg text-white relative overflow-hidden rounded-2xl shadow-2xl border-2 border-[#D4AF37] my-3 sm:my-4 p-4 sm:p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6"
          >
            {/* Gold flight curves decoration */}
            <div className="absolute -bottom-10 left-0 right-0 h-16 border-t-2 border-b-2 border-[#D4AF37]/30 rounded-[100%] pointer-events-none" />

            {/* Left: Official Coach Travel Logo */}
            <div className="flex items-center gap-3 sm:gap-4 relative z-10">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 flex items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#0d2217] shadow-xl shrink-0 p-2 overflow-hidden">
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="Coach Travel Logo" 
                  className="w-full h-full object-contain filter drop-shadow"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex flex-col text-right">
                <span className="text-xs sm:text-sm text-[#D4AF37] font-bold tracking-widest uppercase">COACH TRAVEL CO.</span>
                <span className="text-[11px] sm:text-xs text-emerald-100/80 font-medium">کۆمپانیای گەشتیاری نێودەوڵەتی</span>
              </div>
            </div>

            {/* Center: "Coach Travel" in elegant script / serif font */}
            <div className="text-center relative z-10">
              <h2 className="font-serif italic text-2xl sm:text-4xl md:text-5xl font-bold tracking-wide text-white drop-shadow-[0_2px_12px_rgba(212,175,55,0.4)]">
                Coach Travel
              </h2>
            </div>

            {/* Right: Kurdish calligraphy title */}
            <div className="text-center md:text-left relative z-10">
              <h3 className="font-sans font-bold text-xl sm:text-2xl md:text-3xl text-[#F5DF97] leading-snug drop-shadow">
                کۆمپانیای کۆچ تراڤڵ
              </h3>
              <p className="text-xs md:text-sm text-[#D4AF37] font-bold tracking-wide">
                بۆ گەشت و گوزار
              </p>
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-emerald-100/90 text-xs sm:text-base md:text-lg max-w-2xl font-medium leading-relaxed my-4 sm:my-6 px-1"
          >
            لەم پلاتفۆرمەدا دەتوانیت سەرجەم پرۆگرام و پاکێجە گەشتیارییەکانی کۆمپانیای کۆچ تراڤڵ لە فۆرماتی PDF ببینی و دایبگریت بۆ گەشتە نێودەوڵەتی و ناوخۆییەکان.
          </motion.p>

          {/* Interactive Search & Live Filter Bar - Centered inside Hero for massive visibility */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="w-full max-w-3xl bg-white text-brand-text border-2 border-[#D4AF37]/40 rounded-2xl p-3.5 sm:p-4 md:p-5 shadow-2xl flex flex-col gap-3.5 sm:gap-4 text-right"
          >
            {/* Search Input Box */}
            <div className="relative w-full">
              <span className="absolute inset-y-0 right-0 pr-3.5 sm:pr-4 flex items-center text-brand-muted pointer-events-none">
                <Search size={19} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="گەڕان بکە بۆ ناوی پاکێج، وڵات یان شوێنی گەشت..."
                className="w-full bg-brand-surface border border-brand-border/80 focus:border-brand-accent rounded-xl py-3 sm:py-3.5 pr-11 sm:pr-12 pl-11 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-accent/10 transition-all text-brand-text placeholder:text-brand-muted/50 text-right font-sans"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="سڕینەوەی گەڕان"
                  className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-brand-muted hover:text-brand-accent transition-colors"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Quick Filter Category Bar - Horizontal swipe on mobile, wrap on sm+ */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-brand-muted font-bold flex items-center gap-1.5 opacity-80 mr-1">
                <Layers size={12} className="text-brand-accent" />
                پۆلێنە گەشتیارییەکان :
              </span>
              <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
                <button
                  onClick={() => handleCategorySelect('all')}
                  className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border whitespace-nowrap shrink-0 ${
                    selectedCategory === 'all'
                      ? 'bg-brand-text text-white border-brand-text shadow-sm'
                      : 'bg-brand-surface text-brand-text border-brand-border hover:bg-brand-surface/90 hover:border-brand-muted/30'
                  }`}
                >
                  هەموو گەشتەکان ({pdfList.length})
                </button>

                {pdfList.some(p => p.isEidPackage) && (
                  <button
                    onClick={() => handleCategorySelect('special-offers')}
                    className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      selectedCategory === 'special-offers'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100'
                    }`}
                  >
                    <Sparkles size={12} />
                    ئۆفەرە تایبەتەکان ({pdfList.filter(p => p.isEidPackage).length})
                  </button>
                )}

                {activePanels.map((panel) => {
                  const count = pdfList.filter(p => p.panelTag === panel.tag).length;
                  return (
                    <button
                      key={panel.id}
                      onClick={() => handleCategorySelect(panel.tag)}
                      className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border whitespace-nowrap shrink-0 ${
                        selectedCategory === panel.tag
                          ? 'bg-brand-accent text-white border-brand-accent shadow-sm'
                          : 'bg-brand-surface text-brand-text border-brand-border hover:bg-brand-surface/90 hover:border-brand-muted/30'
                      }`}
                    >
                      {panel.title} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Announcement Showcase Section */}
      {settings?.showAnnouncement && (
        <PanelSection 
          tag="announcement"
          title={settings.announcementTitle}
          text={settings.announcementText}
          color={settings.announcementColor}
          iconUrl={settings.announcementIconUrl}
          pdfs={pdfList.filter(p => p.isEidPackage)}
          onView={onView}
          customLink={settings.announcementLink}
        />
      )}

      {/* Dynamic Panels Showcase Sections */}
      {settings?.panels?.filter(p => p.isActive).map(panel => (
        <PanelSection 
          key={panel.id}
          tag={panel.tag}
          title={panel.title}
          text={panel.text}
          color={panel.color}
          iconUrl={panel.iconUrl}
          pdfs={pdfList.filter(p => p.panelTag === panel.tag)}
          onView={onView}
          customLink={panel.customLink}
        />
      ))}

      {/* Main Archive Content Grid/List Section */}
      <main id="main-packages-section" className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 py-12 sm:py-16 md:py-24 scroll-mt-28">
        
        {/* Archive Title Control */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-10 pb-5 sm:pb-6 border-b border-brand-border">
           <div className="text-right">
              <h3 className="text-2xl md:text-3xl font-sans font-black text-brand-text">ئەرشیفی سەرجەم پاکێجەکان</h3>
              <p className="text-xs text-brand-muted font-bold mt-2">
                {selectedCategory === 'all' ? 'پیشاندانی هەموو پاکێجە گەشتیارییەکان' : `پیشاندانی گەشتەکانی بەشی: ${
                  selectedCategory === 'special-offers' ? 'ئۆفەرە تایبەتەکان' : 
                  (activePanels.find(p => p.tag === selectedCategory)?.title || selectedCategory)
                }`}
              </p>
           </div>

           <div className="flex items-center justify-between md:justify-end gap-4">
              {/* Grid / List Mode Toggles */}
              <div className="flex items-center bg-brand-surface p-1 rounded-xl border border-brand-border">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={`p-2.5 rounded-lg transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-white text-brand-accent shadow-sm' : 'text-brand-muted hover:text-brand-text'}`}
                  title="نمای خشتە"
                >
                  <Grid size={18} />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={`p-2.5 rounded-lg transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white text-brand-accent shadow-sm' : 'text-brand-muted hover:text-brand-text'}`}
                  title="نمای لیست"
                >
                  <ListIcon size={18} />
                </button>
              </div>

              <div className="h-6 w-px bg-brand-border" />
              
              <span className="text-xs font-bold text-brand-muted bg-brand-surface px-3 py-1.5 rounded-lg border border-brand-border">
                {filteredPdfList.length} گەشت دۆزرایەوە
              </span>
           </div>
        </div>

        {/* Live Filter/Search Results */}
        <AnimatePresence mode="popLayout">
          {filteredPdfList.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredPdfList.map((pdf, idx) => {
                  const matchingPanel = activePanels.find(p => p.tag === pdf.panelTag);
                  return (
                    <motion.div 
                      key={pdf.id}
                      layout
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.04, 0.4) }}
                      className="group/item flex flex-col h-full"
                    >
                      <div className="bg-white border border-brand-border/90 rounded-2xl p-6 hover:border-brand-accent/40 hover:shadow-xl transition-all duration-300 flex flex-col h-full relative items-center text-center">
                        
                        {/* Special offer badge */}
                        {pdf.isEidPackage && (
                          <span className="absolute top-4 right-4 bg-[#122E1F] text-[#D4AF37] border border-[#D4AF37]/40 text-[9px] font-black uppercase px-2.5 py-1 rounded-full shadow-sm">
                            ئۆفەری تایبەت
                          </span>
                        )}

                        <div className="mb-5 p-4 bg-brand-surface rounded-2xl group-hover/item:bg-[#122E1F]/10 transition-colors">
                          <FileText size={28} className="text-[#CBA135] group-hover/item:text-[#122E1F] transition-colors" />
                        </div>
                        
                        <h3 className="font-bold text-base text-brand-text line-clamp-2 w-full mb-3 min-h-[2.5rem] leading-snug" title={pdf.title}>
                          {pdf.title}
                        </h3>

                        {/* Metadata Row */}
                        <div className="w-full flex flex-col gap-2 items-center justify-center mb-6 mt-2">
                          {matchingPanel && (
                            <span className="text-[10px] font-bold text-[#122E1F] bg-[#122E1F]/5 px-2.5 py-1 rounded-md border border-[#122E1F]/15">
                              بەش: {matchingPanel.title}
                            </span>
                          )}
                          <div className="flex items-center gap-3 text-[10px] text-brand-muted/70">
                            <span className="flex items-center gap-1">
                              <Calendar size={11} />
                              {new Date(pdf.uploadDate).toLocaleDateString('ku-Ar', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye size={11} className="text-[#CBA135]" />
                              {pdf.views || 0} بینین
                            </span>
                          </div>
                        </div>
                        
                        <div className="mt-auto w-full flex gap-2 pt-2">
                          <button 
                            onClick={() => onView(pdf)}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#122E1F] hover:bg-[#1B402B] text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md hover:shadow-lg"
                          >
                            <Eye size={14} className="text-[#D4AF37]" />
                            بینینی گەشت
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyLink(pdf.id);
                            }}
                            className="px-3.5 py-3 bg-brand-surface hover:bg-brand-border/45 border border-brand-border rounded-xl text-brand-text transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                            title="کۆپیکردنی لیکی گەشت"
                          >
                            {copiedId === pdf.id ? (
                              <Check size={14} className="text-emerald-500" />
                            ) : (
                              <LinkIcon size={14} className="text-brand-accent" />
                            )}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPdfList.map((pdf) => {
                  const matchingPanel = activePanels.find(p => p.tag === pdf.panelTag);
                  return (
                    <motion.div 
                      key={pdf.id}
                      layout
                      className="w-full bg-white p-5 rounded-xl border border-brand-border hover:border-brand-accent/30 hover:shadow-md transition-all group/list flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-brand-surface flex items-center justify-center border border-brand-border shrink-0 group-hover/list:bg-brand-accent/5">
                          <FileText size={22} className="text-brand-muted group-hover/list:text-brand-accent transition-all" />
                        </div>
                        <div className="flex flex-col text-right">
                          <span className="text-base font-bold text-brand-text group-hover/list:text-brand-accent transition-colors leading-normal">
                            {pdf.title}
                          </span>
                          <div className="flex flex-wrap items-center gap-3 mt-1.5">
                            <span className="text-[10px] font-sans font-bold text-brand-muted uppercase tracking-wider">پاکێجی گەشت</span>
                            {matchingPanel && (
                              <span className="text-[10px] font-bold text-brand-accent bg-brand-accent/5 px-2 py-0.5 rounded border border-brand-accent/10">
                                بەش: {matchingPanel.title}
                              </span>
                            )}
                            {pdf.isEidPackage && (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                                ئۆفەری تایبەت
                              </span>
                            )}
                            <span className="text-[10px] text-brand-muted/70 flex items-center gap-1">
                              <Eye size={11} className="text-brand-accent" />
                              <span>{pdf.views || 0} بینین</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-end w-full sm:w-auto shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 gap-2.5">
                        <button
                          onClick={() => handleCopyLink(pdf.id)}
                          className="px-4 py-2.5 rounded-xl bg-brand-surface border border-brand-border hover:bg-brand-border/45 transition-all text-brand-text text-xs font-bold cursor-pointer flex items-center gap-2 shrink-0"
                        >
                          {copiedId === pdf.id ? (
                            <>
                              <Check size={14} className="text-emerald-500" />
                              <span className="text-emerald-600">کۆپی کرا</span>
                            </>
                          ) : (
                            <>
                              <LinkIcon size={14} className="text-brand-accent" />
                              <span>کۆپی لینک</span>
                            </>
                          )}
                        </button>
                        <button 
                          onClick={() => onView(pdf)}
                          className="px-5 py-2.5 rounded-xl bg-brand-surface border border-brand-border hover:bg-brand-accent hover:text-white hover:border-brand-accent transition-all text-brand-text text-xs font-bold cursor-pointer flex items-center gap-2"
                        >
                          <span>کردنەوەی فۆرمات</span>
                          <ArrowUpRight size={14} className="rotate-270" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-24 flex flex-col items-center justify-center text-center bg-brand-surface rounded-3xl border border-dashed border-brand-border/80"
            >
              <div className="p-4 bg-brand-bg rounded-full text-brand-muted/30 mb-4">
                <FileText size={48} strokeWidth={1.5} />
              </div>
              <h4 className="text-lg font-bold text-brand-text mb-2">هیچ ئەنجامێک نەدۆزرایەوە</h4>
              <p className="text-xs text-brand-muted max-w-sm px-6">
                داوای لێبوردن دەکەین، هیچ پاکێجێک لەگەڵ بەهای گەڕانەکەتدا یان پۆلێنی گەشتەکەتدا نەگونجا. تکایە پۆلێنەکە بگۆڕە یان ناوی گەشتێکی تر بنووسە.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-6 px-4 py-2 bg-brand-text text-white text-xs font-bold rounded-lg hover:bg-brand-accent transition-all cursor-pointer"
              >
                لادانی گشت فلتەرەکان
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
        </>
      )}

      {/* Footer Branding & Social Layout */}
      <footer className="py-10 sm:py-12 md:py-20 px-4 sm:px-6 md:px-16 border-t border-brand-border bg-brand-surface">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 sm:gap-10">
           <div className="flex flex-col items-center md:items-start text-center md:text-right">
              <div className="flex items-center gap-3.5 mb-4 justify-center md:justify-start">
                <img 
                  src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png" 
                  alt="لوگۆی کۆچ تراڤڵ" 
                  className="h-10 w-auto object-contain transition-all hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="flex flex-col text-right">
                  <span className="font-sans font-black text-base text-brand-text">کۆمپانیای کۆچ تراڤڵ</span>
                  <span className="text-[10px] font-sans font-bold text-brand-accent tracking-widest mt-0.5 uppercase">COACH TRAVEL CO.</span>
                </div>
              </div>
              <p className="text-[11px] font-sans font-bold text-brand-muted max-w-sm leading-relaxed">
                بریکاری فەرمی گەشت و گوزار و فڕینی نێودەوڵەتی، پێشکەشکاری گەشت و دۆکیومێنتی نایاب.
              </p>
              <p className="text-[9px] font-sans font-medium text-brand-muted/60 uppercase tracking-widest mt-5 sm:mt-6">
                مافەکان پارێزراون بۆ کۆمپانیای کۆچ تراڤڵ © ٢٠٢٦
              </p>
            </div>
            
            <div className="flex gap-10 sm:gap-16 justify-center md:justify-end w-full md:w-auto text-right">
               <div className="flex flex-col gap-2.5">
                  <span className="text-[10px] font-sans opacity-40 uppercase tracking-wider mb-1 font-bold">گەڕان و گەشت</span>
                  <span onClick={() => handleCategorySelect('all')} className="text-xs text-brand-text hover:text-brand-accent cursor-pointer transition-colors font-bold">هەموو گەشتەکان</span>
                  {pdfList.some(p => p.isEidPackage) && (
                    <span onClick={() => handleCategorySelect('special-offers')} className="text-xs text-brand-text hover:text-brand-accent cursor-pointer transition-colors font-bold">ئۆفەرە تایبەتەکان</span>
                  )}
               </div>
               <div className="flex flex-col gap-2.5">
                  <span className="text-[10px] font-sans opacity-40 uppercase tracking-wider mb-1 font-bold">یاسایی</span>
                  <span className="text-xs text-brand-muted hover:text-brand-text cursor-default font-medium">مەرج و یاساکان</span>
                  <span className="text-xs text-brand-muted hover:text-brand-text cursor-default font-medium">پاراستنی زانیارییەکان</span>
               </div>
            </div>
         </div>
      </footer>

      {/* Customer Authentication Modal */}
      <CustomerAuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          setShowAuthModal(false);
        }}
      />

      {/* Customer Orders Portal Modal */}
      <CustomerOrdersModal
        isOpen={showOrdersModal}
        currentUser={currentUser}
        settings={settings}
        onClose={() => setShowOrdersModal(false)}
        onOpenAuth={() => {
          setShowOrdersModal(false);
          setShowAuthModal(true);
        }}
      />
    </div>
  );
}
