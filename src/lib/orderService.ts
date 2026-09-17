/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESimOrder } from '../types';
import { db } from './firebase';
import { voucherService } from './voucherService';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  onSnapshot, 
  updateDoc, 
  deleteDoc 
} from 'firebase/firestore';

const COLLECTION_NAME = 'esim_orders';
const LOCAL_ORDERS_KEY = 'coach_esim_orders_cache_v2';
const DELETED_ORDERS_KEY = 'coach_esim_deleted_ids_v2';

function cleanObjectForFirestore(obj: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function parseFirestoreOrder(d: any): ESimOrder {
  const data = typeof d.data === 'function' ? d.data() : d;
  const id = d.id || data.id || `ord_${Date.now()}`;
  return {
    id,
    referenceCode: data.referenceCode || `CT-${Math.floor(100000 + Math.random() * 900000)}`,
    userId: data.userId || '',
    userName: data.userName || 'کڕیار',
    userPhone: data.userPhone || '',
    planId: data.planId || '',
    planName: data.planName || '',
    planCountry: data.planCountry || '',
    planData: data.planData || '',
    planDays: Number(data.planDays) || 0,
    priceIqd: Number(data.priceIqd) || 0,
    priceUsd: Number(data.priceUsd) || 0,
    originalPriceIqd: data.originalPriceIqd ? Number(data.originalPriceIqd) : undefined,
    originalPriceUsd: data.originalPriceUsd ? Number(data.originalPriceUsd) : undefined,
    voucherCode: data.voucherCode || undefined,
    discountPercentage: data.discountPercentage ? Number(data.discountPercentage) : undefined,
    discountIqd: data.discountIqd ? Number(data.discountIqd) : undefined,
    receiptUrl: data.receiptUrl || '',
    paymentMethod: data.paymentMethod || (data.receiptUrl ? 'fib' : 'whatsapp'),
    status: (data.status as any) || 'pending',
    createdAt: Number(data.createdAt) || Date.now(),
    updatedAt: data.updatedAt ? Number(data.updatedAt) : undefined,
    declineReason: data.declineReason || undefined,
    adminNotes: data.adminNotes || undefined,
    esimCode: data.esimCode || undefined,
  };
}

function getDeletedOrderIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_ORDERS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch (e) {
    return new Set();
  }
}

function markOrdersAsDeleted(ids: string[]) {
  try {
    const deletedSet = getDeletedOrderIds();
    ids.forEach(id => deletedSet.add(id));
    localStorage.setItem(DELETED_ORDERS_KEY, JSON.stringify(Array.from(deletedSet)));
  } catch (e) {
    // ignore
  }
}

function generateReferenceCode(): string {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `CT-${randomNum}`;
}

