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
  isUnlimited?: boolean;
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

export interface FIBSettings {
  qrCodeUrl?: string; // Base64 data URL or image link for FIB QR Code
  recipientName?: string; // e.g. "Coach Travel / کۆچ تراڤڵ"
  accountNumber?: string; // e.g. FIB IBAN or account ID
  instructions?: string;
}

export interface ESimOrder {
  id: string;
  referenceCode: string; // e.g. "CT-849201"
  userId: string;
  userName: string;
  userPhone: string;
  planId: string;
  planName: string;
  planCountry: string;
  planData: string;
  planDays: number;
  priceIqd: number;
  priceUsd: number;
  originalPriceIqd?: number;
  originalPriceUsd?: number;
  voucherCode?: string;
  discountPercentage?: number;
  discountIqd?: number;
  receiptUrl: string; // Base64 or image URL
  paymentMethod?: 'fib' | 'whatsapp';
  status: 'pending' | 'approved' | 'declined';
  createdAt: number;
  updatedAt?: number;
  declineReason?: string;
  adminNotes?: string;
  esimCode?: string;
}

export interface ESimVoucher {
  id: string;
  code: string; // e.g. "COACH10", "SUMMER20"
  discountPercentage: number; // e.g. 10 for 10%, 25 for 25%
  isActive: boolean;
  maxUses?: number; // optional limit on total uses
  usedCount: number;
  expiresAt?: number | null; // optional expiration timestamp
  createdAt: number;
  description?: string; // e.g. "Summer Promo 2026"
  minOrderAmountIqd?: number;
}

export interface CustomerUser {
  id: string;
  phoneNumber: string;
  fullName: string;
  createdAt: number;
  password?: string;
  notes?: string;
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
  fibSettings?: FIBSettings;
}

export interface EmployeeVerification {
  id: string; // unique ID e.g. "emp_1726580000" or code
  code: string; // Verification code e.g. "CT-EMP-849201"
  fullName: string; // Full legal or known employee name
  roleTitle?: string; // Job title / Position e.g. "کارمەندی تکت و فڕۆکەوانی", "ڕێبەری گەشتەکان"
  department?: string; // Department e.g. "بەشی تکت و فڕۆکەوانی", "بەشی گەشتوگوزار"
  phone?: string; // Optional phone
  email?: string; // Optional email
  status: 'active' | 'inactive'; // Active employee vs suspended/former
  issuedDate: number; // Timestamp
  notes?: string; // Internal admin notes
  verifiedBy?: string; // "کۆمپانیای کۆچ تراڤڵ (Coach Travel Management)"
}

export type SpinPrizeType = 'smartphone' | 'cashback' | 'nothing';

export interface SpinWheelCode {
  id: string;
  code: string;
  isUsed: boolean;
  createdAt: number;
  usedAt?: number;
  prize?: 'nothing' | 'cashback';
  prizeLabel?: string;
  note?: string;
  customerName?: string;
}

export interface SpinWheelMeta {
  cashbackClaimed: boolean;
  cashbackWinnerCode?: string;
  cashbackWinnerName?: string;
  cashbackWinnerAt?: number;
  totalSpins: number;
}

export interface QistStaffAccount {
  id: string;
  username: string;
  fullName: string;
  passwordSalt: string;
  passwordHash: string;
  phone?: string;
  branch?: string;
  isActive: boolean;
  createdAt: number;
  lastLoginAt?: number;
}

export interface QistInstallmentItem {
  index: number; // 1-based installment number
  dueDate: string; // YYYY-MM-DD
  amount: number;
  isPaid: boolean;
  paidAt?: number;
  collectedBy?: string;
  note?: string;
}

export interface QistContract {
  id: string;
  code: string; // Shareable lookup code e.g. "QST-7K4M9P"
  customerName: string;
  customerPhone: string;
  workplace?: string; // Ministry / government office (موچەخۆر)
  serviceTitle?: string; // Trip / ticket / package description
  currency: 'IQD' | 'USD';
  totalAmount: number;
  downPayment: number;
  durationMonths: number;
  monthlyAmount: number;
  startDate: string; // YYYY-MM-DD
  installments: QistInstallmentItem[];
  status: 'active' | 'completed';
  createdAt: number;
  updatedAt?: number;
  createdByStaffId: string;
  createdByStaffName: string;
  notes?: string;
}



