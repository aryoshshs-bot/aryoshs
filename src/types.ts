/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HotelOption {
  id: string;
  name: string;
  stars?: number;
  adultPrice: number;
  childWithBedPrice?: number;
  childNoBedPrice?: number;
  infantPrice?: number;
  singlePrice?: number;
  notes?: string;
}

export interface PDFMetadata {
  id: string;
  title: string;
  url: string;
  thumbnail?: string; // Data URL or external link
  uploadDate: number; // Timestamp
  size?: number; // In bytes
  authorId: string;
  isEidPackage?: boolean;
  panelTag?: string; // Target panel tag
  adultPrice?: number;
  childPrice?: number;
  childNoBedPrice?: number;
  singlePrice?: number;
  infantPrice?: number;
  currency?: string;
  views?: number; // View count for each package
  hotels?: HotelOption[]; // List of hotels & prices for this package
  whatsappNumber?: string; // Optional WhatsApp phone number for booking
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'public';
}

export interface Panel {
  id: string;
  title: string;
  text: string;
  color: string;
  iconUrl?: string;
  isActive: boolean;
  tag: string;
  customLink?: string; // Custom external link for this specific panel
}

export interface ESimPlan {
  id: string;
  name: string;
  displayName: string;
  country: string;
  countryIso2: string;
  iso3: string;
  image: string;
  data: string;
  dataUnit: string;
  days: number;
  operators: string;
  apn?: string;
  planType: 'country' | 'region';
  isMultiCountry: boolean;
  regionName?: string;
  countriesIncluded: string[];
  rawPrice: number;
  rawCurrency: string;
  priceUsd: number;
  priceIqd: number;
}

export interface ESimSettings {
  whatsappNumber?: string;
  usdToIqdRate?: number;
  eurToUsdRate?: number;
  additionalUsdFee?: number;
}

export interface AppSettings {
  showAnnouncement: boolean;
  announcementText: string;
  announcementTitle: string;
  announcementColor?: string;
  announcementIconUrl?: string;
  announcementLink?: string; // Optional custom link for default announcement/Eid panel
  panels?: Panel[];
  esimSettings?: ESimSettings;
}