export const orderService = {
  /**
   * Create a new eSIM order with payment receipt (FIB or general)
   */
  async createOrder(params: {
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
    receiptUrl?: string;
    paymentMethod?: 'fib' | 'whatsapp';
    adminNotes?: string;
    originalPriceIqd?: number;
    originalPriceUsd?: number;
    voucherCode?: string;
    discountPercentage?: number;
    discountIqd?: number;
  }): Promise<{ success: boolean; order?: ESimOrder; error?: string }> {
    try {
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const referenceCode = generateReferenceCode();

      const newOrder: ESimOrder = {
        id: orderId,
        referenceCode,
        userId: params.userId,
        userName: params.userName,
        userPhone: params.userPhone,
        planId: params.planId,
        planName: params.planName,
        planCountry: params.planCountry,
        planData: params.planData,
        planDays: Number(params.planDays),
        priceIqd: Number(params.priceIqd),
        priceUsd: Number(params.priceUsd),
        originalPriceIqd: params.originalPriceIqd ? Number(params.originalPriceIqd) : undefined,
        originalPriceUsd: params.originalPriceUsd ? Number(params.originalPriceUsd) : undefined,
        voucherCode: params.voucherCode ? params.voucherCode.trim().toUpperCase() : undefined,
        discountPercentage: params.discountPercentage ? Number(params.discountPercentage) : undefined,
        discountIqd: params.discountIqd ? Number(params.discountIqd) : undefined,
        receiptUrl: params.receiptUrl || '',
        paymentMethod: params.paymentMethod || (params.receiptUrl ? 'fib' : 'whatsapp'),
        adminNotes: params.adminNotes,
        status: 'pending',
        createdAt: Date.now(),
      };

      // 1. Prepare sanitized Firestore payload (NO undefined values)
      const firestorePayload = cleanObjectForFirestore({
        id: newOrder.id,
        referenceCode: newOrder.referenceCode,
        userId: newOrder.userId,
        userName: newOrder.userName,
        userPhone: newOrder.userPhone,
        planId: newOrder.planId,
        planName: newOrder.planName,
        planCountry: newOrder.planCountry,
        planData: newOrder.planData,
        planDays: newOrder.planDays,
        priceIqd: newOrder.priceIqd,
        priceUsd: newOrder.priceUsd,
        originalPriceIqd: newOrder.originalPriceIqd ?? null,
        originalPriceUsd: newOrder.originalPriceUsd ?? null,
        voucherCode: newOrder.voucherCode ?? null,
        discountPercentage: newOrder.discountPercentage ?? null,
        discountIqd: newOrder.discountIqd ?? null,
        receiptUrl: newOrder.receiptUrl,
        paymentMethod: newOrder.paymentMethod,
        adminNotes: newOrder.adminNotes ?? null,
        status: 'pending',
        createdAt: newOrder.createdAt,
      });

      // 2. Save in Firestore
      try {
        await setDoc(doc(db, COLLECTION_NAME, orderId), firestorePayload);
      } catch (fsErr) {
        console.warn('Firestore order write error:', fsErr);
      }

      // 3. If voucher was used, increment usage counter in background
      if (params.voucherCode) {
        voucherService.incrementUsage(params.voucherCode).catch(err => {
          console.warn('Could not increment voucher usage:', err);
        });
      }

      // 4. Save in local storage cache immediately
      try {
        const cached = orderService.getLocalOrders().filter(o => o.id !== orderId);
        cached.unshift(newOrder);
        localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(cached));
      } catch (e) {
        // ignore
      }

      return { success: true, order: newOrder };
    } catch (err: any) {
      console.error('Failed to create order:', err);
      return { success: false, error: err.message || 'نەتوانرا داواکارییەکە تۆمار بکرێت.' };
    }
  },

  /**
   * Create a new order placed directly via WhatsApp button
   */
  async createWhatsAppOrder(params: {
    userId?: string;
    userName: string;
    userPhone: string;
    planId: string;
    planName: string;
    planCountry: string;
    planData: string;
    planDays: number;
    priceIqd: number;
    priceUsd: number;
    adminNotes?: string;
  }): Promise<{ success: boolean; order?: ESimOrder; error?: string }> {
    return this.createOrder({
      userId: params.userId || `wa_customer_${Date.now()}`,
      userName: params.userName || 'کڕیاری واتسئەپ',
      userPhone: params.userPhone || '',
      planId: params.planId,
      planName: params.planName,
      planCountry: params.planCountry,
      planData: params.planData,
      planDays: params.planDays,
      priceIqd: params.priceIqd,
      priceUsd: params.priceUsd,
      receiptUrl: '',
      paymentMethod: 'whatsapp',
      adminNotes: params.adminNotes || 'داواکراوە لە ڕێگەی واتسئەپ',
    });
  },

  /**
   * Realtime subscription to a specific user's orders
   */
  subscribeToUserOrders(userId: string, callback: (orders: ESimOrder[]) => void): () => void {
    let unsubscribeFirestore: (() => void) | null = null;
    const deletedIds = getDeletedOrderIds();

    try {
      unsubscribeFirestore = onSnapshot(collection(db, COLLECTION_NAME), (snapshot) => {
        const orders: ESimOrder[] = [];
        snapshot.forEach((d) => {
          const item = parseFirestoreOrder(d);
          if (item.userId === userId) {
            orders.push(item);
          }
        });

        // Merge with local storage if any
        const activeDeleted = getDeletedOrderIds();
        const local = orderService.getLocalOrders().filter(o => o.userId === userId && !activeDeleted.has(o.id));
        const combinedMap = new Map<string, ESimOrder>();
        orders.forEach(o => combinedMap.set(o.id, o));
        local.forEach(o => {
          if (!combinedMap.has(o.id)) {
            combinedMap.set(o.id, o);
          }
        });

        const sorted = Array.from(combinedMap.values()).sort((a, b) => b.createdAt - a.createdAt);
        callback(sorted);
      }, (err) => {
        console.warn('Firestore user orders subscription fallback:', err);
        const local = orderService.getLocalOrders().filter(o => o.userId === userId && !deletedIds.has(o.id));
        callback(local);
      });
    } catch (err) {
      console.warn('Could not setup firestore listener, using local storage:', err);
      const local = orderService.getLocalOrders().filter(o => o.userId === userId && !deletedIds.has(o.id));
      callback(local);
    }

    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  },

  /**
   * Realtime subscription for Admin to view all orders
   */
  subscribeToAllOrders(callback: (orders: ESimOrder[]) => void): () => void {
    let unsubscribeFirestore: (() => void) | null = null;

    try {
      unsubscribeFirestore = onSnapshot(collection(db, COLLECTION_NAME), (snapshot) => {
        const firestoreOrders: ESimOrder[] = [];
        snapshot.forEach((d) => {
          const item = parseFirestoreOrder(d);
          // Always include valid documents from Firestore
          firestoreOrders.push(item);
        });

        const activeDeleted = getDeletedOrderIds();
        const local = orderService.getLocalOrders().filter(o => !activeDeleted.has(o.id));
        const combinedMap = new Map<string, ESimOrder>();
        firestoreOrders.forEach(o => combinedMap.set(o.id, o));
        local.forEach(o => {
          if (!combinedMap.has(o.id)) {
            combinedMap.set(o.id, o);
          }
        });

        const sorted = Array.from(combinedMap.values()).sort((a, b) => b.createdAt - a.createdAt);
        callback(sorted);
      }, (err) => {
        console.warn('Admin orders listener fallback to local storage:', err);
        const activeDeleted = getDeletedOrderIds();
        callback(orderService.getLocalOrders().filter(o => !activeDeleted.has(o.id)));
      });
    } catch (err) {
      console.warn('Failed to bind firestore listener:', err);
      const activeDeleted = getDeletedOrderIds();
      callback(orderService.getLocalOrders().filter(o => !activeDeleted.has(o.id)));
    }

    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  },

  /**
   * Approve or decline an order
   */
  async updateOrderStatus(
    orderId: string, 
    status: 'approved' | 'declined', 
    options?: { declineReason?: string; adminNotes?: string; esimCode?: string }
  ): Promise<void> {
    const updateData: Partial<ESimOrder> = {
      status,
      updatedAt: Date.now(),
      ...(options?.declineReason ? { declineReason: options.declineReason } : {}),
      ...(options?.adminNotes ? { adminNotes: options.adminNotes } : {}),
      ...(options?.esimCode ? { esimCode: options.esimCode } : {}),
    };

    if (status === 'approved') {
      updateData.declineReason = '';
    }

    try {
      const docRef = doc(db, COLLECTION_NAME, orderId);
      await updateDoc(docRef, cleanObjectForFirestore(updateData));
    } catch (err) {
      console.warn('Firestore update status failed, updating locally:', err);
    }

    // Update in local cache as well
    try {
      const local = orderService.getLocalOrders();
      const idx = local.findIndex(o => o.id === orderId);
      if (idx !== -1) {
        local[idx] = { ...local[idx], ...updateData };
        localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(local));
      }
    } catch (e) {
      // ignore
    }
  },

  /**
   * Delete an order (Admin only - ONLY allows deleting pending or declined orders, approved orders CANNOT be deleted)
   */
  async deleteOrder(orderId: string): Promise<boolean> {
    const local = orderService.getLocalOrders();
    const existing = local.find(o => o.id === orderId);
    if (existing && existing.status === 'approved') {
      console.warn(`Order ${orderId} is approved and cannot be deleted.`);
      return false;
    }

    try {
      const docRef = doc(db, COLLECTION_NAME, orderId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const orderData = snap.data() as ESimOrder;
        if (orderData.status === 'approved') {
          console.warn(`Firestore order ${orderId} is approved and cannot be deleted.`);
          return false;
        }
      }
    } catch (e) {
      // ignore
    }

    // 1. Mark as permanently deleted in local tracker
    markOrdersAsDeleted([orderId]);

    // 2. Remove from local cache immediately
    try {
      const remaining = orderService.getLocalOrders().filter(o => o.id !== orderId);
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(remaining));
    } catch (e) {
      // ignore
    }

    // 3. Delete from Firestore
    try {
      const docRef = doc(db, COLLECTION_NAME, orderId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Firestore delete order failed:', err);
    }

    return true;
  },

  /**
   * Batch delete multiple orders (Admin only - strictly excludes approved orders)
   */
  async deleteMultipleOrders(orderIds: string[]): Promise<void> {
    if (!orderIds || orderIds.length === 0) return;

    const local = orderService.getLocalOrders();
    const approvedIds = new Set(local.filter(o => o.status === 'approved').map(o => o.id));
    const safeToDeleteIds = orderIds.filter(id => !approvedIds.has(id));

    if (safeToDeleteIds.length === 0) {
      console.warn('All selected orders are approved and protected from deletion.');
      return;
    }

    const idSet = new Set(safeToDeleteIds);

    // 1. Mark safe orders as permanently deleted
    markOrdersAsDeleted(safeToDeleteIds);

    // 2. Clean from local cache
    try {
      const updatedLocal = orderService.getLocalOrders().filter(o => !idSet.has(o.id));
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updatedLocal));
    } catch (e) {
      // ignore
    }

    // 3. Delete from Firestore in parallel
    const deletePromises = safeToDeleteIds.map(async (id) => {
      try {
        const docRef = doc(db, COLLECTION_NAME, id);
        const snap = await getDoc(docRef);
        if (snap.exists() && (snap.data() as ESimOrder).status === 'approved') {
          return;
        }
        await deleteDoc(docRef);
      } catch (err) {
        console.warn(`Firestore delete failed for order ${id}:`, err);
      }
    });

    await Promise.all(deletePromises);
  },

  /**
   * Delete all declined orders (Admin quick clean)
   */
  async clearDeclinedOrders(orders: ESimOrder[]): Promise<number> {
    const declinedIds = orders.filter(o => o.status === 'declined').map(o => o.id);
    if (declinedIds.length > 0) {
      await orderService.deleteMultipleOrders(declinedIds);
    }
    return declinedIds.length;
  },

  /**
   * Helper to retrieve locally cached orders
   */
  getLocalOrders(): ESimOrder[] {
    try {
      const stored = localStorage.getItem(LOCAL_ORDERS_KEY);
      const orders: ESimOrder[] = stored ? JSON.parse(stored) : [];
      const deletedIds = getDeletedOrderIds();
      return orders.filter(o => !deletedIds.has(o.id));
    } catch (e) {
      return [];
    }
  }
};
