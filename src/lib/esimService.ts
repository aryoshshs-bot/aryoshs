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

export const esimService = {
  /**
   * Fetch all eSIM plans with server-side price conversion
   */
  async fetchPlans(): Promise<ESimApiResponse> {
    try {
      const response = await fetch('/api/esim/plans');
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }
      const data: ESimApiResponse = await response.json();
      return data;
    } catch (error: any) {
      console.error('Failed to fetch eSIM plans:', error);
      return {
        success: false,
        count: 0,
        plans: [],
        error: error.message || 'نەتوانرا لیستەی سیمکارتەکان بهێنرێت.',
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
  getWhatsAppOrderUrl(plan: ESimPlan, whatsappNumber: string = '9647703330200'): string {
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

    const message = `سڵاو کۆچ تراڤڵ، دەمەوێت سیمکارتی نێودەوڵەتی (eSIM) داوا بکەم:
${locationLine}
📶 قەبارەی ئینتەرنێت: ${plan.data} ${plan.dataUnit}
⏳ ماوە: ${plan.days} ڕۆژ
💵 نرخ: ${plan.priceIqd.toLocaleString()} د.ع ($${plan.priceUsd})
📡 هێڵەکان: ${plan.operators}
کۆدی پاکێج: ${plan.id}`;

    return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
  }
};
