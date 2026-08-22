/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESimVoucher } from '../types';
import { db } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  onSnapshot, 
  updateDoc, 
  deleteDoc, 
  increment 
} from 'firebase/firestore';

const COLLECTION_NAME = 'esim_vouchers';
const LOCAL_VOUCHERS_KEY = 'coach_esim_vouchers_cache_v3';
const INITIALIZED_FLAG_KEY = 'coach_vouchers_has_initialized_v3';
const DELETED_VOUCHERS_KEY = 'coach_vouchers_deleted_ids_v3';

function getDeletedVoucherIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_VOUCHERS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch (e) {
    return new Set();
  }
}

function markVouchersAsDeleted(ids: string[]) {
  try {
    const deletedSet = getDeletedVoucherIds();
    ids.forEach(id => deletedSet.add(id));
    localStorage.setItem(DELETED_VOUCHERS_KEY, JSON.stringify(Array.from(deletedSet)));
  } catch (e) {
    // ignore
  }
}

// Pre-seeded initial default vouchers (seeded ONLY once upon first launch)
const DEFAULT_VOUCHERS: ESimVoucher[] = [
  {
    id: 'vouch_coach10',
    code: 'COACH10',
    discountPercentage: 10,
    isActive: true,
    maxUses: 500,
    usedCount: 0,
    expiresAt: null,
    createdAt: Date.now() - 86400000 * 5,
    description: 'داشکاندنی سەرەتایی ۱۰٪ بۆ کڕیارانی کۆچ تراڤڵ'
  },
  {
    id: 'vouch_summer20',
    code: 'SUMMER20',
    discountPercentage: 20,
    isActive: true,
    maxUses: 100,
    usedCount: 0,
    expiresAt: null,
    createdAt: Date.now() - 86400000 * 2,
    description: 'داشکاندنی تایبەتی گەشتی هاوین ۲۰٪'
  }
];

