/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESimPlan } from '../types';

export interface ESimApiResponse {
  success: boolean;
  count: number;
  plans: ESimPlan[];
  rates?: {
    eurToUsd: number;
    usdToIqd: number;
    additionalUsdFee: number;
  };
  error?: string;
}

export const COUNTRY_NAMES_KU: Record<string, string> = {
  // --- Middle East & Gulf (ڕۆژهەڵاتی ناوەڕاست و کەنداو) ---
  'Turkey': 'تورکیا',
  'United Arab Emirates': 'ئیمارات (دوبەی)',
  'Saudi Arabia': 'عەرەبستانی سعودی',
  'Iraq': 'عێراق',
  'Iran': 'ئێران',
  'Jordan': 'ئوردن',
  'Lebanon': 'لوبنان',
  'Qatar': 'قەتەر',
  'Oman': 'عومان',
  'Kuwait': 'کووەیت',
  'Bahrain': 'بەحرەین',
  'Egypt': 'میسر',
  'Palestinian Territory': 'فەلەستین',
  'Israel': 'ئیسرائیل',

  // --- Europe (ئەوروپا) ---
  'Georgia': 'گورجستان',
  'Azerbaijan': 'ئازەربایجان',
  'Armenia': 'ئەرمینیا',
  'Cyprus': 'قوبرس',
  'Greece': 'یۆنان',
  'Italy': 'ئیتاڵیا',
  'Germany': 'ئەڵمانیا',
  'France': 'فەرەنسا',
  'United Kingdom': 'بەریتانیا',
  'Spain': 'ئیسپانیا',
  'Netherlands': 'هۆڵەندا',
  'Switzerland': 'سویسرا',
  'Austria': 'نەمسا',
  'Sweden': 'سوید',
  'Norway': 'نەرویژ',
  'Denmark': 'دانیمارک',
  'Finland': 'فینلەندا',
  'Poland': 'پۆڵەندا',
  'Portugal': 'پورتوگال',
  'Belgium': 'بەلجیکا',
  'Czech Republic': 'کۆماری چیک',
  'Hungary': 'مەجەڕستان (هەنگاریا)',
  'Romania': 'ڕۆمانیا',
  'Bulgaria': 'بولگاریا',
  'Croatia': 'کرواتیا',
  'Serbia': 'سڕبیا',
  'Albania': 'ئەلبانیا',
  'Bosnia and Herzegovina': 'بۆسنە و هەرزەگۆڤینا',
  'Montenegro': 'مۆنتینیگرۆ',
  'Macedonia': 'مەقدۆنیا',
  'Ukraine': 'ئۆکراینا',
  'Russia': 'ڕووسیا',
  'Russian Federation': 'ڕووسیا',
  'Belarus': 'بێلاڕووس',
  'Moldova': 'مۆڵدۆڤا',
  'Slovakia': 'سلۆڤاکیا',
  'Slovenia': 'سلۆڤینیا',
  'Ireland': 'ئیرلەندا',
  'Iceland': 'ئایسلەندا',
  'Estonia': 'ئیستۆنیا',
  'Latvia': 'لاتیڤیا',
  'Lithuania': 'لیتوانیا',
  'Luxembourg': 'لوکسمبۆرگ',
  'Malta': 'ماڵتا',
  'Andorra': 'ئەندۆرا',
  'Liechtenstein': 'لیختنشتاین',
  'Gibraltar': 'جەبەل تاریق',
  'Faroe Islands': 'دوورگەکانی فارۆ',

  // --- Asia & Pacific (ئاسیا و پاسیفیک) ---
  'Thailand': 'تایلەند',
  'Malaysia': 'مالیزیا',
  'Singapore': 'سینگاپور',
  'Indonesia': 'ئیندۆنیزیا',
  'Vietnam': 'ڤێتنام',
  'Philippines': 'فیلیپین',
  'China': 'چین',
  'Japan': 'ژاپۆن',
  'South Korea': 'کۆریای باشوور',
  'India': 'هیندستان',
  'Pakistan': 'پاکستان',
  'Bangladesh': 'بەنگلادیش',
  'Sri Lanka': 'سریلانکا',
  'Nepal': 'نیپاڵ',
  'Maldives': 'ماڵدیڤ',
  'Cambodia': 'کەمبۆدیا',
  'Laos': 'لاوس',
  'Hong Kong': 'هۆنگ کۆنگ',
  'Taiwan': 'تایوان',
  'Macao China': 'ماکاو',
  'Kazakhstan': 'کازاخستان',
  'Uzbekistan': 'ئۆزبەکستان',
  'Kyrgyzstan': 'قیرغیزستان',
  'Mongolia': 'مۆنگۆلیا',
  'Australia': 'ئوسترالیا',
  'New Zealand': 'نیوزلەندا',
  'Fiji': 'فیجی',
  'Guam': 'گوام',
  'Afghanistan': 'ئەفغانستان',

  // --- Americas & Caribbean (ئەمریکاکان) ---
  'United States': 'ویلایەتە یەکگرتووەکان (ئەمریکا)',
  'Canada': 'کەنەدا',
  'Mexico': 'مەکسیک',
  'Brazil': 'بەڕازیل',
  'Argentina': 'ئەرژەنتین',
  'Colombia': 'کۆڵۆمبیا',
  'Chile': 'چیلی',
  'Peru': 'پێرۆ',
  'Ecuador': 'ئیکوادۆر',
  'Bolivia': 'بۆلیڤیا',
  'Paraguay': 'پاراگوای',
  'Uruguay': 'ئۆرۆگوای',
  'Venezuela': 'ڤەنزوێلا',
  'Costa Rica': 'کۆستاریکا',
  'Panama': 'پەنەما',
  'Dominican Republic': 'کۆماری دۆمینیکان',
  'Puerto Rico': 'پۆرتۆ ڕیکۆ',
  'Jamaica': 'جامایکا',
  'Bahamas': 'باهاماس',
  'Barbados': 'باربادۆس',
  'Guatemala': 'گواتیمالا',
  'Honduras': 'هۆندۆراس',
  'El Salvador': 'ئێل سەلڤادۆر',
  'Nicaragua': 'نیکاراگوا',
  'Belize': 'بێلیز',
  'Anguilla': 'ئەنگویلا',
  'Antigua and Barbuda': 'ئانتیگوا و باربودا',
  'British Virgin Islands': 'دوورگەکانی ڤێرجینی بەریتانی',
  'Cayman Islands': 'دوورگەکانی کایمان',
  'Dominica': 'دۆمینیکا',
  'Grenada': 'گرینادا',
  'Guadeloupe': 'گوادێلوپ',
  'Montserrat': 'مۆنتسێرات',
  'Netherlands Antilles': 'ئەنتیلی هۆڵەندی',
  'Saint Kitts and Nevis': 'سەینت کیتس و نێڤیس',
  'Saint Lucia': 'سەینت لووسیا',
  'Saint Vincent and Grenadines': 'سەینت ڤینسێنت',
  'Turks and Caicos Islands': 'دوورگەکانی تورکس و کایکۆس',
  'French Guiana': 'گویانای فەرەنسی',

  // --- Africa (ئەفریقا) ---
  'Morocco': 'مەغریب',
  'Tunisia': 'تونسی',
  'Algeria': 'جەزائیر',
  'South Africa': 'ئەفریقای باشوور',
  'Kenya': 'کینیا',
  'Tanzania': 'تانزانیا',
  'Nigeria': 'نێجیریا',
  'Ghana': 'غانا',
  'Uganda': 'ئۆگەندا',
  'Rwanda': 'ڕواندا',
  'Senegal': 'سینیگال',
  'Mauritius': 'مۆریشیۆس',
  'Madagascar': 'ماداگاسکار',
  'Cape Verde': 'کەیپ ڤێرد',
  'Chad': 'چاد',
  'Congo Dem. Rep': 'کۆنگۆی دیموکرات',
  'Congo Republic': 'کۆماری کۆنگۆ',
  'Gabon': 'گابۆن',
  'Malawi': 'مەلاوی',
  'Niger': 'نیجەر',
  'Reunion': 'ڕیۆنیۆن',

  // --- Regional Multi-Country Packages (پاکێجە فرە-وڵات و هەرێمییەکان) ---
  'Europe': 'ئەوروپا (سەرتاسەری ئەوروپا)',
  'Middle East': 'ڕۆژهەڵاتی ناوەڕاست (Middle East)',
  'North America': 'ئەمریکای باکوور (ئەمریکا، کەنەدا، مەکسیک)',
  'Balkans': 'وڵاتانی بەڵکان (Balkans)',
  'Asia Pacific': 'ئاسیا و پاسیفیک (Asia Pacific)',
  'Southeast Asia (SEA)': 'باشووری ڕۆژهەڵاتی ئاسیا (SEA)',
  'Asia': 'ئاسیا (Asia)',
  'Global': 'جیهانی (سەرتاسەری جیهان)',
  'Global Lite': 'جیهانی لایت (سەرتاسەری جیهان)',
  'Global Package': 'جیهانی (سەرتاسەری جیهان)',
  'Latin America': 'ئەمریکای لاتین (LATAM)',
  'LATAM': 'ئەمریکای لاتین (LATAM)',
  'CIS (Eurasia)': 'وڵاتانی سەربەخۆی هاوبەش (CIS Eurasia)',
  'CIS': 'وڵاتانی سەربەخۆی هاوبەش (CIS)',
  'Japan & South Korea': 'ژاپۆن و کۆریای باشوور',
};

