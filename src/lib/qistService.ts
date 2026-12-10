import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { QistContract, QistInstallmentItem, QistStaffAccount } from '../types';

const STAFF_COLLECTION = 'qist_staff';
const CONTRACTS_COLLECTION = 'qist_contracts';

const PBKDF2_ITERATIONS = 100000;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

enum OperationType {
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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

function logFirestoreError(error: unknown, operationType: OperationType, path: string | null): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function randomFromAlphabet(alphabet: string, length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export async function hashPasswordPBKDF2(
  password: string,
  existingSaltHex?: string
): Promise<{ saltHex: string; hashHex: string }> {
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : (() => {
        const s = new Uint8Array(16);
        crypto.getRandomValues(s);
        return s;
      })();

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    saltHex: bytesToHex(saltBytes),
    hashHex: bytesToHex(new Uint8Array(derivedBits)),
  };
}

export async function verifyPasswordPBKDF2(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  if (!password || !saltHex || !expectedHashHex) return false;
  try {
    const { hashHex } = await hashPasswordPBKDF2(password, saltHex);
    return constantTimeEqual(hashHex, expectedHashHex);
  } catch {
    return false;
  }
}

export function generateRandomPassword(length = 8): string {
  return randomFromAlphabet(PASSWORD_ALPHABET, Math.max(6, Math.min(20, length)));
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '');
}

export function normalizeQistCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('QST-')) return cleaned;
  if (cleaned.startsWith('QST') && cleaned.length > 3) {
    return `QST-${cleaned.slice(3).replace(/^-+/, '')}`;
  }
  return cleaned;
}

export function generateQistCode(): string {
  return `QST-${randomFromAlphabet(CODE_ALPHABET, 6)}`;
}

export function getStaffDocId(username: string): string {
  const normalized = normalizeUsername(username);
  return `staff_${normalized.replace(/\./g, '_')}`;
}

export function getContractDocId(code: string): string {
  const normalized = normalizeQistCode(code);
  return `qist_${normalized}`;
}

export function buildQistCustomerUrl(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/qist/${encodeURIComponent(normalizeQistCode(code))}`;
}

export function buildQistStaffPortalUrl(): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/qist-staff`;
}

export function formatWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('07') && digits.length === 11) {
    return `964${digits.slice(1)}`;
  }
  if (digits.startsWith('7') && digits.length === 10) {
    return `964${digits}`;
  }
  return digits;
}

