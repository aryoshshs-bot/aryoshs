/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Wifi, 
  Search, 
  Globe2, 
  Smartphone, 
  Clock, 
  Sparkles, 
  QrCode, 
  ExternalLink, 
  Check, 
  Info, 
  Layers, 
  HelpCircle, 
  RefreshCw, 
  X,
  Radio,
  SlidersHorizontal,
  ChevronDown,
  ShoppingBag,
  User,
  CreditCard,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ESimPlan, AppSettings, CustomerUser, ESimOrder } from '../types';
import { esimService, COUNTRY_NAMES_KU } from '../lib/esimService';
import { customerAuthService } from '../lib/customerAuthService';
import FIBPaymentModal from './FIBPaymentModal';
import CustomerAuthModal from './CustomerAuthModal';
import CustomerOrdersModal from './CustomerOrdersModal';
import ESimCompatibilityModal from './ESimCompatibilityModal';
import WhatsAppOrderModal from './WhatsAppOrderModal';

interface ESimSectionProps {
  settings?: AppSettings | null;
  onBackToPackages?: () => void;
  currentUser?: CustomerUser | null;
  onOpenAuthModal?: () => void;
  onOpenCustomerOrders?: () => void;
}

const REGION_CATEGORIES = [
  { id: 'all', labelKu: 'هەموو وڵات و پاکێجەکان', icon: '🌍' },
  { id: 'multi', labelKu: 'پاکێجی فرە-وڵات و جیهانی', icon: '🌐' },
  { id: 'middle-east', labelKu: 'ڕۆژهەڵاتی ناوەڕاست و کەنداو', icon: '🕌' },
  { id: 'europe', labelKu: 'ئەوروپا (Europe)', icon: '🇪🇺' },
  { id: 'asia', labelKu: 'ئاسیا و پاسیفیک', icon: '🌏' },
  { id: 'americas', labelKu: 'ئەمریکای باکوور و باشوور', icon: '🗽' },
  { id: 'africa', labelKu: 'ئەفریقا', icon: '🦁' },
];

const POPULAR_QUICK_DESTINATIONS = [
  { id: 'all', nameKu: 'هەموو', flag: '🌍' },
  { id: 'Turkey', nameKu: 'تورکیا', flag: '🇹🇷' },
  { id: 'United Arab Emirates', nameKu: 'ئیمارات (دوبەی)', flag: '🇦🇪' },
  { id: 'Saudi Arabia', nameKu: 'سعودیە', flag: '🇸🇦' },
  { id: 'Iran', nameKu: 'ئێران', flag: '🇮🇷' },
  { id: 'Georgia', nameKu: 'گورجستان', flag: '🇬🇪' },
  { id: 'Egypt', nameKu: 'میسر', flag: '🇪🇬' },
  { id: 'United Kingdom', nameKu: 'بەریتانیا', flag: '🇬🇧' },
  { id: 'United States', nameKu: 'ئەمریکا', flag: '🇺🇸' },
  { id: 'Europe', nameKu: 'ئەوروپا', flag: '🇪🇺' },
  { id: 'Middle East', nameKu: 'ڕۆژهەڵاتی ناوەڕاست', flag: '🕌' },
  { id: 'Balkans', nameKu: 'بەڵکان', flag: '🏔️' },
  { id: 'Asia', nameKu: 'ئاسیا', flag: '🌏' },
  { id: 'Global', nameKu: 'جیهانی', flag: '🌐' },
];

const REGIONAL_DESTINATIONS = new Set([
  'all', 'europe', 'middle east', 'balkans', 'asia', 'global', 'global lite', 'north america', 'latin america', 'cis'
]);

function isDirectCountryMatch(plan: ESimPlan, dest: string): boolean {
  if (!dest || dest === 'all') return false;
  const destLower = dest.toLowerCase().trim();
  const planCountryLower = (plan.country || '').toLowerCase().trim();
  const kuName = (COUNTRY_NAMES_KU[plan.country] || '').toLowerCase().trim();
  const iso2 = (plan.countryIso2 || '').toLowerCase().trim();
  const iso3 = (plan.iso3 || '').toLowerCase().trim();

  if (destLower === 'turkey') {
    return (
      (!plan.isMultiCountry && (planCountryLower.includes('turkey') || kuName.includes('تورکیا') || iso2 === 'tr' || iso3 === 'tur')) ||
      planCountryLower === 'turkey'
    );
  }

  return (
    (!plan.isMultiCountry && (
      planCountryLower === destLower ||
      planCountryLower.includes(destLower) ||
      kuName.includes(destLower) ||
      (destLower.length === 2 && iso2 === destLower)
    )) ||
    planCountryLower === destLower
  );
}

function isRegionalBundleMatch(plan: ESimPlan, dest: string): boolean {
  if (!dest || dest === 'all') return false;
  const destLower = dest.toLowerCase().trim();
  return Boolean(
    plan.isMultiCountry &&
    plan.countriesIncluded &&
    plan.countriesIncluded.some((c) => {
      const cLower = c.toLowerCase().trim();
      const ku = (COUNTRY_NAMES_KU[c] || '').toLowerCase().trim();
      return cLower.includes(destLower) || ku.includes(destLower);
    })
  );
}

