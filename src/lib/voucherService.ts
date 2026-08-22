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
const LOCAL_VOUCHERS_KEY = 'coach_esim_vouchers_cache_v4';
const INITIALIZED_FLAG_KEY = 'coach_vouchers_has_initialized_v4';

function cleanObjectForFirestore(obj: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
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
    try {
      const raw = localStorage.getItem(LOCAL_VOUCHERS_KEY);
      if (raw !== null) {
        return JSON.parse(raw);
      }
      const initialized = localStorage.getItem(INITIALIZED_FLAG_KEY);
      if (initialized) {
        return [];
      }
    } catch (e) {
      console.warn('Failed to parse local vouchers cache:', e);
    }
    return DEFAULT_VOUCHERS;
  },

  /**
   * Save vouchers to local cache
   */
  setLocalVouchers(vouchers: ESimVoucher[]) {
    try {
      localStorage.setItem(LOCAL_VOUCHERS_KEY, JSON.stringify(vouchers));
      localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
    } catch (e) {
      console.warn('Failed to save vouchers locally:', e);
    }
  },

  /**
   * Real-time subscription to all vouchers
   */
  subscribeToVouchers(callback: (vouchers: ESimVoucher[]) => void): () => void {
    try {
      const vouchersCol = collection(db, COLLECTION_NAME);
      const unsubscribe = onSnapshot(
        vouchersCol,
        (snapshot) => {
          const list: ESimVoucher[] = [];
          snapshot.forEach((d) => {
            const data = d.data() as any;
            list.push({
              id: d.id,
              code: data.code || '',
              discountPercentage: Number(data.discountPercentage) || 0,
              isActive: data.isActive !== false,
              maxUses: data.maxUses ? Number(data.maxUses) : undefined,
              usedCount: Number(data.usedCount) || 0,
              expiresAt: data.expiresAt || null,
              createdAt: Number(data.createdAt) || Date.now(),
              description: data.description || '',
              minOrderAmountIqd: Number(data.minOrderAmountIqd) || 0
            });
          });

          // Sort by creation date descending
          list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

          const hasInitialized = localStorage.getItem(INITIALIZED_FLAG_KEY);

          if (list.length > 0) {
            localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
            voucherService.setLocalVouchers(list);
            callback(list);
          } else if (!hasInitialized) {
            // First time ever launch: seed defaults to Firestore
            localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
            voucherService.setLocalVouchers(DEFAULT_VOUCHERS);
            callback(DEFAULT_VOUCHERS);
            DEFAULT_VOUCHERS.forEach(async (v) => {
              try {
                await setDoc(doc(db, COLLECTION_NAME, v.id), cleanObjectForFirestore({
                  id: v.id,
                  code: v.code,
                  discountPercentage: v.discountPercentage,
                  isActive: v.isActive,
                  maxUses: v.maxUses ?? null,
                  usedCount: v.usedCount,
                  expiresAt: v.expiresAt ?? null,
                  createdAt: v.createdAt,
                  description: v.description ?? '',
                  minOrderAmountIqd: v.minOrderAmountIqd ?? 0
                }));
              } catch (err) {
                // ignore
              }
            });
          } else {
            // Firestore is empty. Check if local cache has newly created items
            const local = voucherService.getLocalVouchers();
            if (local.length > 0) {
              callback(local);
              // Push local items to Firestore so they persist in cloud
              local.forEach(async (v) => {
                try {
                  await setDoc(doc(db, COLLECTION_NAME, v.id), cleanObjectForFirestore({
                    id: v.id,
                    code: v.code,
                    discountPercentage: v.discountPercentage,
                    isActive: v.isActive,
                    maxUses: v.maxUses ?? null,
                    usedCount: v.usedCount,
                    expiresAt: v.expiresAt ?? null,
                    createdAt: v.createdAt,
                    description: v.description ?? '',
                    minOrderAmountIqd: v.minOrderAmountIqd ?? 0
                  }));
                } catch (e) {}
              });
            } else {
              voucherService.setLocalVouchers([]);
              callback([]);
            }
          }
        },
        (error) => {
          console.warn('Firestore vouchers subscription error, using local cache:', error);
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
    try {
      const snapshot = await getDocs(collection(db, COLLECTION_NAME));
      const list: ESimVoucher[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as any;
        list.push({
          id: d.id,
          code: data.code || '',
          discountPercentage: Number(data.discountPercentage) || 0,
          isActive: data.isActive !== false,
          maxUses: data.maxUses ? Number(data.maxUses) : undefined,
          usedCount: Number(data.usedCount) || 0,
          expiresAt: data.expiresAt || null,
          createdAt: Number(data.createdAt) || Date.now(),
          description: data.description || '',
          minOrderAmountIqd: Number(data.minOrderAmountIqd) || 0
        });
      });

      const hasInitialized = localStorage.getItem(INITIALIZED_FLAG_KEY);

      if (list.length > 0) {
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
        voucherService.setLocalVouchers(list);
        return list;
      } else if (!hasInitialized) {
        localStorage.setItem(INITIALIZED_FLAG_KEY, 'true');
        voucherService.setLocalVouchers(DEFAULT_VOUCHERS);
        DEFAULT_VOUCHERS.forEach(async (v) => {
          try {
            await setDoc(doc(db, COLLECTION_NAME, v.id), cleanObjectForFirestore({
              id: v.id,
              code: v.code,
              discountPercentage: v.discountPercentage,
              isActive: v.isActive,
              maxUses: v.maxUses ?? null,
              usedCount: v.usedCount,
              expiresAt: v.expiresAt ?? null,
              createdAt: v.createdAt,
              description: v.description ?? '',
              minOrderAmountIqd: v.minOrderAmountIqd ?? 0
            }));
          } catch (err) {}
        });
        return DEFAULT_VOUCHERS;
      } else {
        const local = voucherService.getLocalVouchers();
        return local;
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
    expiresAt?: number | string | null;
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

      // Check if code already exists in local list
      const existing = voucherService.getLocalVouchers();
      if (existing.some(v => v.code.toUpperCase() === cleanCode)) {
        return { success: false, error: `کۆدی "${cleanCode}" پێشتر تۆمارکراوە.` };
      }

      // Parse expiration date
      let expTimestamp: number | null = null;
      if (params.expiresAt) {
        if (typeof params.expiresAt === 'number') {
          expTimestamp = params.expiresAt;
        } else if (typeof params.expiresAt === 'string' && params.expiresAt.trim()) {
          const parsed = new Date(params.expiresAt).getTime();
          if (!isNaN(parsed)) {
            expTimestamp = parsed;
          }
        }
      }

      const voucherId = `vouch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newVoucher: ESimVoucher = {
        id: voucherId,
        code: cleanCode,
        discountPercentage: percentage,
        isActive: params.isActive !== undefined ? params.isActive : true,
        maxUses: params.maxUses && Number(params.maxUses) > 0 ? Number(params.maxUses) : undefined,
        usedCount: 0,
        expiresAt: expTimestamp,
        createdAt: Date.now(),
        description: params.description?.trim() || '',
        minOrderAmountIqd: params.minOrderAmountIqd ? Number(params.minOrderAmountIqd) : 0
      };

      // 1. Update local cache immediately so UI shows it with zero delay
      const local = voucherService.getLocalVouchers().filter(v => v.id !== voucherId);
      local.unshift(newVoucher);
      voucherService.setLocalVouchers(local);

      // 2. Persist to Firestore with clean payload
      try {
        const firestoreData = cleanObjectForFirestore({
          id: newVoucher.id,
          code: newVoucher.code,
          discountPercentage: newVoucher.discountPercentage,
          isActive: newVoucher.isActive,
          maxUses: newVoucher.maxUses ?? null,
          usedCount: newVoucher.usedCount,
          expiresAt: newVoucher.expiresAt ?? null,
          createdAt: newVoucher.createdAt,
          description: newVoucher.description ?? '',
          minOrderAmountIqd: newVoucher.minOrderAmountIqd ?? 0
        });
        await setDoc(doc(db, COLLECTION_NAME, voucherId), firestoreData);
      } catch (fsErr) {
        console.warn('Firestore voucher create note:', fsErr);
      }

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
    updates: Partial<ESimVoucher> & { maxUses?: number | string | null; expiresAt?: number | string | null }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const sanitizedUpdates: Record<string, any> = {};

      if (updates.code !== undefined) {
        const cleanCode = updates.code.trim().toUpperCase().replace(/\s+/g, '');
        if (!cleanCode) {
          return { success: false, error: 'کۆدی داشکاندن نابێت بەتاڵ بێت.' };
        }
        // Check if another voucher already uses this code
        const allVouchers = voucherService.getLocalVouchers();
        const duplicate = allVouchers.find(v => v.id !== voucherId && v.code.toUpperCase() === cleanCode);
        if (duplicate) {
          return { success: false, error: `کۆدی "${cleanCode}" پێشتر بۆ کۆپۆنێکی تر تۆمارکراوە.` };
        }
        sanitizedUpdates.code = cleanCode;
      }

      if (updates.discountPercentage !== undefined) {
        sanitizedUpdates.discountPercentage = Math.min(
          100,
          Math.max(1, Math.round(Number(updates.discountPercentage) || 0))
        );
      }

      if (updates.isActive !== undefined) {
        sanitizedUpdates.isActive = Boolean(updates.isActive);
      }

      if (updates.description !== undefined) {
        sanitizedUpdates.description = updates.description.trim();
      }

      if (updates.maxUses !== undefined) {
        sanitizedUpdates.maxUses = updates.maxUses && Number(updates.maxUses) > 0 ? Number(updates.maxUses) : null;
      }

      if (updates.expiresAt !== undefined) {
        const rawExp = updates.expiresAt as any;
        if (typeof rawExp === 'number') {
          sanitizedUpdates.expiresAt = rawExp;
        } else if (typeof rawExp === 'string' && rawExp.trim()) {
          const parsed = new Date(rawExp).getTime();
          sanitizedUpdates.expiresAt = !isNaN(parsed) ? parsed : null;
        } else {
          sanitizedUpdates.expiresAt = null;
        }
      }

      // Update local storage immediately
      const local = voucherService.getLocalVouchers().map(v => 
        v.id === voucherId ? { 
          ...v, 
          ...sanitizedUpdates,
          maxUses: sanitizedUpdates.maxUses === null ? undefined : (sanitizedUpdates.maxUses ?? v.maxUses)
        } : v
      );
      voucherService.setLocalVouchers(local);

      // Update Firestore
      try {
        await updateDoc(doc(db, COLLECTION_NAME, voucherId), cleanObjectForFirestore(sanitizedUpdates));
      } catch (fsErr) {
        console.warn('Firestore voucher update note:', fsErr);
      }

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
      // 1. Remove from local cache immediately
      const local = voucherService.getLocalVouchers().filter(v => v.id !== voucherId);
      voucherService.setLocalVouchers(local);

      // 2. Delete from Firestore
      try {
        await deleteDoc(doc(db, COLLECTION_NAME, voucherId));
      } catch (fsErr) {
        console.warn('Firestore voucher delete note:', fsErr);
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