export function buildCustomerWhatsAppShareUrl(contract: QistContract): string {
  const phone = formatWhatsAppPhone(contract.customerPhone);
  const link = buildQistCustomerUrl(contract.code);
  const summary = computeQistSummary(contract);
  const msg = [
    `سڵاو بەڕێز ${contract.customerName}،`,
    `سوپاس بۆ هەڵبژاردنی کۆچ تراڤڵ (Coach Travel).`,
    `دەتوانن لە ڕێگەی ئەم لینکەوە تەواوی زانیاری قیست و پارەدانەکانتان ببینن:`,
    link,
    ``,
    `کۆدی گرێبەست: ${contract.code}`,
    `کۆی گشتی: ${formatQistMoney(contract.totalAmount, contract.currency)}`,
    `بڕی ماوە: ${formatQistMoney(summary.remainingAmount, contract.currency)}`,
  ].join('\n');

  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(msg)}`;
}

export function formatQistMoney(amount: number, currency: 'IQD' | 'USD'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'USD') {
    const formatted = safe.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return `$${formatted}`;
  }
  return `${Math.round(safe).toLocaleString('en-US')} د.ع`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsToDateString(baseDate: string, monthsToAdd: number): string {
  const parts = baseDate.split('-').map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return getTodayDateString();
  }
  const [year, month, day] = parts;
  const targetTotalMonths = year * 12 + (month - 1) + monthsToAdd;
  const targetYear = Math.floor(targetTotalMonths / 12);
  const targetMonthIndex = ((targetTotalMonths % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function roundForCurrency(value: number, currency: 'IQD' | 'USD'): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (currency === 'USD') {
    return Math.round(value * 100) / 100;
  }
  return Math.round(value);
}

export function generateInstallmentSchedule(params: {
  totalAmount: number;
  downPayment: number;
  durationMonths: number;
  monthlyAmount: number;
  startDate: string;
  currency: 'IQD' | 'USD';
  useCustomMonthlyAmount?: boolean;
}): QistInstallmentItem[] {
  const {
    totalAmount,
    downPayment,
    durationMonths,
    monthlyAmount,
    startDate,
    currency,
    useCustomMonthlyAmount = false,
  } = params;

  const months = Math.max(1, Math.min(60, Math.round(durationMonths)));
  const financed = Math.max(0, roundForCurrency(totalAmount - downPayment, currency));
  const baseMonthly = roundForCurrency(
    useCustomMonthlyAmount ? monthlyAmount : financed / months,
    currency
  );

  const schedule: QistInstallmentItem[] = [];
  let accumulated = 0;

  for (let i = 0; i < months; i++) {
    let installmentAmount = baseMonthly;
    if (!useCustomMonthlyAmount && i === months - 1) {
      installmentAmount = Math.max(0, roundForCurrency(financed - accumulated, currency));
    }
    accumulated = roundForCurrency(accumulated + installmentAmount, currency);

    schedule.push({
      index: i + 1,
      dueDate: addMonthsToDateString(startDate, i),
      amount: installmentAmount,
      isPaid: false,
    });
  }

  return schedule;
}

export interface QistContractSummary {
  totalInstallments: number;
  paidInstallments: number;
  unpaidInstallments: number;
  paidFromInstallments: number;
  totalPaid: number;
  remainingAmount: number;
  progressPercent: number;
  overdueCount: number;
  nextDueInstallment: QistInstallmentItem | null;
}

export function computeQistSummary(contract: QistContract): QistContractSummary {
  const today = getTodayDateString();
  const installments = Array.isArray(contract.installments) ? contract.installments : [];
  const totalInstallments = installments.length;
  const paidItems = installments.filter((i) => i.isPaid);
  const unpaidItems = installments.filter((i) => !i.isPaid);

  const paidFromInstallments = roundForCurrency(
    paidItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    contract.currency
  );

  const totalPaid = roundForCurrency(
    (Number(contract.downPayment) || 0) + paidFromInstallments,
    contract.currency
  );

  const remainingFromSchedule = roundForCurrency(
    unpaidItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    contract.currency
  );

  // Use remaining from unpaid installments when all unpaid are tracked cleanly, capped cleanly against totalAmount
  const remainingAmount =
    unpaidItems.length === 0
      ? 0
      : remainingFromSchedule > 0
      ? remainingFromSchedule
      : Math.max(0, roundForCurrency(contract.totalAmount - totalPaid, contract.currency));

  const effectiveTotal = Math.max(contract.totalAmount, totalPaid + remainingAmount);
  const progressPercent =
    effectiveTotal > 0 ? Math.min(100, Math.round((totalPaid / effectiveTotal) * 100)) : 100;

  const overdueCount = unpaidItems.filter((item) => item.dueDate < today).length;
  const nextDueInstallment = unpaidItems.length > 0 ? unpaidItems[0] : null;

  return {
    totalInstallments,
    paidInstallments: paidItems.length,
    unpaidInstallments: unpaidItems.length,
    paidFromInstallments,
    totalPaid,
    remainingAmount,
    progressPercent,
    overdueCount,
    nextDueInstallment,
  };
}

function buildSanitizedStaffPayload(staff: QistStaffAccount): Record<string, unknown> {
  return {
    id: staff.id,
    username: staff.username,
    fullName: staff.fullName,
    passwordSalt: staff.passwordSalt,
    passwordHash: staff.passwordHash,
    isActive: staff.isActive,
    createdAt: staff.createdAt,
    ...(staff.phone ? { phone: staff.phone } : {}),
    ...(staff.branch ? { branch: staff.branch } : {}),
    ...(typeof staff.lastLoginAt === 'number' ? { lastLoginAt: staff.lastLoginAt } : {}),
  };
}

function sanitizeInstallmentItem(item: QistInstallmentItem): QistInstallmentItem {
  const clean: QistInstallmentItem = {
    index: item.index,
    dueDate: item.dueDate,
    amount: item.amount,
    isPaid: Boolean(item.isPaid),
  };
  if (clean.isPaid && typeof item.paidAt === 'number') {
    clean.paidAt = item.paidAt;
  }
  if (clean.isPaid && item.collectedBy) {
    clean.collectedBy = item.collectedBy.slice(0, 120);
  }
  if (item.note && item.note.trim()) {
    clean.note = item.note.trim().slice(0, 200);
  }
  return clean;
}

function buildSanitizedContractPayload(contract: QistContract): Record<string, unknown> {
  return {
    id: contract.id,
    code: contract.code,
    customerName: contract.customerName,
    customerPhone: contract.customerPhone,
    currency: contract.currency,
    totalAmount: contract.totalAmount,
    downPayment: contract.downPayment,
    durationMonths: contract.durationMonths,
    monthlyAmount: contract.monthlyAmount,
    startDate: contract.startDate,
    installments: contract.installments.map(sanitizeInstallmentItem),
    status: contract.status,
    createdAt: contract.createdAt,
    createdByStaffId: contract.createdByStaffId,
    createdByStaffName: contract.createdByStaffName,
    ...(contract.workplace ? { workplace: contract.workplace } : {}),
    ...(contract.serviceTitle ? { serviceTitle: contract.serviceTitle } : {}),
    ...(typeof contract.updatedAt === 'number' ? { updatedAt: contract.updatedAt } : {}),
    ...(contract.notes ? { notes: contract.notes } : {}),
  };
}

export interface CreateQistStaffInput {
  fullName: string;
  username: string;
  password: string;
  phone?: string;
  branch?: string;
}

export interface CreateQistContractInput {
  customerName: string;
  customerPhone: string;
  workplace?: string;
  serviceTitle?: string;
  currency: 'IQD' | 'USD';
  totalAmount: number;
  downPayment: number;
  durationMonths: number;
  monthlyAmount: number;
  useCustomMonthlyAmount?: boolean;
  startDate: string;
  notes?: string;
  createdByStaffId: string;
  createdByStaffName: string;
}

export const qistService = {
  async createStaffAccount(input: CreateQistStaffInput): Promise<QistStaffAccount> {
    const fullName = input.fullName.trim().slice(0, 120);
    const username = normalizeUsername(input.username);
    const password = input.password;
    const phone = input.phone?.trim().slice(0, 32);
    const branch = input.branch?.trim().slice(0, 100);

    if (!fullName) {
      throw new Error('تکایە ناوی تەواوی کارمەند بنووسە.');
    }
    if (username.length < 3 || username.length > 48) {
      throw new Error('ناوی بەکارهێنەر (Username) دەبێت لە نێوان ٣ تا ٤٨ پیتی ئینگلیزی یان ژمارە بێت.');
    }
    if (!password || password.length < 4) {
      throw new Error('وشەی نهێنی دەبێت لانیکەم ٤ پیت یان ژمارە بێت.');
    }

    const id = getStaffDocId(username);
    const staffRef = doc(db, STAFF_COLLECTION, id);

    try {
      const existing = await getDoc(staffRef);
      if (existing.exists()) {
        throw new Error('ئەم ناوی بەکارهێنەرە پێشتر تۆمارکراوە. تکایە ناوێکی تر هەڵبژێرە.');
      }

      const { saltHex, hashHex } = await hashPasswordPBKDF2(password);
      const staff: QistStaffAccount = {
        id,
        username,
        fullName,
        passwordSalt: saltHex,
        passwordHash: hashHex,
        isActive: true,
        createdAt: Date.now(),
        ...(phone ? { phone } : {}),
        ...(branch ? { branch } : {}),
      };

      await setDoc(staffRef, buildSanitizedStaffPayload(staff));
      return staff;
    } catch (error) {
      if (!(error instanceof Error && error.message.includes('پێشتر تۆمارکراوە'))) {
        logFirestoreError(error, OperationType.CREATE, `${STAFF_COLLECTION}/${id}`);
      }
      throw error;
    }
  },

  async authenticateStaff(
    rawUsername: string,
    password: string
  ): Promise<{ success: true; staff: QistStaffAccount } | { success: false; error: string }> {
    const username = normalizeUsername(rawUsername);
    if (!username || !password) {
      return { success: false, error: 'تکایە ناوی بەکارهێنەر و وشەی نهێنی بنووسە.' };
    }

    const id = getStaffDocId(username);
    const staffRef = doc(db, STAFF_COLLECTION, id);

    try {
      const snap = await getDoc(staffRef);
      if (!snap.exists()) {
        return { success: false, error: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە.' };
      }

      const staff = snap.data() as QistStaffAccount;
      if (!staff.isActive) {
        return { success: false, error: 'ئەم هەژمارە ڕاگیراوە. تکایە پەیوەندی بە بەڕێوەبەرەوە بکە.' };
      }

      const isValid = await verifyPasswordPBKDF2(password, staff.passwordSalt, staff.passwordHash);
      if (!isValid) {
        return { success: false, error: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە.' };
      }

      const updatedStaff: QistStaffAccount = {
        ...staff,
        lastLoginAt: Date.now(),
      };
      await setDoc(staffRef, buildSanitizedStaffPayload(updatedStaff));
      return { success: true, staff: updatedStaff };
    } catch (error) {
      logFirestoreError(error, OperationType.GET, `${STAFF_COLLECTION}/${id}`);
      return { success: false, error: 'کێشەیەک لە پەیوەندیکردن ڕوویدا. تکایە دووبارە هەوڵبدەرەوە.' };
    }
  },

  async toggleStaffStatus(staff: QistStaffAccount): Promise<void> {
    const staffRef = doc(db, STAFF_COLLECTION, staff.id);
    try {
      const updated: QistStaffAccount = {
        ...staff,
        isActive: !staff.isActive,
      };
      await setDoc(staffRef, buildSanitizedStaffPayload(updated));
    } catch (error) {
      logFirestoreError(error, OperationType.UPDATE, `${STAFF_COLLECTION}/${staff.id}`);
      throw error;
    }
  },

  async resetStaffPassword(staff: QistStaffAccount, newPassword: string): Promise<void> {
    if (!newPassword || newPassword.length < 4) {
      throw new Error('وشەی نهێنی نوێ دەبێت لانیکەم ٤ پیت یان ژمارە بێت.');
    }
    const staffRef = doc(db, STAFF_COLLECTION, staff.id);
    try {
      const { saltHex, hashHex } = await hashPasswordPBKDF2(newPassword);
      const updated: QistStaffAccount = {
        ...staff,
        passwordSalt: saltHex,
        passwordHash: hashHex,
      };
      await setDoc(staffRef, buildSanitizedStaffPayload(updated));
    } catch (error) {
      logFirestoreError(error, OperationType.UPDATE, `${STAFF_COLLECTION}/${staff.id}`);
      throw error;
    }
  },

  async deleteStaffAccount(id: string): Promise<void> {
    const staffRef = doc(db, STAFF_COLLECTION, id);
    try {
      await deleteDoc(staffRef);
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, `${STAFF_COLLECTION}/${id}`);
      throw error;
    }
  },

  subscribeToStaff(callback: (staffList: QistStaffAccount[]) => void): () => void {
    const q = query(
      collection(db, STAFF_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as QistStaffAccount);
        callback(list);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, STAFF_COLLECTION);
      }
    );
  },

  async createContract(input: CreateQistContractInput): Promise<QistContract> {
    const customerName = input.customerName.trim().slice(0, 120);
    const customerPhone = input.customerPhone.trim().slice(0, 32);
    const workplace = input.workplace?.trim().slice(0, 150);
    const serviceTitle = input.serviceTitle?.trim().slice(0, 150);
    const notes = input.notes?.trim().slice(0, 500);

    const totalAmount = roundForCurrency(Number(input.totalAmount), input.currency);
    const downPayment = roundForCurrency(Number(input.downPayment || 0), input.currency);
    const durationMonths = Math.round(Number(input.durationMonths));
    const startDate = input.startDate?.trim() || getTodayDateString();

    if (!customerName) {
      throw new Error('تکایە ناوی کڕیار (موچەخۆر) بنووسە.');
    }
    if (customerPhone.length < 5) {
      throw new Error('تکایە ژمارە مۆبایلی دروست بنووسە.');
    }
    if (!(totalAmount > 0)) {
      throw new Error('کۆی گشتی بڕی پارە دەبێت لە سفر زیاتر بێت.');
    }
    if (downPayment < 0 || downPayment > totalAmount) {
      throw new Error('بڕی پێشەکی ناتوانێت لە کۆی گشتی زیاتر بێت.');
    }
    if (durationMonths < 1 || durationMonths > 60) {
      throw new Error('ماوەی قیست دەبێت لە نێوان ١ تا ٦٠ مانگ بێت.');
    }

    const financed = Math.max(0, roundForCurrency(totalAmount - downPayment, input.currency));
    const monthlyAmount = roundForCurrency(
      input.useCustomMonthlyAmount && input.monthlyAmount >= 0
        ? input.monthlyAmount
        : financed / durationMonths,
      input.currency
    );

    const installments = generateInstallmentSchedule({
      totalAmount,
      downPayment,
      durationMonths,
      monthlyAmount,
      startDate,
      currency: input.currency,
      useCustomMonthlyAmount: input.useCustomMonthlyAmount,
    });

    // Generate collision-free code
    let code = generateQistCode();
    let id = getContractDocId(code);
    for (let attempt = 0; attempt < 5; attempt++) {
      const checkSnap = await getDoc(doc(db, CONTRACTS_COLLECTION, id));
      if (!checkSnap.exists()) break;
      code = generateQistCode();
      id = getContractDocId(code);
    }

    const allZero = installments.every((item) => item.amount === 0);
    const now = Date.now();
    const contract: QistContract = {
      id,
      code,
      customerName,
      customerPhone,
      currency: input.currency,
      totalAmount,
      downPayment,
      durationMonths,
      monthlyAmount,
      startDate,
      installments: allZero
        ? installments.map((item) => ({ ...item, isPaid: true, paidAt: now, collectedBy: input.createdByStaffName }))
        : installments,
      status: allZero ? 'completed' : 'active',
      createdAt: now,
      updatedAt: now,
      createdByStaffId: input.createdByStaffId.slice(0, 64),
      createdByStaffName: input.createdByStaffName.slice(0, 120),
      ...(workplace ? { workplace } : {}),
      ...(serviceTitle ? { serviceTitle } : {}),
      ...(notes ? { notes } : {}),
    };

    try {
      await setDoc(doc(db, CONTRACTS_COLLECTION, id), buildSanitizedContractPayload(contract));
      return contract;
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, `${CONTRACTS_COLLECTION}/${id}`);
      throw error;
    }
  },

  async toggleInstallmentPaid(
    contractId: string,
    installmentIndex: number,
    actorName: string
  ): Promise<QistContract> {
    const contractRef = doc(db, CONTRACTS_COLLECTION, contractId);
    try {
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(contractRef);
        if (!snap.exists()) {
          throw new Error('تۆماری قیستەکە نەدۆزرایەوە.');
        }

        const current = snap.data() as QistContract;
        const now = Date.now();
        const nextInstallments: QistInstallmentItem[] = current.installments.map((item) => {
          if (item.index !== installmentIndex) return sanitizeInstallmentItem(item);
          const nextPaid = !item.isPaid;
          if (nextPaid) {
            return sanitizeInstallmentItem({
              ...item,
              isPaid: true,
              paidAt: now,
              collectedBy: actorName.slice(0, 120),
            });
          }
          return sanitizeInstallmentItem({
            index: item.index,
            dueDate: item.dueDate,
            amount: item.amount,
            isPaid: false,
            ...(item.note ? { note: item.note } : {}),
          });
        });

        const allPaid = nextInstallments.every((i) => i.isPaid);
        const nextContract: QistContract = {
          ...current,
          installments: nextInstallments,
          status: allPaid ? 'completed' : 'active',
          updatedAt: now,
        };

        tx.set(contractRef, buildSanitizedContractPayload(nextContract));
        return nextContract;
      });
      return updated;
    } catch (error) {
      logFirestoreError(error, OperationType.UPDATE, `${CONTRACTS_COLLECTION}/${contractId}`);
      throw error;
    }
  },

  async deleteContract(id: string): Promise<void> {
    const contractRef = doc(db, CONTRACTS_COLLECTION, id);
    try {
      await deleteDoc(contractRef);
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, `${CONTRACTS_COLLECTION}/${id}`);
      throw error;
    }
  },

  async getContractByCode(rawCode: string): Promise<QistContract | null> {
    const normalized = normalizeQistCode(rawCode);
    if (!normalized) return null;
    const id = getContractDocId(normalized);
    try {
      const snap = await getDoc(doc(db, CONTRACTS_COLLECTION, id));
      if (!snap.exists()) return null;
      return snap.data() as QistContract;
    } catch (error) {
      logFirestoreError(error, OperationType.GET, `${CONTRACTS_COLLECTION}/${id}`);
      throw error;
    }
  },

  subscribeToContractByCode(
    rawCode: string,
    callback: (contract: QistContract | null, loading: boolean) => void
  ): () => void {
    const normalized = normalizeQistCode(rawCode);
    if (!normalized) {
      callback(null, false);
      return () => {};
    }
    const id = getContractDocId(normalized);
    const ref = doc(db, CONTRACTS_COLLECTION, id);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          callback(null, false);
        } else {
          callback(snap.data() as QistContract, false);
        }
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, `${CONTRACTS_COLLECTION}/${id}`);
        callback(null, false);
      }
    );
  },

  subscribeToContracts(callback: (contracts: QistContract[]) => void): () => void {
    const q = query(
      collection(db, CONTRACTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as QistContract);
        callback(list);
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, CONTRACTS_COLLECTION);
      }
    );
  },
};