export const YESIM_DEFAULT_API_TOKEN = 'c6062bd4-af3d-4ef3-a730-39abeb01e449-69bd845c-03b6-48d8-a849-b3372dcf9658';

/**
 * Transforms raw Yesim API plans into strongly-typed ESimPlan objects
 * with dynamic currency conversion and regional metadata.
 */
export function transformRawYesimPlans(
  rawPlans: any[],
  options?: {
    usdToIqdRate?: number;
    eurToUsdRate?: number;
    additionalUsdFee?: number;
  }
): ESimPlan[] {
  const usdToIqdRate = options?.usdToIqdRate || 1450;
  const eurToUsdRate = options?.eurToUsdRate || 1.08;
  const additionalUsdFee = options?.additionalUsdFee !== undefined ? options.additionalUsdFee : 5;

  return rawPlans.map((p: any) => {
    const rawPriceNum = parseFloat(p.price) || 0;
    const rawCurrency = (p.currency || 'EUR').toUpperCase();

    let priceUsd = rawPriceNum;
    if (rawCurrency === 'EUR') {
      priceUsd = (rawPriceNum * eurToUsdRate) + additionalUsdFee;
    } else {
      priceUsd = rawPriceNum + additionalUsdFee;
    }

    priceUsd = Math.round(priceUsd * 100) / 100;

    const exactIqd = priceUsd * usdToIqdRate;
    const priceIqd = Math.round(exactIqd / 250) * 250;

    const cleanName = (p.name || '')
      .replace(/_\d{8,}$/, '')
      .replace(/_/g, ' ')
      .trim();

    const rawCountriesIncluded = (p.countries_included || '').trim();
    const countriesList = rawCountriesIncluded
      ? rawCountriesIncluded.split(',').map((c: string) => c.trim()).filter(Boolean)
      : (p.countryIso2 ? [p.countryIso2] : []);

    const isMultiCountry = (p.plan_type === 'region') || (countriesList.length > 1);

    let regionName = '';
    let displayCountry = rawCountriesIncluded || p.countryIso2 || 'International';

    if (isMultiCountry) {
      const nameWithoutData = cleanName
        .replace(/\b\d+(\.\d+)?\s*(GB|MB)\b/gi, '')
        .replace(/\b\d+\s*days?\s*unlim\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      const lower = nameWithoutData.toLowerCase();
      if (lower.includes('middle east')) regionName = 'Middle East';
      else if (lower.includes('europe')) regionName = 'Europe';
      else if (lower.includes('north america')) regionName = 'North America';
      else if (lower.includes('balkan')) regionName = 'Balkans';
      else if (lower.includes('asia pacific')) regionName = 'Asia Pacific';
      else if (lower.includes('sea')) regionName = 'Southeast Asia (SEA)';
      else if (lower.includes('asia')) regionName = 'Asia';
      else if (lower.includes('global lite')) regionName = 'Global Lite';
      else if (lower.includes('global')) regionName = 'Global';
      else if (lower.includes('latam') || lower.includes('latin')) regionName = 'Latin America';
      else if (lower.includes('cis')) regionName = 'CIS (Eurasia)';
      else if (lower.includes('japan') && countriesList.includes('South Korea')) regionName = 'Japan & South Korea';
      else regionName = nameWithoutData || 'Regional';

      displayCountry = regionName;
    }

        const rawDataStr = String(p.data || '').toLowerCase().trim();
        const rawUnitStr = String(p.data_unit || '').toLowerCase().trim();
        const rawNameStr = String(p.name || '').toLowerCase().trim();
        const cleanNameLower = cleanName.toLowerCase();

        const isUnlimited = 
          rawDataStr.includes('unlim') ||
          rawDataStr.includes('infinity') ||
          rawDataStr === '999' ||
          rawDataStr === '1000' ||
          rawUnitStr.includes('unlim') ||
          rawNameStr.includes('unlim') ||
          rawNameStr.includes('unlimited') ||
          cleanNameLower.includes('unlim') ||
          cleanNameLower.includes('unlimited');

        let dataDisplay = p.data || '1';
        let unitDisplay = p.data_unit || 'GB';
        if (isUnlimited) {
          dataDisplay = 'بێسنوور (Unlimited)';
          unitDisplay = 'ئینتەرنێت';
        }

    return {
      id: p.id,
      name: p.name,
      displayName: cleanName || `${displayCountry} ${dataDisplay} ${unitDisplay}`,
      country: displayCountry,
      countryIso2: p.countryIso2 || '',
      iso3: p.iso3 || '',
      image: p.image || (isMultiCountry ? 'https://cdn.yesim.app/flags/region/GLOBAL.png' : `https://cdn.yesim.app/flags/${p.iso3 || 'GLO'}.png`),
      data: dataDisplay,
      dataUnit: unitDisplay,
      days: parseInt(p.days, 10) || 7,
      operators: p.operators || 'Local 4G/5G Network',
      apn: p.apn || 'plus',
      planType: (isMultiCountry ? 'region' : (p.plan_type || 'country')),
      isMultiCountry,
      isUnlimited,
      regionName: regionName || undefined,
      countriesIncluded: countriesList,
      rawPrice: rawPriceNum,
      rawCurrency: rawCurrency,
      priceUsd: priceUsd,
      priceIqd: priceIqd,
    };
  });
}

export const esimService = {
  /**
   * Fetch all eSIM plans.
   * Supports Express full-stack proxy (/api/esim/plans) AND client-side fallback for GitHub Pages/static hosting.
   */
  async fetchPlans(options?: {
    usdToIqdRate?: number;
    eurToUsdRate?: number;
    additionalUsdFee?: number;
  }): Promise<ESimApiResponse> {
    const usdToIqdRate = options?.usdToIqdRate || 1450;
    const eurToUsdRate = options?.eurToUsdRate || 1.08;
    const additionalUsdFee = options?.additionalUsdFee !== undefined ? options.additionalUsdFee : 5;

    const cacheKey = `esim_cached_plans_v2_${usdToIqdRate}_${eurToUsdRate}_${additionalUsdFee}`;

    // 1. Try local server API route (used when running full-stack / container)
    try {
      const query = new URLSearchParams({
        usdToIqd: String(usdToIqdRate),
        eurToUsd: String(eurToUsdRate),
        additionalFee: String(additionalUsdFee),
      });

      const response = await fetch(`/api/esim/plans?${query.toString()}`);
      const contentType = response.headers.get('content-type') || '';

      // Check if response is valid JSON and not static HTML fallback (which happens on GitHub Pages / static hosts)
      if (response.ok && contentType.includes('application/json')) {
        const text = await response.text();
        if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
          const data: ESimApiResponse = JSON.parse(text);
          if (data.success && Array.isArray(data.plans) && data.plans.length > 0) {
            // Save to localStorage for instant offline access
            try {
              localStorage.setItem(cacheKey, JSON.stringify({
                timestamp: Date.now(),
                plans: data.plans,
              }));
            } catch (e) {
              // Ignore storage quota
            }
            return data;
          }
        }
      }
    } catch (serverErr) {
      console.warn('[eSIM] Server endpoint unavailable or returned HTML (static host detected). Falling back to direct client-side Yesim API...');
    }

    // 2. Direct client-side fetch from Yesim / Izisim API (Works 100% on GitHub Pages, Vercel, Netlify, etc.)
    try {
      const directUrl = `https://api.izisim.app/plans?token=${encodeURIComponent(YESIM_DEFAULT_API_TOKEN)}`;
      const res = await fetch(directUrl, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error(`Yesim API returned HTTP ${res.status}`);
      }

      const rawData = await res.json();
      if (!Array.isArray(rawData)) {
        throw new Error('Invalid response structure from eSIM API');
      }

      const transformedPlans = transformRawYesimPlans(rawData, {
        usdToIqdRate,
        eurToUsdRate,
        additionalUsdFee,
      });

      // Save to localStorage cache
      try {
        localStorage.setItem(cacheKey, JSON.stringify({
          timestamp: Date.now(),
          plans: transformedPlans,
        }));
      } catch (e) {
        // Ignore quota
      }

      return {
        success: true,
        count: transformedPlans.length,
        plans: transformedPlans,
      };
    } catch (directErr: any) {
      console.error('[eSIM] Direct Yesim API fetch failed:', directErr);

      // 3. Fallback to localStorage cache if network is offline
      try {
        const cachedStr = localStorage.getItem(cacheKey) || localStorage.getItem('esim_cached_plans_v1');
        if (cachedStr) {
          const cachedObj = JSON.parse(cachedStr);
          if (cachedObj && Array.isArray(cachedObj.plans) && cachedObj.plans.length > 0) {
            return {
              success: true,
              count: cachedObj.plans.length,
              plans: cachedObj.plans,
            };
          }
        }
      } catch (cacheErr) {
        // Ignore
      }

      return {
        success: false,
        count: 0,
        plans: [],
        error: 'نەتوانرا پەیوەندی بە سێرڤەری سیمکارتەکانەوە بکرێت. تکایە دڵنیابە لە هێڵی ئینتەرنێتەکەت و دووبارە هەوڵبدەرەوە.',
      };
    }
  },

  /**
   * Translate or get clean localized country/region name
   */
  getLocalizedCountry(countryName: string): { ku: string; en: string } {
    const clean = countryName.trim();
    const ku = COUNTRY_NAMES_KU[clean] || clean;
    return { ku, en: clean };
  },

  /**
   * Generate WhatsApp order link with structured booking message
   */
  getWhatsAppOrderUrl(
    plan: ESimPlan, 
    whatsappNumber: string = '9647703330200',
    orderDetails?: { referenceCode?: string; customerName?: string; customerPhone?: string }
  ): string {
    let cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
    // If entered as local Iraqi mobile number like 07703330200 or 7703330200, format with 964 prefix
    if (cleanNumber.startsWith('0770') || cleanNumber.startsWith('0750') || cleanNumber.startsWith('0780')) {
      cleanNumber = '964' + cleanNumber.substring(1);
    } else if (cleanNumber.startsWith('770') || cleanNumber.startsWith('750') || cleanNumber.startsWith('780')) {
      cleanNumber = '964' + cleanNumber;
    }
    const countryNameKu = COUNTRY_NAMES_KU[plan.country] || plan.country;
    
    const locationLine = plan.isMultiCountry
      ? `📍 پاکێجی فرە-وڵات / ناوچەیی: ${countryNameKu} (${plan.country})${plan.countriesIncluded?.length ? ` - [${plan.countriesIncluded.length} وڵات دەگرێتەوە]` : ''}`
      : `📍 وڵات: ${countryNameKu} (${plan.country})`;

    const refLine = orderDetails?.referenceCode ? `\n📌 کۆدی داواکاری (Reference Code): ${orderDetails.referenceCode}` : '';
    const userLine = orderDetails?.customerName ? `\n👤 ناوی کڕیار: ${orderDetails.customerName}` : '';
    const phoneLine = orderDetails?.customerPhone ? `\n📱 ژمارەی مۆبایل: ${orderDetails.customerPhone}` : '';

    const message = `سڵاو کۆچ تراڤڵ، دەمەوێت سیمکارتی نێودەوڵەتی (eSIM) داوا بکەم:${refLine}${userLine}${phoneLine}
${locationLine}
📶 قەبارەی ئینتەرنێت: ${plan.data} ${plan.dataUnit}
⏳ ماوە: ${plan.days} ڕۆژ
💵 نرخ: ${plan.priceIqd.toLocaleString()} د.ع ($${plan.priceUsd})
📡 هێڵەکان: ${plan.operators}
کۆدی پاکێج: ${plan.id}`;

    return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
  }
};