export default function ESimSection({ 
  settings, 
  onBackToPackages,
  currentUser: parentCurrentUser,
  onOpenAuthModal: parentOpenAuth,
  onOpenCustomerOrders: parentOpenOrders
}: ESimSectionProps) {
  const [plans, setPlans] = useState<ESimPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Internal customer state fallback if not provided by parent
  const [localUser, setLocalUser] = useState<CustomerUser | null>(customerAuthService.getCurrentUser());
  const activeUser = parentCurrentUser !== undefined ? parentCurrentUser : localUser;

  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegionCategory, setSelectedRegionCategory] = useState('all');
  const [selectedDestination, setSelectedDestination] = useState('all');
  const [destinationScope, setDestinationScope] = useState<'direct_only' | 'all'>('direct_only');
  const [selectedDataFilter, setSelectedDataFilter] = useState<string>('all');
  const [selectedDaysFilter, setSelectedDaysFilter] = useState<string>('all');
  const [planTypeFilter, setPlanTypeFilter] = useState<'all' | 'country' | 'region'>('all');
  const [sortBy, setSortBy] = useState<'unlimited-first' | 'price-asc' | 'price-desc' | 'data-desc' | 'days-desc'>('unlimited-first');
  
  // Pagination / Display limit state for 60fps rendering of 1500+ items
  const [displayedCount, setDisplayedCount] = useState<number>(40);

  // Modal states
  const [selectedPlanForDetails, setSelectedPlanForDetails] = useState<ESimPlan | null>(null);
  const [selectedPlanForFIB, setSelectedPlanForFIB] = useState<ESimPlan | null>(null);
  const [planForCompatibilityCheck, setPlanForCompatibilityCheck] = useState<ESimPlan | null>(null);
  const [planForWhatsAppOrder, setPlanForWhatsAppOrder] = useState<ESimPlan | null>(null);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showCustomerAuth, setShowCustomerAuth] = useState(false);
  const [showCustomerOrders, setShowCustomerOrders] = useState(false);
  const [copiedPlanId, setCopiedPlanId] = useState<string | null>(null);

  const whatsappNumber = settings?.esimSettings?.whatsappNumber || '9647703330200';

  useEffect(() => {
    const unsub = customerAuthService.subscribeToAuth((user) => {
      setLocalUser(user);
    });
    return unsub;
  }, []);

  const handleOpenAuth = () => {
    if (parentOpenAuth) {
      parentOpenAuth();
    } else {
      setShowCustomerAuth(true);
    }
  };

  const handleOpenOrders = () => {
    if (parentOpenOrders) {
      parentOpenOrders();
    } else {
      setShowCustomerOrders(true);
    }
  };

  const handleBuyWithFIB = (plan: ESimPlan) => {
    setPlanForCompatibilityCheck(plan);
  };

  const handleConfirmCompatibility = () => {
    if (planForCompatibilityCheck) {
      const plan = planForCompatibilityCheck;
      setPlanForCompatibilityCheck(null);
      setSelectedPlanForFIB(plan);
    }
  };

  const handleOrderViaWhatsApp = (plan: ESimPlan) => {
    setPlanForWhatsAppOrder(plan);
  };

  // Load plans from API (with automatic fallback for static hosting / GitHub Pages)
  const loadPlans = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await esimService.fetchPlans(settings?.esimSettings);
      if (response.success && response.plans && response.plans.length > 0) {
        setPlans(response.plans);
      } else {
        setError(response.error || 'نەتوانرا زانیارییەکان باربکرێن');
      }
    } catch (err: any) {
      setError(err.message || 'هەڵەیەک ڕوویدا لە بارکردنی سیمکارتەکان');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, [settings?.esimSettings?.usdToIqdRate, settings?.esimSettings?.eurToUsdRate, settings?.esimSettings?.additionalUsdFee]);

  // Compute all available unique countries and regions from the 1520 API items
  const allAvailableDestinations = useMemo(() => {
    const map = new Map<string, { country: string; countryKu: string; count: number; isMulti: boolean }>();
    plans.forEach((p) => {
      const key = p.country;
      const ku = COUNTRY_NAMES_KU[key] || key;
      if (!map.has(key)) {
        map.set(key, { country: key, countryKu: ku, count: 1, isMulti: p.isMultiCountry });
      } else {
        map.get(key)!.count++;
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.isMulti && !b.isMulti) return -1;
      if (!a.isMulti && b.isMulti) return 1;
      return a.countryKu.localeCompare(b.countryKu, 'ku');
    });
  }, [plans]);

  // Reset pagination when search or filters change
  useEffect(() => {
    setDisplayedCount(40);
  }, [searchQuery, selectedRegionCategory, selectedDestination, destinationScope, selectedDataFilter, selectedDaysFilter, planTypeFilter, sortBy]);

  // Filter and sort plans
  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      // 1. Region category filter
      if (selectedRegionCategory !== 'all') {
        const c = plan.country.toLowerCase();
        const ku = (COUNTRY_NAMES_KU[plan.country] || '').toLowerCase();
        const rName = (plan.regionName || '').toLowerCase();
        
        if (selectedRegionCategory === 'multi') {
          if (!plan.isMultiCountry) return false;
        } else if (selectedRegionCategory === 'middle-east') {
          const isME = ['turkey', 'united arab emirates', 'saudi arabia', 'iraq', 'iran', 'jordan', 'lebanon', 'qatar', 'oman', 'kuwait', 'bahrain', 'egypt', 'israel', 'palestinian', 'middle east'].some(m => c.includes(m) || rName.includes(m));
          if (!isME) return false;
        } else if (selectedRegionCategory === 'europe') {
          const isEU = plan.isMultiCountry ? (rName.includes('europe') || rName.includes('balkan')) : [
            'georgia', 'azerbaijan', 'armenia', 'cyprus', 'greece', 'italy', 'germany', 'france', 'united kingdom', 'spain', 'netherlands', 'switzerland', 'austria', 'sweden', 'norway', 'denmark', 'finland', 'poland', 'portugal', 'belgium', 'czech', 'hungary', 'romania', 'bulgaria', 'croatia', 'serbia', 'albania', 'bosnia', 'montenegro', 'macedonia', 'ukraine', 'russia', 'belarus', 'moldova', 'slovakia', 'slovenia', 'ireland', 'iceland', 'estonia', 'latvia', 'lithuania', 'luxembourg', 'malta'
          ].some(e => c.includes(e));
          if (!isEU) return false;
        } else if (selectedRegionCategory === 'asia') {
          const isAsia = plan.isMultiCountry ? (rName.includes('asia') || rName.includes('sea') || rName.includes('cis') || rName.includes('japan')) : [
            'thailand', 'malaysia', 'singapore', 'indonesia', 'vietnam', 'philippines', 'china', 'japan', 'south korea', 'india', 'pakistan', 'bangladesh', 'sri lanka', 'nepal', 'maldives', 'cambodia', 'laos', 'hong kong', 'taiwan', 'macao', 'kazakhstan', 'uzbekistan', 'kyrgyzstan', 'mongolia', 'australia', 'new zealand'
          ].some(a => c.includes(a));
          if (!isAsia) return false;
        } else if (selectedRegionCategory === 'americas') {
          const isAmericas = plan.isMultiCountry ? (rName.includes('america') || rName.includes('latam')) : [
            'united states', 'canada', 'mexico', 'brazil', 'argentina', 'colombia', 'chile', 'peru', 'ecuador', 'bolivia', 'paraguay', 'uruguay', 'venezuela', 'costa rica', 'panama', 'dominican', 'puerto rico', 'jamaica', 'bahamas'
          ].some(am => c.includes(am));
          if (!isAmericas) return false;
        } else if (selectedRegionCategory === 'africa') {
          const isAfrica = [
            'morocco', 'tunisia', 'algeria', 'south africa', 'kenya', 'tanzania', 'nigeria', 'ghana', 'uganda', 'rwanda', 'senegal', 'mauritius', 'madagascar'
          ].some(af => c.includes(af));
          if (!isAfrica) return false;
        }
      }

      // 2. Specific destination filter with country-priority
      if (selectedDestination !== 'all') {
        const destLower = selectedDestination.toLowerCase().trim();
        const isRegionalKey = REGIONAL_DESTINATIONS.has(destLower);

        if (!isRegionalKey) {
          // It's a specific country like Turkey, UAE, Saudi, Georgia, Iran, etc.
          const isDirect = isDirectCountryMatch(plan, selectedDestination);
          const isRegional = isRegionalBundleMatch(plan, selectedDestination);

          if (destinationScope === 'direct_only') {
            if (!isDirect) return false;
          } else {
            if (!isDirect && !isRegional) return false;
          }
        } else {
          // Regional destination match (e.g. Europe, Middle East, Global)
          const matchesCountry = 
            plan.country.toLowerCase().includes(destLower) ||
            (plan.regionName && plan.regionName.toLowerCase().includes(destLower)) ||
            (COUNTRY_NAMES_KU[plan.country] && COUNTRY_NAMES_KU[plan.country].toLowerCase().includes(destLower)) ||
            (plan.countriesIncluded && plan.countriesIncluded.some(c => c.toLowerCase().includes(destLower)));
          
          if (!matchesCountry) return false;
        }
      }

      // 3. Plan type filter
      if (planTypeFilter !== 'all') {
        if (planTypeFilter === 'region' && !plan.isMultiCountry) return false;
        if (planTypeFilter === 'country' && plan.isMultiCountry) return false;
      }

      // 4. Data size filter
      if (selectedDataFilter !== 'all') {
        if (selectedDataFilter === 'unlimited') {
          if (!plan.isUnlimited) return false;
        } else {
          if (plan.isUnlimited) return false;
          const dataNum = parseFloat(plan.data) || 0;
          if (selectedDataFilter === '1' && dataNum > 1.5) return false;
          if (selectedDataFilter === '3' && (dataNum < 2 || dataNum > 3.5)) return false;
          if (selectedDataFilter === '5' && (dataNum < 4 || dataNum > 6)) return false;
          if (selectedDataFilter === '10' && (dataNum < 8 || dataNum > 12)) return false;
          if (selectedDataFilter === '20+' && dataNum < 15) return false;
        }
      }

      // 5. Days filter
      if (selectedDaysFilter !== 'all') {
        const days = plan.days;
        if (selectedDaysFilter === '1' && days !== 1) return false;
        if (selectedDaysFilter === '7' && (days < 5 || days > 10)) return false;
        if (selectedDaysFilter === '15' && (days < 12 || days > 20)) return false;
        if (selectedDaysFilter === '30' && days < 25) return false;
      }

      // 6. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const kuName = (COUNTRY_NAMES_KU[plan.country] || '').toLowerCase();
        const enCountry = plan.country.toLowerCase();
        const name = plan.displayName.toLowerCase();
        const ops = plan.operators.toLowerCase();
        const regionName = (plan.regionName || '').toLowerCase();
        const countriesList = (plan.countriesIncluded || []).join(' ').toLowerCase();

        return (
          enCountry.includes(q) ||
          kuName.includes(q) ||
          name.includes(q) ||
          ops.includes(q) ||
          regionName.includes(q) ||
          countriesList.includes(q)
        );
      }

      return true;
    }).sort((a, b) => {
      // Priority 1: Direct country packages over regional bundles when destination is selected
      if (selectedDestination !== 'all' && !REGIONAL_DESTINATIONS.has(selectedDestination.toLowerCase())) {
        const aDirect = isDirectCountryMatch(a, selectedDestination);
        const bDirect = isDirectCountryMatch(b, selectedDestination);
        if (aDirect && !bDirect) return -1;
        if (!aDirect && bDirect) return 1;
      }

      // Priority 2: Unlimited packages ALWAYS appear first
      const aUnlim = Boolean(a.isUnlimited);
      const bUnlim = Boolean(b.isUnlimited);

      if (sortBy === 'unlimited-first' || sortBy === 'price-asc' || selectedDestination !== 'all') {
        if (aUnlim && !bUnlim) return -1;
        if (!aUnlim && bUnlim) return 1;
        
        // If both are unlimited, sort by duration ascending (1 day -> 3 days -> 7 days -> 15 days -> 30 days)
        if (aUnlim && bUnlim) {
          if (a.days !== b.days) return a.days - b.days;
          return a.priceIqd - b.priceIqd;
        }
      }

      // Priority 3: User chosen sorting criteria
      if (sortBy === 'price-asc') return a.priceIqd - b.priceIqd;
      if (sortBy === 'price-desc') return b.priceIqd - a.priceIqd;
      if (sortBy === 'data-desc') {
        const aData = a.isUnlimited ? 99999 : (parseFloat(a.data) || 0);
        const bData = b.isUnlimited ? 99999 : (parseFloat(b.data) || 0);
        return bData - aData;
      }
      if (sortBy === 'days-desc') return b.days - a.days;

      // Default: sort by price ascending
      return a.priceIqd - b.priceIqd;
    });
  }, [plans, selectedRegionCategory, selectedDestination, destinationScope, planTypeFilter, selectedDataFilter, selectedDaysFilter, searchQuery, sortBy]);

  // Paginated slice
  const visiblePlans = useMemo(() => {
    return filteredPlans.slice(0, displayedCount);
  }, [filteredPlans, displayedCount]);

  const handleCopyLink = (plan: ESimPlan) => {
    const text = `${plan.displayName} - ${plan.country} | ${plan.data} ${plan.dataUnit} (${plan.days} ڕۆژ) - ${plan.priceIqd.toLocaleString()} د.ع ($${plan.priceUsd})`;
    navigator.clipboard.writeText(text);
    setCopiedPlanId(plan.id);
    setTimeout(() => setCopiedPlanId(null), 2000);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white" dir="rtl">
      
      {/* eSIM Hero Banner */}
      <section className="relative pt-32 pb-10 sm:pt-36 sm:pb-14 lg:pt-32 lg:pb-16 px-4 sm:px-6 md:px-12 overflow-hidden bg-gradient-to-b from-[#122E1F] via-[#1B402B] to-brand-bg text-white border-b border-[#D4AF37]/20">
        <div className="absolute top-0 left-0 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto flex flex-col items-center text-center relative z-10">
          
          {/* Header Tag */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#F5DF97] px-4 py-1.5 rounded-full text-xs font-black mb-4 border border-[#D4AF37]/40 shadow-sm"
          >
            <Wifi size={14} className="animate-pulse text-[#D4AF37]" />
            <span>سیمکارتی ئەلیکترۆنی نێودەوڵەتی (eSIM)</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-3xl md:text-5xl font-sans font-black text-white tracking-tight leading-tight mb-3 max-w-3xl drop-shadow"
          >
            ئینتەرنێتی خێرا بۆ زیاتر لە <span className="text-[#F5DF97] underline decoration-[#D4AF37] decoration-2">{allAvailableDestinations.length > 0 ? `${allAvailableDestinations.length} وڵات و ناوچە` : '١٥٠ وڵاتی جیهان'}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="text-emerald-100/90 text-sm md:text-base max-w-2xl font-medium leading-relaxed mb-6"
          >
            سەرجەم پاکێجەکانی سیمکارتی نێودەوڵەتی ({plans.length > 0 ? `${plans.length.toLocaleString()} پاکێج` : 'هەموو پاکێجەکان'}) لە یەک شوێن. بەبێ گۆڕینی سیمکارت لەڕێگەی کۆدی QR چالاکی بکە.
          </motion.p>

          {/* Action controls: How it works, Customer Orders, Login, Back */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-6 sm:mb-8 w-full max-w-2xl">
            {/* My Orders Button */}
            <button
              onClick={handleOpenOrders}
              className="min-h-[42px] px-3.5 sm:px-4 py-2 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] rounded-xl text-xs font-black flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag size={14} className="text-[#0d2217]" />
              <span>داواکارییەکانم</span>
            </button>

            {/* Customer User Profile or Sign In */}
            {activeUser ? (
              <div className="min-h-[42px] flex items-center gap-2 bg-black/30 border border-[#D4AF37]/40 px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#F5DF97]">
                <User size={13} className="text-[#D4AF37]" />
                <span className="max-w-[130px] truncate">{activeUser.fullName || activeUser.phoneNumber}</span>
                <button
                  onClick={() => customerAuthService.signOutCustomer()}
                  className="text-white/60 hover:text-rose-400 text-[10px] pr-1 underline cursor-pointer"
                >
                  دەرچوون
                </button>
              </div>
            ) : (
              <button
                onClick={handleOpenAuth}
                className="min-h-[42px] px-3.5 sm:px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/30 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <User size={14} className="text-[#D4AF37]" />
                <span>چوونەژوورەوە</span>
              </button>
            )}

            <button
              onClick={() => setShowHowItWorks(true)}
              className="min-h-[42px] px-3.5 sm:px-4 py-2 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] border border-[#D4AF37]/40 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <HelpCircle size={14} className="text-[#D4AF37]" />
              <span>چۆنێتی کارکردنی eSIM</span>
            </button>

            {onBackToPackages && (
              <button
                onClick={onBackToPackages}
                className="min-h-[42px] px-3.5 sm:px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Layers size={14} />
                <span>گەڕانەوە بۆ پاکێجەکان</span>
              </button>
            )}
          </div>

          {/* Search Bar & Comprehensive Destination Selector */}
          <div className="w-full max-w-4xl bg-white text-brand-text border-2 border-[#D4AF37]/40 rounded-2xl p-3.5 sm:p-4 md:p-6 shadow-2xl flex flex-col gap-3.5 sm:gap-4 text-right">
            
            {/* Region Category Navigation Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide border-b border-brand-border/60">
              {REGION_CATEGORIES.map((cat) => {
                const isActive = selectedRegionCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedRegionCategory(cat.id);
                      setSelectedDestination('all');
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      isActive 
                        ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm' 
                        : 'bg-brand-surface text-brand-muted hover:text-brand-text hover:bg-brand-surface/80'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.labelKu}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input & All Countries Dropdown Select Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Search text field (7 cols on desktop) */}
              <div className="relative md:col-span-7">
                <span className="absolute inset-y-0 right-0 pr-4 flex items-center text-brand-muted pointer-events-none">
                  <Search size={20} className="text-[#122E1F]" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بگەڕێ بۆ وڵات (تورکیا، دوبەی، ئەڵمانیا، ئەوروپا، هتد)..."
                  className="w-full bg-brand-surface border border-brand-border/80 focus:border-[#D4AF37] rounded-xl py-3.5 pr-12 pl-10 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all text-brand-text placeholder:text-brand-muted/50 text-right font-sans"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-brand-muted hover:text-brand-accent transition-colors"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Comprehensive Country Selector Dropdown (5 cols on desktop) */}
              <div className="relative md:col-span-5">
                <select
                  value={selectedDestination}
                  onChange={(e) => {
                    setSelectedDestination(e.target.value);
                    setSearchQuery('');
                  }}
                  className="w-full bg-brand-surface border border-brand-border/80 focus:border-[#D4AF37] rounded-xl py-3.5 px-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 transition-all text-brand-text text-right appearance-none cursor-pointer"
                >
                  <option value="all">🌍 هەموو وڵاتەکان ({plans.length} پاکێج)</option>
                  
                  {/* Regional packages group */}
                  <optgroup label="🌐 پاکێجە ناوچەییەکان و جیهانی (Multi-Country)">
                    {allAvailableDestinations
                      .filter(d => d.isMulti)
                      .map(d => (
                        <option key={d.country} value={d.country}>
                          🌐 {d.countryKu} ({d.count} پاکێج)
                        </option>
                      ))}
                  </optgroup>

                  {/* Individual countries group */}
                  <optgroup label="📍 وڵاتەکان بە جیا (Single Countries)">
                    {allAvailableDestinations
                      .filter(d => !d.isMulti)
                      .map(d => (
                        <option key={d.country} value={d.country}>
                          {d.countryKu} - {d.country} ({d.count} پاکێج)
                        </option>
                      ))}
                  </optgroup>
                </select>
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brand-muted">
                  <ChevronDown size={18} />
                </div>
              </div>
            </div>

            {/* Quick Popular Destination Chips */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] text-brand-muted font-bold flex items-center gap-1.5 opacity-80 mr-1">
                <Globe2 size={13} className="text-[#D4AF37]" />
                وڵاتە باوەکان بۆ گەشتیاران :
              </span>
              <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto pb-1.5 scrollbar-hide -mx-1 px-1">
                {POPULAR_QUICK_DESTINATIONS.map((dest) => {
                  const isSelected = selectedDestination === dest.id;
                  return (
                    <button
                      key={dest.id}
                      onClick={() => {
                        setSelectedDestination(dest.id);
                        setSearchQuery('');
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#122E1F] text-[#F5DF97] border-[#D4AF37] shadow-sm scale-105'
                          : 'bg-brand-surface text-brand-text border-brand-border hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span>{dest.flag}</span>
                      <span>{dest.nameKu}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sub-Filters: Data, Days, and Plan Type */}
            <div className="pt-3 border-t border-brand-border/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-right">
              
              {/* Data Filter */}
              <div>
                <label className="text-[11px] font-bold text-brand-muted block mb-1.5 flex items-center justify-between">
                  <span>قەبارەی ئینتەرنێت :</span>
                  {selectedDataFilter !== 'all' && (
                    <button 
                      onClick={() => setSelectedDataFilter('all')} 
                      className="text-[10px] text-[#D4AF37] hover:underline font-black cursor-pointer"
                    >
                      هەمووی
                    </button>
                  )}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: 'هەموو' },
                    { id: 'unlimited', label: '⚡ بێسنوور' },
                    { id: '1', label: '1 GB' },
                    { id: '3', label: '3 GB' },
                    { id: '5', label: '5 GB' },
                    { id: '10', label: '10 GB' },
                    { id: '20+', label: '20+ GB' },
                  ].map((df) => {
                    const isSelected = selectedDataFilter === df.id;
                    const isUnlim = df.id === 'unlimited';
                    return (
                      <button
                        key={df.id}
                        onClick={() => setSelectedDataFilter(df.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                          isSelected
                            ? isUnlim
                              ? 'bg-gradient-to-r from-[#D4AF37] to-[#F5DF97] text-[#0d2217] shadow-sm border border-[#D4AF37] scale-105'
                              : 'bg-[#D4AF37] text-[#0d2217] shadow-xs'
                            : isUnlim
                              ? 'bg-amber-50 text-amber-900 border border-amber-300/80 hover:bg-amber-100/80'
                              : 'bg-brand-surface text-brand-text border border-brand-border hover:bg-brand-surface/80'
                        }`}
                      >
                        {df.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Validity Days Filter */}
              <div>
                <label className="text-[11px] font-bold text-brand-muted block mb-1.5 flex items-center justify-between">
                  <span>ماوەی بەکارهێنان :</span>
                  {selectedDaysFilter !== 'all' && (
                    <button 
                      onClick={() => setSelectedDaysFilter('all')} 
                      className="text-[10px] text-[#D4AF37] hover:underline font-black cursor-pointer"
                    >
                      هەمووی
                    </button>
                  )}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['all', '1', '7', '15', '30'].map((day) => (
                    <button
                      key={day}
                      onClick={() => setSelectedDaysFilter(day)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        selectedDaysFilter === day
                          ? 'bg-[#122E1F] text-[#F5DF97] shadow-xs'
                          : 'bg-brand-surface text-brand-text border border-brand-border hover:bg-brand-surface/80'
                      }`}
                    >
                      {day === 'all' ? 'هەموو' : `${day} ڕۆژ`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sorting */}
              <div>
                <label className="text-[11px] font-bold text-brand-muted block mb-1.5">
                  ڕیزبەندی بەپێی :
                </label>
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="w-full bg-brand-surface border border-brand-border rounded-lg py-1.5 px-3 text-xs font-bold text-brand-text focus:outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  <option value="unlimited-first">⚡ سەرەتا بێسنوور (Unlimited First)</option>
                  <option value="price-asc">هەرزانترین نرخ (Price: Low to High)</option>
                  <option value="price-desc">بەرزترین نرخ (Price: High to Low)</option>
                  <option value="data-desc">زۆرترین گێگابایت (Data: High to Low)</option>
                  <option value="days-desc">درێژترین ماوە (Days: Long to Short)</option>
                </select>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* Main eSIM Grid Section */}
      <div className="max-w-7xl mx-auto px-4 md:px-12 py-10 md:py-16">
        
        {/* Header summary & Refresh */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 pb-4 border-b border-brand-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#122E1F] text-[#F5DF97] rounded-xl">
              <Smartphone size={22} />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-brand-text">
                سیمکارتە بەردەستەکان ({filteredPlans.length.toLocaleString()} پاکێج)
              </h2>
              <p className="text-xs text-brand-muted font-medium mt-0.5">
                پیشاندانی {Math.min(displayedCount, filteredPlans.length).toLocaleString()} لە کۆی {filteredPlans.length.toLocaleString()} پاکێج • نرخەکان بە دیناری عێراقی (IQD) و دۆلاری ئەمریکی ($)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {(selectedDestination !== 'all' || selectedRegionCategory !== 'all' || searchQuery || selectedDataFilter !== 'all' || selectedDaysFilter !== 'all') && (
              <button
                onClick={() => {
                  setSelectedDestination('all');
                  setSelectedRegionCategory('all');
                  setSearchQuery('');
                  setSelectedDataFilter('all');
                  setSelectedDaysFilter('all');
                }}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
              >
                <X size={14} />
                <span>پاککردنەوەی فلتەر</span>
              </button>
            )}

            <button
              onClick={loadPlans}
              disabled={isLoading}
              className="p-2.5 bg-brand-surface hover:bg-brand-surface/80 border border-brand-border rounded-xl text-brand-text text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
              title="نوێکردنەوەی نرخەکان"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">نوێکردنەوە</span>
            </button>
          </div>
        </div>

        {/* Selected Country Active Focus Banner */}
        {selectedDestination !== 'all' && (
          <div className="mb-8 bg-gradient-to-r from-amber-50/70 via-white to-white rounded-3xl p-5 md:p-6 border-2 border-[#D4AF37]/50 shadow-sm flex flex-col md:flex-row items-center justify-between gap-5 text-right">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-2xl bg-white border-2 border-[#D4AF37]/40 flex items-center justify-center text-3xl shadow-sm shrink-0">
                {selectedDestination === 'Turkey' ? '🇹🇷' : 
                 selectedDestination === 'United Arab Emirates' ? '🇦🇪' :
                 selectedDestination === 'Saudi Arabia' ? '🇸🇦' :
                 selectedDestination === 'Georgia' ? '🇬🇪' :
                 selectedDestination === 'Iran' ? '🇮🇷' :
                 selectedDestination === 'Egypt' ? '🇪🇬' :
                 selectedDestination === 'United Kingdom' ? '🇬🇧' :
                 selectedDestination === 'United States' ? '🇺🇸' :
                 selectedDestination === 'Europe' ? '🇪🇺' :
                 selectedDestination === 'Middle East' ? '🕌' : '📍'}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-black text-[#122E1F]">
                    پاکێجەکانی {COUNTRY_NAMES_KU[selectedDestination] || selectedDestination}
                  </h3>
                  <span className="bg-[#D4AF37] text-[#0d2217] text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                    <Sparkles size={12} />
                    <span>پاکێجە بێسنوورەکان (Unlimited) لە سەرەوەن</span>
                  </span>
                </div>
                <p className="text-xs text-brand-muted font-bold">
                  ⚡ {filteredPlans.filter(p => p.isUnlimited).length} پاکێجی بێسنوور • {filteredPlans.length} پاکێجی تەواو بەردەستە
                </p>
              </div>
            </div>

            {/* Scope toggle for specific single countries */}
            {!REGIONAL_DESTINATIONS.has(selectedDestination.toLowerCase()) && (
              <div className="flex items-center gap-2 bg-brand-surface p-1.5 rounded-2xl border border-brand-border w-full md:w-auto justify-center">
                <button
                  type="button"
                  onClick={() => setDestinationScope('direct_only')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    destinationScope === 'direct_only'
                      ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                      : 'text-brand-muted hover:text-brand-text'
                  }`}
                >
                  <span>📍 تەنها پاکێجی تایبەتی {COUNTRY_NAMES_KU[selectedDestination] || selectedDestination}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDestinationScope('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    destinationScope === 'all'
                      ? 'bg-[#122E1F] text-[#F5DF97] shadow-sm'
                      : 'text-brand-muted hover:text-brand-text'
                  }`}
                >
                  <span>🌐 پاکێجە ناوچەییەکان بە کۆمەڵ</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 py-12">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-brand-border shadow-sm animate-pulse flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-8 bg-gray-200 rounded" />
                  <div className="h-4 bg-gray-200 rounded w-24" />
                </div>
                <div className="h-8 bg-gray-200 rounded w-3/4" />
                <div className="h-10 bg-gray-100 rounded" />
                <div className="h-12 bg-gray-200 rounded mt-auto" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-8 text-center max-w-xl mx-auto my-8">
            <Info className="mx-auto text-rose-600 mb-3" size={36} />
            <h3 className="font-bold text-lg mb-1">کێشەیەک ڕوویدا لە بارکردنی زانیارییەکان</h3>
            <p className="text-xs mb-4">{error}</p>
            <button
              onClick={loadPlans}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
            >
              دووبارە هەوڵبدەرەوە
            </button>
          </div>
        )}

        {/* Empty Search State */}
        {!isLoading && !error && filteredPlans.length === 0 && (
          <div className="bg-white rounded-2xl p-12 border border-brand-border shadow-sm text-center max-w-lg mx-auto my-8">
            <Search className="mx-auto text-brand-muted/50 mb-3" size={44} />
            <h3 className="font-bold text-lg text-brand-text mb-1">هیچ سیمکارتێک نەدۆزرایەوە</h3>
            <p className="text-xs text-brand-muted mb-6">
              بۆ ئەو گەڕانە یان فلتەرەی هەڵتبژاردووە هیچ ئەنجامێک بەردەست نییە.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDestination('all');
                setSelectedRegionCategory('all');
                setSelectedDataFilter('all');
                setSelectedDaysFilter('all');
              }}
              className="px-5 py-2.5 bg-[#122E1F] text-[#F5DF97] rounded-xl font-bold text-xs transition-all cursor-pointer"
            >
              پاککردنەوەی گەڕان و فلتەرەکان
            </button>
          </div>
        )}

        {/* eSIM Cards Grid */}
        {!isLoading && !error && visiblePlans.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
              {visiblePlans.map((plan) => {
                const countryKu = COUNTRY_NAMES_KU[plan.country] || plan.country;
                const isCopied = copiedPlanId === plan.id;
                const whatsappUrl = esimService.getWhatsAppOrderUrl(plan, whatsappNumber);
                const isUnlimited = Boolean(plan.isUnlimited);

                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-2xl border-2 transition-all duration-300 flex flex-col justify-between overflow-hidden group relative ${
                      isUnlimited
                        ? 'bg-gradient-to-b from-amber-50/40 via-white to-white border-[#D4AF37] shadow-md hover:shadow-2xl ring-1 ring-[#D4AF37]/30'
                        : 'bg-white border-brand-border/80 hover:border-[#D4AF37] shadow-sm hover:shadow-xl'
                    }`}
                  >
                    {/* Top Bar with Country Flag, Name, and Badges */}
                    <div className="p-5 pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img 
                            src={plan.image} 
                            alt={plan.country} 
                            className="w-7 h-5 object-cover rounded shadow-sm border border-black/10 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-extrabold text-brand-text leading-tight group-hover:text-[#122E1F] transition-colors truncate">
                              {countryKu}
                            </span>
                            <span className="text-[10px] font-bold text-brand-muted/70 uppercase truncate">
                              {plan.country}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isUnlimited && (
                            <span className="text-[10px] font-black bg-gradient-to-r from-[#D4AF37] to-[#F5DF97] text-[#0d2217] px-2.5 py-0.5 rounded-full border border-[#D4AF37] shadow-2xs flex items-center gap-1">
                              <Sparkles size={11} />
                              <span>بێسنوور</span>
                            </span>
                          )}

                          {plan.isMultiCountry ? (
                            <span className="text-[10px] font-black bg-[#D4AF37]/20 text-[#0d2217] px-2 py-0.5 rounded-md border border-[#D4AF37]/40 flex items-center gap-1 shrink-0">
                              <Globe2 size={11} className="text-[#0d2217]" />
                              <span>{plan.countriesIncluded?.length ? `${plan.countriesIncluded.length} وڵات` : 'ناوچەیی'}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-black bg-[#122E1F]/10 text-[#122E1F] px-2 py-0.5 rounded-md border border-[#122E1F]/15 shrink-0">
                              یەک وڵات
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Multi-country preview banner */}
                      {plan.isMultiCountry && plan.countriesIncluded && plan.countriesIncluded.length > 1 && (
                        <div 
                          className="my-1.5 text-[10px] text-emerald-900 font-bold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200/60 truncate"
                          title={plan.countriesIncluded.map(c => COUNTRY_NAMES_KU[c] || c).join('، ')}
                        >
                          <span className="text-emerald-700">دەگرێتەوە: </span>
                          <span>{plan.countriesIncluded.slice(0, 3).map(c => COUNTRY_NAMES_KU[c] || c).join('، ')}{plan.countriesIncluded.length > 3 ? ` +${plan.countriesIncluded.length - 3} وڵاتی تر` : ''}</span>
                        </div>
                      )}

                      {/* Data Size & Duration Badge */}
                      <div className={`rounded-xl p-3.5 border my-2.5 flex items-center justify-between ${
                        isUnlimited
                          ? 'bg-amber-50/80 border-amber-200/80'
                          : 'bg-[#122E1F]/5 border-[#122E1F]/10'
                      }`}>
                        {isUnlimited ? (
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xl font-black text-[#122E1F] tracking-tight">
                                ⚡ بێسنوور
                              </span>
                            </div>
                            <span className="text-[10px] font-extrabold text-[#B28B23] tracking-wide">
                              UNLIMITED DATA
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black text-[#122E1F] tracking-tight">
                              {plan.data}
                            </span>
                            <span className="text-xs font-bold text-[#D4AF37] uppercase">
                              {plan.dataUnit}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-brand-muted bg-white px-2.5 py-1 rounded-lg border border-brand-border/60 shadow-xs">
                          <Clock size={12} className="text-[#D4AF37]" />
                          <span>{plan.days} ڕۆژ</span>
                        </div>
                      </div>

                      {/* Network Operators */}
                      <div className="flex items-center gap-2 text-[11px] font-medium text-brand-muted/80 mb-2 truncate" title={plan.operators}>
                        <Radio size={12} className="text-emerald-600 shrink-0" />
                        <span className="truncate">{plan.operators}</span>
                      </div>
                    </div>

                    {/* Pricing and Action Footer */}
                    <div className="p-5 pt-3 bg-brand-surface/40 border-t border-brand-border/60 flex flex-col gap-3">
                      
                      {/* Price in IQD & USD */}
                      <div className="flex items-baseline justify-between">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-brand-muted font-bold">نرخی کۆتایی:</span>
                          <span className="text-xl font-black text-[#122E1F] tracking-tight">
                            {plan.priceIqd.toLocaleString()} <span className="text-xs font-bold text-brand-muted">د.ع</span>
                          </span>
                        </div>

                        <div className="text-left flex flex-col items-end">
                          <span className="text-xs font-extrabold text-[#D4AF37] bg-[#D4AF37]/10 px-2.5 py-1 rounded-lg border border-[#D4AF37]/30">
                            ${plan.priceUsd}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-col gap-2 pt-1">
                        
                        {/* 1. Buy with FIB (Online Payment) */}
                        <button
                          onClick={() => handleBuyWithFIB(plan)}
                          className="w-full py-2.5 px-3 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                        >
                          <CreditCard size={15} />
                          <span>کڕین بە FIB (پارەدانی خێرا)</span>
                        </button>

                        <div className="grid grid-cols-5 gap-2">
                          {/* 2. WhatsApp Order Button (4 cols) */}
                          <button
                            type="button"
                            onClick={() => handleOrderViaWhatsApp(plan)}
                            className="col-span-4 py-2 px-3 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                          >
                            <Smartphone size={14} />
                            <span>داواکردن بە واتسئەپ</span>
                          </button>

                          {/* Details Info Button (1 col) */}
                          <button
                            onClick={() => setSelectedPlanForDetails(plan)}
                            className="col-span-1 py-2 bg-white hover:bg-brand-surface border border-brand-border text-brand-text rounded-xl flex items-center justify-center transition-all shadow-xs active:scale-95 cursor-pointer"
                            title="زانیاری زیاتر و ڕێنمایی"
                          >
                            <Info size={16} />
                          </button>
                        </div>

                      </div>

                    </div>

                  </motion.div>
                );
              })}
            </div>

            {/* Progressive Pagination Load More Buttons */}
            {filteredPlans.length > displayedCount && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-12 pb-6">
                <button
                  onClick={() => setDisplayedCount(prev => prev + 40)}
                  className="w-full sm:w-auto px-8 py-3.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] border border-[#D4AF37]/40 rounded-2xl text-sm font-black transition-all shadow-lg active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw size={16} />
                  <span>پیشاندانی ٤٠ دانەی تر ({displayedCount} لە {filteredPlans.length.toLocaleString()})</span>
                </button>

                <button
                  onClick={() => setDisplayedCount(filteredPlans.length)}
                  className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-brand-surface text-brand-text border border-brand-border rounded-2xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  پیشاندانی هەمووی بەیەکەوە ({filteredPlans.length.toLocaleString()} پاکێج)
                </button>
              </div>
            )}
          </>
        )}

      </div>

      {/* Plan Details & Setup Guide Modal */}
      <AnimatePresence>
        {selectedPlanForDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border-2 border-[#D4AF37]/40 relative text-right max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setSelectedPlanForDetails(null)}
                className="absolute top-5 left-5 p-2 rounded-full bg-brand-surface text-brand-muted hover:text-brand-text transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-6">
                <img 
                  src={selectedPlanForDetails.image} 
                  alt="" 
                  className="w-10 h-7 object-cover rounded shadow border"
                />
                <div>
                  <h3 className="text-lg font-black text-[#122E1F]">
                    {COUNTRY_NAMES_KU[selectedPlanForDetails.country] || selectedPlanForDetails.country}
                  </h3>
                  <span className="text-xs text-brand-muted font-bold">
                    {selectedPlanForDetails.displayName}
                  </span>
                </div>
              </div>

              {/* Multi-Country Included Countries Box */}
              {selectedPlanForDetails.isMultiCountry && selectedPlanForDetails.countriesIncluded?.length > 0 && (
                <div className="bg-emerald-50/80 rounded-2xl p-4 border border-emerald-200 space-y-2.5 mb-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                      <Globe2 size={15} className="text-emerald-700" />
                      وڵاتانی بەشدار لەم پاکێجەدا ({selectedPlanForDetails.countriesIncluded.length} وڵات):
                    </span>
                    <span className="text-[10px] font-extrabold bg-emerald-200/90 text-emerald-900 px-2 py-0.5 rounded">
                      سەرتاسەری
                    </span>
                  </div>
                  <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pt-1 p-1 bg-white/70 rounded-xl border border-emerald-100">
                    {selectedPlanForDetails.countriesIncluded.map((cName, idx) => (
                      <span key={idx} className="bg-white text-emerald-900 text-[11px] font-bold px-2 py-0.5 rounded-md border border-emerald-200 shadow-2xs">
                        {COUNTRY_NAMES_KU[cName] ? `${COUNTRY_NAMES_KU[cName]} (${cName})` : cName}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Specs Box */}
              <div className="bg-brand-surface rounded-2xl p-4 border border-brand-border space-y-3 mb-6">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-brand-muted font-bold">قەبارەی ئینتەرنێت:</span>
                  <span className="font-extrabold text-[#122E1F]">{selectedPlanForDetails.data} {selectedPlanForDetails.dataUnit}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-brand-muted font-bold">ماوەی کارکردن:</span>
                  <span className="font-extrabold text-[#122E1F]">{selectedPlanForDetails.days} ڕۆژ</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-brand-muted font-bold">هێڵە پەیوەندیدارەکان:</span>
                  <span className="font-extrabold text-[#122E1F]">{selectedPlanForDetails.operators}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-brand-muted font-bold">ڕێکخستنی APN:</span>
                  <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-brand-border">{selectedPlanForDetails.apn || 'plus'}</span>
                </div>
                <div className="flex justify-between items-center text-xs pt-2 border-t border-brand-border">
                  <span className="text-brand-muted font-bold">نرخی تەواو:</span>
                  <span className="font-black text-[#122E1F] text-sm">
                    {selectedPlanForDetails.priceIqd.toLocaleString()} د.ع (${selectedPlanForDetails.priceUsd})
                  </span>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-[#122E1F]/5 rounded-2xl p-4 border border-[#122E1F]/10 mb-6 text-xs text-[#122E1F] space-y-2">
                <div className="font-extrabold flex items-center gap-1.5">
                  <QrCode size={16} className="text-[#D4AF37]" />
                  <span>شێوازی بەدەستهێنان و چالاککردن:</span>
                </div>
                <p className="leading-relaxed text-brand-muted">
                  ١. دوای داواکردن لە واتسئەپ، کۆدی QR تایبەت بە سیمکارتەکەت بۆ دەنێردرێت.<br/>
                  ٢. بچۆ بەشی Settings &gt; Cellular &gt; Add eSIM لە مۆبایلەکەت و کۆدەکە سکان بکە.<br/>
                  ٣. کاتێک دەگەیتە وڵاتی مەبەست Data Roaming بکەرەوە بۆ دەستپێکردنی ئینتەرنێت.
                </p>
              </div>

              {/* Modal Buttons */}
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    const currentPlan = selectedPlanForDetails;
                    setSelectedPlanForDetails(null);
                    handleBuyWithFIB(currentPlan);
                  }}
                  className="w-full py-3.5 bg-[#D4AF37] hover:bg-[#B28B23] text-[#0d2217] rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <CreditCard size={18} />
                  <span>کڕین لە ماڵپەڕ بە FIB (First Iraqi Bank)</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const currentPlan = selectedPlanForDetails;
                      setSelectedPlanForDetails(null);
                      handleOrderViaWhatsApp(currentPlan);
                    }}
                    className="flex-1 py-2.5 bg-[#122E1F] hover:bg-[#1B402B] text-[#F5DF97] rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                  >
                    <Smartphone size={15} />
                    <span>داواکردنی ڕاستەوخۆ لە واتسئەپ</span>
                  </button>
                  <button
                    onClick={() => handleCopyLink(selectedPlanForDetails)}
                    className="px-4 py-2.5 bg-brand-surface hover:bg-brand-surface/80 text-brand-text rounded-xl font-bold text-xs border border-brand-border transition-all cursor-pointer"
                  >
                    {copiedPlanId === selectedPlanForDetails.id ? 'کۆپیکرا!' : 'کۆپیکردن'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* eSIM Device Compatibility & Responsibility Warning Modal */}
      <AnimatePresence>
        {planForCompatibilityCheck && (
          <ESimCompatibilityModal
            isOpen={!!planForCompatibilityCheck}
            plan={planForCompatibilityCheck}
            onClose={() => setPlanForCompatibilityCheck(null)}
            onConfirm={handleConfirmCompatibility}
          />
        )}
      </AnimatePresence>

      {/* WhatsApp Order Modal (Guarantees zero data loss) */}
      <AnimatePresence>
        {planForWhatsAppOrder && (
          <WhatsAppOrderModal
            isOpen={!!planForWhatsAppOrder}
            plan={planForWhatsAppOrder}
            currentUser={activeUser}
            whatsappNumber={whatsappNumber}
            onClose={() => setPlanForWhatsAppOrder(null)}
            onOrderPlaced={(order) => {
              // Order recorded in Firestore!
            }}
          />
        )}
      </AnimatePresence>

      {/* FIB Payment Modal */}
      <AnimatePresence>
        {selectedPlanForFIB && (
          <FIBPaymentModal
            isOpen={!!selectedPlanForFIB}
            plan={selectedPlanForFIB}
            settings={settings || null}
            currentUser={activeUser}
            onClose={() => setSelectedPlanForFIB(null)}
            onOpenAuth={() => {
              setShowCustomerAuth(true);
            }}
            onOrderCreated={(order) => {
              setSelectedPlanForFIB(null);
              setShowCustomerOrders(true);
            }}
            onViewOrders={() => {
              setSelectedPlanForFIB(null);
              setShowCustomerOrders(true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Customer Auth Modal (Phone & Password) */}
      <AnimatePresence>
        {showCustomerAuth && (
          <CustomerAuthModal
            isOpen={showCustomerAuth}
            onClose={() => setShowCustomerAuth(false)}
            onSuccess={(user) => {
              setLocalUser(user);
              setShowCustomerAuth(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Customer Orders Modal */}
      <AnimatePresence>
        {showCustomerOrders && (
          <CustomerOrdersModal
            isOpen={showCustomerOrders}
            onClose={() => setShowCustomerOrders(false)}
            currentUser={activeUser}
            settings={settings}
            onOpenAuth={() => setShowCustomerAuth(true)}
          />
        )}
      </AnimatePresence>

      {/* How it works modal */}
      <AnimatePresence>
        {showHowItWorks && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 shadow-2xl border-2 border-[#D4AF37]/40 relative text-right"
            >
              <button
                onClick={() => setShowHowItWorks(false)}
                className="absolute top-5 left-5 p-2 rounded-full bg-brand-surface text-brand-muted hover:text-brand-text transition-colors"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-[#122E1F] text-[#F5DF97] rounded-2xl">
                  <Wifi size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-[#122E1F]">eSIM چییە و چۆن کاردەکات؟</h3>
                  <span className="text-xs text-brand-muted font-bold">سیمکارتی دیجیتاڵی بۆ گەشتیارانی کۆچ تراڤڵ</span>
                </div>
              </div>

              <div className="space-y-4 text-xs text-brand-text leading-relaxed mb-6">
                <div className="p-4 bg-brand-surface rounded-2xl border border-brand-border">
                  <h4 className="font-extrabold text-[#122E1F] text-sm mb-1">چی پێویستە بۆ کارکردنی eSIM؟</h4>
                  <p className="text-brand-muted">
                    مۆبایلەکەت پێویستە پشتگیری لە تەکنەلۆژیای eSIM بکات (زۆربەی مۆبایلەکانی iPhone XS و بەرەو سەرەوە، Samsung Galaxy S20 و بەرەو سەرەوە، Google Pixel).
                  </p>
                </div>

                <div className="p-4 bg-brand-surface rounded-2xl border border-brand-border">
                  <h4 className="font-extrabold text-[#122E1F] text-sm mb-1">هەنگاوەکانی چالاککردن:</h4>
                  <ul className="list-disc list-inside space-y-1.5 text-brand-muted">
                    <li>پاکێجی وڵاتی مەبەست لە لیستەکەی سەرەوە هەڵبژێرە و کڕین بە FIB یان لە واتسئەپ داوای بکە.</li>
                    <li>دوای ناردنی پسوولە و پەسەندکردنی، کۆدی تایبەتت پێ دەدرێت.</li>
                    <li>سیمکارتەکە لە ڕێکخستنی مۆبایلەکەت کارا بکە.</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setShowHowItWorks(false)}
                className="w-full py-3 bg-[#122E1F] text-[#F5DF97] rounded-xl font-extrabold text-xs transition-all shadow-md cursor-pointer"
              >
                تێگەیشتم، دەستپێکردن
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