export const voucherService = {
  /**
   * Get cached vouchers locally
   */
  getLocalVouchers(): ESimVoucher[] {
    const deletedIds = getDeletedVoucherIds();
    try {
      const raw = localStorage.getItem(LOCAL_VOUCHERS_KEY);
      if (raw !== null) {
        const parsed: ESimVoucher[] = JSON.parse(raw);
        return parsed.filter(v => !deletedIds.has(v.id));
      }
      const initialized = localStorage.getItem(INITIALIZED_FLAG_KEY);
      if (initialized) {
        return [];
      }
    } catch (e) {
      console.warn('Failed to parse local vouchers cache:', e);
    }
    return DEFAULT_VOUCHERS.filter(v => !deletedIds.has(v.id));
  },

  /**
   * Save vouchers to local cache
   */
  setLocalVouchers(vouchers: ESimVoucher[]) {
    const deletedIds = getDeletedVoucherIds();
    const cleanList = vouchers.filter(v => !deletedIds.has(v.id));
    try {
      localStorage.setItem(LOCAL_VOUCHERS_KEY, JSON.stringify(cleanList));
      localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
    } catch (e) {
      console.warn('Failed to save vouchers locally:', e);
    }
  },

  /**
   * Real-time subscription to all vouchers
   */
  subscribeToVouchers(callback: (vouchers: ESimVoucher[]) => void): () => void {
    const deletedIds = getDeletedVoucherIds();
    try {
      const vouchersCol = collection(db, COLLECTION_NAME);
      const unsubscribe = onSnapshot(
        vouchersCol,
        (snapshot) => {
          const activeDeleted = getDeletedVoucherIds();
          const list: ESimVoucher[] = [];
          snapshot.forEach((d) => {
            if (!activeDeleted.has(d.id)) {
              list.push({ id: d.id, ...(d.data() as any) } as ESimVoucher);
            }
          });
          // Sort by creation date descending
          list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

          const hasInitialized = localStorage.getItem(INITIALIZED_FLAG_KEY);

          if (list.length > 0) {
            voucherService.setLocalVouchers(list);
            callback(list);
          } else if (!hasInitialized) {
            // First time ever initialization only
            const initialList = DEFAULT_VOUCHERS.filter(v => !activeDeleted.has(v.id));
            voucherService.setLocalVouchers(initialList);
            callback(initialList);
            initialList.forEach(async (v) => {
              try {
                await setDoc(doc(db, COLLECTION_NAME, v.id), v);
              } catch (err) {
                // ignore
              }
            });
          } else {
            // Truly empty collection after deletion
            voucherService.setLocalVouchers([]);
            callback([]);
          }
        },
        (error) => {
          console.warn('Firestore vouchers subscription error, using local:', error);
          callback(voucherService.getLocalVouchers());
        }
      );
      return unsubscribe;
    } catch (err) {
      console.warn('Fallback to local vouchers:', err);
      callback(voucherService.getLocalVouchers());
      return () => {};
    }
  },

  /**
   * Fetch all vouchers once
   */
  async getAllVouchers(): Promise<ESimVoucher[]> {
    const activeDeleted = getDeletedVoucherIds();
    try {
      const snapshot = await getDocs(collection(db, COLLECTION_NAME));
      const list: ESimVoucher[] = [];
      snapshot.forEach((d) => {
        if (!activeDeleted.has(d.id)) {
          list.push({ id: d.id, ...(d.data() as any) } as ESimVoucher);
        }
      });

      const hasInitialized = localStorage.getItem(INITIALIZED_FLAG_KEY);

      if (list.length > 0) {
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        voucherService.setLocalVouchers(list);
        return list;
      } else if (!hasInitialized) {
        const initialList = DEFAULT_VOUCHERS.filter(v => !activeDeleted.has(v.id));
        voucherService.setLocalVouchers(initialList);
        initialList.forEach(async (v) => {
          try {
            await setDoc(doc(db, COLLECTION_NAME, v.id), v);
          } catch (err) {}
        });
        return initialList;
      } else {
        voucherService.setLocalVouchers([]);
        return [];
      }
    } catch (err) {
      console.warn('Error fetching vouchers from Firestore:', err);
    }
    return voucherService.getLocalVouchers();
  },

  /**
   * Create a new voucher
   */
  async createVoucher(params: {
    code: string;
    discountPercentage: number;
    description?: string;
    maxUses?: number | null;
    expiresAt?: number | null;
    isActive?: boolean;
    minOrderAmountIqd?: number;
  }): Promise<{ success: boolean; voucher?: ESimVoucher; error?: string }> {
    try {
      const cleanCode = params.code.trim().toUpperCase().replace(/\s+/g, '');
      if (!cleanCode) {
        return { success: false, error: 'تکایە کۆدی داشکاندن بنووسە.' };
      }

      const percentage = Math.min(100, Math.max(1, Math.round(Number(params.discountPercentage) || 0)));
      if (percentage <= 0 || percentage > 100) {
        return { success: false, error: 'تکایە ڕێژەی داشکاندن لە نێوان ١ بۆ ١٠٠ دابنێ.' };
      }

      // Check if code already exists
      const existing = await voucherService.getAllVouchers();
      if (existing.some(v => v.code.toUpperCase() === cleanCode)) {
        return { success: false, error: `کۆدی "${cleanCode}" پێشتر تۆمارکراوە.` };
      }

      const voucherId = `vouch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const newVoucher: ESimVoucher = {
        id: voucherId,
        code: cleanCode,
        discountPercentage: percentage,
        isActive: params.isActive !== undefined ? params.isActive : true,
        maxUses: params.maxUses && params.maxUses > 0 ? params.maxUses : undefined,
        usedCount: 0,
        expiresAt: params.expiresAt || null,
        createdAt: Date.now(),
        description: params.description?.trim() || '',
        minOrderAmountIqd: params.minOrderAmountIqd || 0
      };

      // Save to Firestore
      try {
        await setDoc(doc(db, COLLECTION_NAME, voucherId), newVoucher);
      } catch (fsErr) {
        console.warn('Firestore voucher create fallback:', fsErr);
      }

      // Update local storage
      const local = voucherService.getLocalVouchers().filter(v => v.id !== voucherId);
      local.unshift(newVoucher);
      voucherService.setLocalVouchers(local);

      return { success: true, voucher: newVoucher };
    } catch (err: any) {
      console.error('Failed to create voucher:', err);
      return { success: false, error: err.message || 'هەڵەیەک ڕوویدا لە دروستکردنی کۆپۆن.' };
    }
  },

  /**
   * Update an existing voucher (e.g. adjust percentage, change code, toggle active, change expiration)
   */
  async updateVoucher(
    voucherId: string,
    updates: Partial<ESimVoucher>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const sanitizedUpdates: any = { ...updates };
      if (sanitizedUpdates.code) {
        const cleanCode = sanitizedUpdates.code.trim().toUpperCase().replace(/\s+/g, '');
        if (!cleanCode) {
          return { success: false, error: 'کۆدی داشکاندن نابێت بەتاڵ بێت.' };
        }
        // Check if another voucher already uses this code
        const allVouchers = await voucherService.getAllVouchers();
        const duplicate = allVouchers.find(v => v.id !== voucherId && v.code.toUpperCase() === cleanCode);
        if (duplicate) {
          return { success: false, error: `کۆدی "${cleanCode}" پێشتر بۆ کۆپۆنێکی تر تۆمارکراوە.` };
        }
        sanitizedUpdates.code = cleanCode;
      }
      if (sanitizedUpdates.discountPercentage !== undefined) {
        sanitizedUpdates.discountPercentage = Math.min(
          100,
          Math.max(1, Math.round(Number(sanitizedUpdates.discountPercentage) || 0))
        );
      }

      // Update Firestore
      try {
        await updateDoc(doc(db, COLLECTION_NAME, voucherId), sanitizedUpdates);
      } catch (fsErr) {
        console.warn('Firestore voucher update fallback:', fsErr);
      }

      // Update local cache
      const local = voucherService.getLocalVouchers().map(v => 
        v.id === voucherId ? { ...v, ...sanitizedUpdates } : v
      );
      voucherService.setLocalVouchers(local);

      return { success: true };
    } catch (err: any) {
      console.error('Failed to update voucher:', err);
      return { success: false, error: err.message || 'نەتوانرا گۆڕانکاری پاشەکەوت بکرێت.' };
    }
  },

  /**
   * Delete a voucher permanently
   */
  async deleteVoucher(voucherId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Mark in permanent deleted set
      markVouchersAsDeleted([voucherId]);

      // 2. Remove from local cache immediately
      const local = voucherService.getLocalVouchers().filter(v => v.id !== voucherId);
      voucherService.setLocalVouchers(local);

      // 3. Delete from Firestore
      try {
        await deleteDoc(doc(db, COLLECTION_NAME, voucherId));
      } catch (fsErr) {
        console.warn('Firestore voucher delete fallback:', fsErr);
      }

      return { success: true };
    } catch (err: any) {
      console.error('Failed to delete voucher:', err);
      return { success: false, error: err.message || 'نەتوانرا کۆپۆن بسڕدرێتەوە.' };
    }
  },

  /**
   * Validate a voucher code for an order
   */
  async validateVoucher(
    code: string,
    orderAmountIqd: number,
    orderAmountUsd?: number
  ): Promise<{
    isValid: boolean;
    voucher?: ESimVoucher;
    discountPercentage?: number;
    discountIqd?: number;
    discountUsd?: number;
    finalPriceIqd?: number;
    finalPriceUsd?: number;
    message?: string;
  }> {
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) {
      return { isValid: false, message: 'تکایە کۆدی داشکاندن بنووسە.' };
    }

    const allVouchers = await voucherService.getAllVouchers();
    const voucher = allVouchers.find(v => v.code.toUpperCase() === cleanCode);

    if (!voucher) {
      return { isValid: false, message: 'ئەم کۆدی داشکاندنە بوونی نییە یان هەڵەیە.' };
    }

    if (!voucher.isActive) {
      return { isValid: false, message: 'ئەم کۆدە لە ئێستادا ناچالاکە.' };
    }

    if (voucher.expiresAt && Date.now() > voucher.expiresAt) {
      return { isValid: false, message: 'ماوەی بەکارهێنانی ئەم کۆدە بەسەرچووە.' };
    }

    if (voucher.maxUses && voucher.usedCount >= voucher.maxUses) {
      return { isValid: false, message: 'ئەم کۆدە گەیشتووەتە ئەوپەڕی ژمارەی بەکارهێنان.' };
    }

    if (voucher.minOrderAmountIqd && orderAmountIqd < voucher.minOrderAmountIqd) {
      return {
        isValid: false,
        message: `ئەم کۆدە تەنها بۆ داواکاری سەروو ${voucher.minOrderAmountIqd.toLocaleString()} دینار کاردەکات.`
      };
    }

    const percentage = voucher.discountPercentage;
    const discountIqd = Math.round((orderAmountIqd * percentage) / 100);
    const finalPriceIqd = Math.max(0, orderAmountIqd - discountIqd);

    let discountUsd = 0;
    let finalPriceUsd = 0;
    if (orderAmountUsd !== undefined) {
      discountUsd = Number(((orderAmountUsd * percentage) / 100).toFixed(2));
      finalPriceUsd = Number(Math.max(0, orderAmountUsd - discountUsd).toFixed(2));
    }

    return {
      isValid: true,
      voucher,
      discountPercentage: percentage,
      discountIqd,
      discountUsd,
      finalPriceIqd,
      finalPriceUsd,
      message: `🎉 پیرۆزە! داشکاندنی ${percentage}٪ بە سەرکەوتوویی جێبەجێ کرا.`
    };
  },

  /**
   * Increment usage count when an order is completed
   */
  async incrementUsage(voucherCode: string): Promise<void> {
    try {
      const cleanCode = voucherCode.trim().toUpperCase();
      const all = await voucherService.getAllVouchers();
      const voucher = all.find(v => v.code.toUpperCase() === cleanCode);
      if (!voucher) return;

      try {
        await updateDoc(doc(db, COLLECTION_NAME, voucher.id), {
          usedCount: increment(1)
        });
      } catch (fsErr) {
        console.warn('Firestore increment usage fallback:', fsErr);
      }

      const local = voucherService.getLocalVouchers().map(v => 
        v.id === voucher.id ? { ...v, usedCount: (v.usedCount || 0) + 1 } : v
      );
      voucherService.setLocalVouchers(local);
    } catch (err) {
      console.warn('Failed to increment voucher usage:', err);
    }
  }
};
