/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SpinWheelCode, SpinWheelMeta } from '../types';
import { db, auth } from './firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  runTransaction,
} from 'firebase/firestore';

const CODES_COLLECTION = 'spin_codes';
const META_COLLECTION = 'spin_wheel_meta';
const META_DOC_ID = 'global';
const CASHBACK_ODDS_DENOMINATOR = 199000;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export const PRIZE_LABELS: Record<'smartphone' | 'cashback' | 'nothing', string> = {
  smartphone: 'مۆبایلی زیرەک',
  cashback: '١٥،٠٠٠ کاشباک',
  nothing: 'هیچ',
};

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateSpinCodeString(prefix = 'CT'): string {
  const buf = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

export function normalizeSpinCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function codeToDocId(normalizedCode: string): string {
  const safe = normalizedCode.replace(/[^A-Z0-9_-]/g, '');
  return `spin_${safe}`.slice(0, 64);
}

export function buildSpinUrl(code?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  if (code) {
    return `${origin}/spin?code=${encodeURIComponent(code)}`;
  }
  return `${origin}/spin`;
}

/**
 * Unbiased cryptographic 1-in-199,000 roll for the single cashback prize.
 * Smartphone is strictly 0% and never returned.
 */
function rollCashbackWin(): boolean {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const maxUint32 = 0xffffffff;
    const limitVal = maxUint32 - ((maxUint32 + 1) % CASHBACK_ODDS_DENOMINATOR);
    const buf = new Uint32Array(1);
    let val: number;
    do {
      crypto.getRandomValues(buf);
      val = buf[0];
    } while (val >= limitVal);
    return val % CASHBACK_ODDS_DENOMINATOR === 0;
  }
  return Math.floor(Math.random() * CASHBACK_ODDS_DENOMINATOR) === 0;
}

class SpinWheelService {
  /**
   * Admin: Generate one or more single-use spin codes in Firestore
   */
  public async createCodes(options: {
    count?: number;
    customCode?: string;
    note?: string;
  }): Promise<{ success: boolean; codes: SpinWheelCode[]; error?: string }> {
    const count = options.customCode ? 1 : Math.min(Math.max(options.count || 1, 1), 25);
    const trimmedNote = options.note?.trim().slice(0, 200);
    const created: SpinWheelCode[] = [];

    try {
      for (let i = 0; i < count; i++) {
        const rawCode = options.customCode
          ? normalizeSpinCode(options.customCode)
          : generateSpinCodeString('CT');

        if (rawCode.length < 3 || rawCode.length > 48) {
          return {
            success: false,
            codes: created,
            error: 'کۆد دەبێت لە نێوان ٣ بۆ ٤٨ پیت و ژمارە بێت',
          };
        }

        if (!/^[A-Z0-9_-]+$/.test(rawCode)) {
          return {
            success: false,
            codes: created,
            error: 'کۆد تەنها دەتوانێت پیتی ئینگلیزی، ژمارە، و هێڵی (-) لەخۆبگرێت',
          };
        }

        const id = codeToDocId(rawCode);
        const docRef = doc(db, CODES_COLLECTION, id);

        if (options.customCode) {
          const existingSnap = await getDoc(docRef);
          if (existingSnap.exists()) {
            return {
              success: false,
              codes: created,
              error: 'ئەم کۆدە پێشتر دروستکراوە، تکایە کۆدێکی تر هەڵبژێرە',
            };
          }
        }

        const record: SpinWheelCode = {
          id,
          code: rawCode,
          isUsed: false,
          createdAt: Date.now() + i,
          ...(trimmedNote ? { note: trimmedNote } : {}),
        };

        await setDoc(docRef, record);
        created.push(record);
      }

      return { success: true, codes: created };
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, CODES_COLLECTION);
      return {
        success: false,
        codes: created,
        error: 'کێشەیەک ڕوویدا لە تۆمارکردنی کۆدەکان لە بنکەدراوەدا',
      };
    }
  }

  /**
   * Public: Atomically validate, consume a single-use code, and determine the spin outcome.
   * - 'smartphone' has strictly 0% probability and can never be awarded.
   * - 'cashback' (١٥،٠٠٠ کاشباک) has a 1-in-199,000 chance and is capped at 1 winner globally.
   * - Otherwise outcome is 'nothing' (هیچ).
   */
  public async redeemAndSpin(
    rawCode: string,
    customerName?: string
  ): Promise<{
    success: boolean;
    prize?: 'cashback' | 'nothing';
    prizeLabel?: string;
    code?: string;
    error?: string;
  }> {
    const normalized = normalizeSpinCode(rawCode);
    if (!normalized || normalized.length < 3) {
      return {
        success: false,
        error: 'تکایە کۆدی بەشداربوون بە دروستی بنووسە',
      };
    }

    if (!/^[A-Z0-9_-]+$/.test(normalized)) {
      return {
        success: false,
        error: 'ئەم کۆدە هەڵەیە یان بوونی نییە',
      };
    }

    const id = codeToDocId(normalized);
    const codeRef = doc(db, CODES_COLLECTION, id);
    const metaRef = doc(db, META_COLLECTION, META_DOC_ID);
    const cleanCustomerName = customerName?.trim().slice(0, 120);

    try {
      const txResult = await runTransaction(db, async (transaction) => {
        const codeSnap = await transaction.get(codeRef);
        if (!codeSnap.exists()) {
          return {
            ok: false as const,
            error: 'ئەم کۆدە بوونی نییە! تکایە دڵنیابە لە ڕاستی کۆدەکە.',
          };
        }

        const codeData = codeSnap.data() as SpinWheelCode;
        if (codeData.isUsed) {
          return {
            ok: false as const,
            error: 'ئەم کۆدە پێشتر بەکارهێنراوە و تەنها بۆ یەک جار دەکرێت.',
          };
        }

        const metaSnap = await transaction.get(metaRef);
        const currentMeta: SpinWheelMeta = metaSnap.exists()
          ? (metaSnap.data() as SpinWheelMeta)
          : { cashbackClaimed: false, totalSpins: 0 };

        // Strictly enforce:
        // 1. Smartphone is impossible (0%).
        // 2. Cashback can only be won by 1 person globally with 1 in 199,000 odds.
        // 3. Otherwise result is 'nothing'.
        let prize: 'cashback' | 'nothing' = 'nothing';
        if (!currentMeta.cashbackClaimed && rollCashbackWin()) {
          prize = 'cashback';
        }

        const prizeLabel = PRIZE_LABELS[prize];
        const now = Date.now();

        const updatedCode: SpinWheelCode = {
          id: codeData.id,
          code: codeData.code,
          isUsed: true,
          createdAt: codeData.createdAt,
          usedAt: now,
          prize,
          prizeLabel,
          ...(codeData.note ? { note: codeData.note } : {}),
          ...(cleanCustomerName ? { customerName: cleanCustomerName } : {}),
        };

        const updatedMeta: SpinWheelMeta = {
          cashbackClaimed: prize === 'cashback' ? true : currentMeta.cashbackClaimed,
          totalSpins: (currentMeta.totalSpins || 0) + 1,
          ...(prize === 'cashback'
            ? {
                cashbackWinnerCode: codeData.code,
                cashbackWinnerAt: now,
                ...(cleanCustomerName ? { cashbackWinnerName: cleanCustomerName } : {}),
              }
            : {
                ...(currentMeta.cashbackWinnerCode
                  ? { cashbackWinnerCode: currentMeta.cashbackWinnerCode }
                  : {}),
                ...(currentMeta.cashbackWinnerName
                  ? { cashbackWinnerName: currentMeta.cashbackWinnerName }
                  : {}),
                ...(currentMeta.cashbackWinnerAt
                  ? { cashbackWinnerAt: currentMeta.cashbackWinnerAt }
                  : {}),
              }),
        };

        transaction.update(codeRef, { ...updatedCode });
        transaction.set(metaRef, updatedMeta);

        return {
          ok: true as const,
          prize,
          prizeLabel,
          code: codeData.code,
        };
      });

      if (!txResult.ok) {
        return { success: false, error: txResult.error };
      }

      return {
        success: true,
        prize: txResult.prize,
        prizeLabel: txResult.prizeLabel,
        code: txResult.code,
      };
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `${CODES_COLLECTION}/${id}`);
      return {
        success: false,
        error: 'کێشەیەک ڕوویدا لە پەیوەندیکردن بە سێرڤەرەوە، تکایە دووبارە هەوڵبدەرەوە.',
      };
    }
  }

  /**
   * Admin: Real-time subscription to generated spin codes (bounded to 200 most recent)
   */
  public subscribeToCodes(callback: (codes: SpinWheelCode[]) => void): () => void {
    const q = query(
      collection(db, CODES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: SpinWheelCode[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as SpinWheelCode);
        });
        callback(list);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, CODES_COLLECTION);
        callback([]);
      }
    );

    return unsubscribe;
  }

  /**
   * Admin: Real-time subscription to global spin metadata
   */
  public subscribeToMeta(callback: (meta: SpinWheelMeta) => void): () => void {
    const metaRef = doc(db, META_COLLECTION, META_DOC_ID);
    const unsubscribe = onSnapshot(
      metaRef,
      (docSnap) => {
        if (docSnap.exists()) {
          callback(docSnap.data() as SpinWheelMeta);
        } else {
          callback({ cashbackClaimed: false, totalSpins: 0 });
        }
      },
      (err) => {
        logFirestoreError(err, OperationType.GET, `${META_COLLECTION}/${META_DOC_ID}`);
        callback({ cashbackClaimed: false, totalSpins: 0 });
      }
    );

    return unsubscribe;
  }

  /**
   * Admin: Delete a spin code
   */
  public async deleteCode(id: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, CODES_COLLECTION, id));
      return true;
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `${CODES_COLLECTION}/${id}`);
      return false;
    }
  }

  /**
   * Admin: Reset global cashback claimed flag (if starting a fresh campaign)
   */
  public async resetCashbackClaimed(currentTotalSpins: number): Promise<boolean> {
    try {
      const metaRef = doc(db, META_COLLECTION, META_DOC_ID);
      await setDoc(metaRef, {
        cashbackClaimed: false,
        totalSpins: currentTotalSpins,
      });
      return true;
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `${META_COLLECTION}/${META_DOC_ID}`);
      return false;
    }
  }
}

export const spinWheelService = new SpinWheelService();
