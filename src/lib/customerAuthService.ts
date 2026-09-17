/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomerUser } from '../types';
import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  orderBy 
} from 'firebase/firestore';

const STORAGE_KEY = 'coach_customer_session_v1';
const LOCAL_USERS_KEY = 'coach_registered_users';

export function normalizePhoneNumber(phone: string): string {
  const clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('964')) {
    return '0' + clean.substring(3);
  }
  if (clean.startsWith('0')) {
    return clean;
  }
  return '0' + clean;
}

export function formatPhoneForDisplay(phone: string): string {
  const norm = normalizePhoneNumber(phone);
  if (norm.length === 11) {
    return `${norm.slice(0, 4)} ${norm.slice(4, 7)} ${norm.slice(7)}`;
  }
  return phone;
}

class CustomerAuthService {
  private listeners: ((user: CustomerUser | null) => void)[] = [];
  private currentUser: CustomerUser | null = null;

  constructor() {
    this.loadInitialUser();
  }

  private loadInitialUser() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.currentUser = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to load user from localStorage:', e);
    }
  }

  public getCurrentUser(): CustomerUser | null {
    return this.currentUser;
  }

  public subscribe(callback: (user: CustomerUser | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notify(user: CustomerUser | null) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    this.listeners.forEach(cb => cb(user));
  }

  /**
   * Register a new user with Phone Number and Password
   */
  public async signUp(
    phoneNumber: string,
    fullName: string,
    password: string
  ): Promise<{ success: boolean; user?: CustomerUser; error?: string }> {
    const cleanPhone = normalizePhoneNumber(phoneNumber);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'تکایە ژمارە مۆبایلێکی دروست بنووسە (بۆ نموونە: 07703330200)' };
    }
    if (!fullName.trim()) {
      return { success: false, error: 'تکایە ناوی تەواوی خۆت بنووسە' };
    }
    if (!password || password.length < 4) {
      return { success: false, error: 'وشەی نهێنی دەبێت بەلایەنی کەمەوە ٤ پیت یان ژمارە بێت' };
    }

    const userId = `user_${cleanPhone}`;

    try {
      // Check if user already exists
      const userDocRef = doc(db, 'customer_users', userId);
      const existingDoc = await getDoc(userDocRef);

      if (existingDoc.exists()) {
        return { success: false, error: 'ئەم ژمارە مۆبایلە پێشتر هەژماری پێ دروستکراوە. تکایە بچۆ ژوورەوە.' };
      }

      const newUser: CustomerUser = {
        id: userId,
        phoneNumber: cleanPhone,
        fullName: fullName.trim(),
        createdAt: Date.now(),
        password: password, // In client applet prototype
      };

      await setDoc(userDocRef, newUser);
      this.notify(newUser);

      return { success: true, user: newUser };
    } catch (err: any) {
      console.warn('Firestore sign up error, falling back to local storage:', err);
      // Fallback for offline/static environments
      const localUsersStr = localStorage.getItem('coach_registered_users') || '{}';
      const localUsers = JSON.parse(localUsersStr);

      if (localUsers[cleanPhone]) {
        return { success: false, error: 'ئەم ژمارە مۆبایلە پێشتر هەژماری پێ دروستکراوە. تکایە بچۆ ژوورەوە.' };
      }

      const newUser: CustomerUser = {
        id: userId,
        phoneNumber: cleanPhone,
        fullName: fullName.trim(),
        createdAt: Date.now(),
        password: password,
      };

      localUsers[cleanPhone] = newUser;
      localStorage.setItem('coach_registered_users', JSON.stringify(localUsers));
      this.notify(newUser);

      return { success: true, user: newUser };
    }
  }

  /**
   * Sign in with Phone Number and Password
   */
  public async signIn(
    phoneNumber: string,
    password: string
  ): Promise<{ success: boolean; user?: CustomerUser; error?: string }> {
    const cleanPhone = normalizePhoneNumber(phoneNumber);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'تکایە ژمارە مۆبایلێکی دروست بنووسە' };
    }
    if (!password) {
      return { success: false, error: 'تکایە وشەی نهێنی بنووسە' };
    }

    const userId = `user_${cleanPhone}`;

    try {
      const userDocRef = doc(db, 'customer_users', userId);
      const docSnap = await getDoc(userDocRef);

      if (docSnap.exists()) {
        const userData = docSnap.data() as CustomerUser;
        if (userData.password && userData.password !== password) {
          return { success: false, error: 'وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵبدەرەوە.' };
        }

        this.notify(userData);
        return { success: true, user: userData };
      }
    } catch (err) {
      console.warn('Firestore sign in check failed, checking local users:', err);
    }

    // Check local storage users fallback
    try {
      const localUsersStr = localStorage.getItem('coach_registered_users') || '{}';
      const localUsers = JSON.parse(localUsersStr);
      if (localUsers[cleanPhone]) {
        const userData = localUsers[cleanPhone] as CustomerUser;
        if (userData.password && userData.password !== password) {
          return { success: false, error: 'وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵبدەرەوە.' };
        }
        this.notify(userData);
        return { success: true, user: userData };
      }
    } catch (e) {
      // ignore
    }

    return { success: false, error: 'هیچ هەژمارێک بەم ژمارە مۆبایلە نەدۆزرایەوە. تکایە سەرەتا هەژمار دروست بکە.' };
  }

  public signOut(): void {
    this.notify(null);
  }

  public signOutCustomer(): void {
    this.signOut();
  }

  /**
   * Quick login/registration with phone only (used for seamless WhatsApp orders)
   */
  public async loginWithPhoneOnly(
    phoneNumber: string,
    fullName: string
  ): Promise<{ success: boolean; user?: CustomerUser; error?: string }> {
    const cleanPhone = normalizePhoneNumber(phoneNumber);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'تکایە ژمارە مۆبایلێکی دروست بنووسە' };
    }
    const userId = `user_${cleanPhone}`;
    try {
      const userDocRef = doc(db, 'customer_users', userId);
      const existingDoc = await getDoc(userDocRef);
      if (existingDoc.exists()) {
        const existingData = existingDoc.data() as CustomerUser;
        this.notify(existingData);
        return { success: true, user: existingData };
      }
      const newUser: CustomerUser = {
        id: userId,
        phoneNumber: cleanPhone,
        fullName: fullName.trim() || 'کڕیار',
        createdAt: Date.now(),
      };
      await setDoc(userDocRef, newUser);
      this.notify(newUser);
      return { success: true, user: newUser };
    } catch (e: any) {
      const fallbackUser: CustomerUser = {
        id: userId,
        phoneNumber: cleanPhone,
        fullName: fullName.trim() || 'کڕیار',
        createdAt: Date.now(),
      };
      this.notify(fallbackUser);
      return { success: true, user: fallbackUser };
    }
  }

  public subscribeToAuth(callback: (user: CustomerUser | null) => void): () => void {
    return this.subscribe(callback);
  }

  /**
   * Realtime subscription for Admin to view and manage all registered customer users
   */
  public subscribeToAllUsers(callback: (users: CustomerUser[]) => void): () => void {
    let unsubscribeFirestore: (() => void) | null = null;

    const mergeWithLocal = (firestoreUsers: CustomerUser[]) => {
      const localUsers = this.getAllLocalUsers();
      const userMap = new Map<string, CustomerUser>();
      firestoreUsers.forEach(u => userMap.set(u.id, u));
      localUsers.forEach(u => {
        if (!userMap.has(u.id)) {
          userMap.set(u.id, u);
        }
      });
      const sorted = Array.from(userMap.values()).sort((a, b) => b.createdAt - a.createdAt);
      callback(sorted);
    };

    try {
      const q = query(collection(db, 'customer_users'), orderBy('createdAt', 'desc'));
      unsubscribeFirestore = onSnapshot(q, (snapshot) => {
        const firestoreUsers: CustomerUser[] = [];
        snapshot.forEach((d) => {
          firestoreUsers.push(d.data() as CustomerUser);
        });
        mergeWithLocal(firestoreUsers);
      }, (err) => {
        console.warn('Firestore users subscription fallback to local:', err);
        mergeWithLocal([]);
      });
    } catch (err) {
      console.warn('Could not setup firestore users listener:', err);
      mergeWithLocal([]);
    }

    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }

  /**
   * Helper to retrieve all locally cached/registered users
   */
  public getAllLocalUsers(): CustomerUser[] {
    try {
      const raw = localStorage.getItem(LOCAL_USERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === 'object') {
        return Object.values(parsed) as CustomerUser[];
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Update a customer user's profile details (Admin or User)
   */
  public async updateCustomerUser(userId: string, data: Partial<CustomerUser>): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Update in Firestore
      try {
        const userDocRef = doc(db, 'customer_users', userId);
        await updateDoc(userDocRef, {
          ...data,
          updatedAt: Date.now()
        });
      } catch (fsErr) {
        console.warn('Firestore update customer user failed, updating locally:', fsErr);
      }

      // 2. Update in Local Storage
      try {
        const localUsersStr = localStorage.getItem(LOCAL_USERS_KEY) || '{}';
        const localUsers = JSON.parse(localUsersStr);
        // Look up by phone or ID
        let targetKey = '';
        for (const [k, v] of Object.entries(localUsers)) {
          if ((v as CustomerUser).id === userId || (v as CustomerUser).phoneNumber === data.phoneNumber) {
            targetKey = k;
            break;
          }
        }
        if (targetKey && localUsers[targetKey]) {
          localUsers[targetKey] = { ...localUsers[targetKey], ...data };
          localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
        }

        // If currently signed in user, update session as well
        if (this.currentUser && this.currentUser.id === userId) {
          this.notify({ ...this.currentUser, ...data });
        }
      } catch (e) {
        // ignore
      }

      return { success: true };
    } catch (err: any) {
      console.error('Failed to update customer user:', err);
      return { success: false, error: err.message || 'نەتوانرا زانیارییەکان نوێ بکرێنەوە.' };
    }
  }

  /**
   * Admin create customer user
   */
  public async createCustomerByAdmin(data: {
    phoneNumber: string;
    fullName: string;
    password?: string;
    notes?: string;
  }): Promise<{ success: boolean; user?: CustomerUser; error?: string }> {
    const cleanPhone = normalizePhoneNumber(data.phoneNumber);
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: 'تکایە ژمارە مۆبایلێکی دروست بنووسە' };
    }
    if (!data.fullName.trim()) {
      return { success: false, error: 'تکایە ناوی بەکارهێنەر بنووسە' };
    }

    const userId = `user_${cleanPhone}`;
    const newUser: CustomerUser = {
      id: userId,
      phoneNumber: cleanPhone,
      fullName: data.fullName.trim(),
      createdAt: Date.now(),
      password: data.password || '123456',
      notes: data.notes || ''
    };

    try {
      const userDocRef = doc(db, 'customer_users', userId);
      const existingDoc = await getDoc(userDocRef);
      if (existingDoc.exists()) {
        return { success: false, error: 'ئەم ژمارە مۆبایلە پێشتر هەژماری پێ دروستکراوە.' };
      }

      await setDoc(userDocRef, newUser);

      // Save locally too
      const localUsersStr = localStorage.getItem(LOCAL_USERS_KEY) || '{}';
      const localUsers = JSON.parse(localUsersStr);
      localUsers[cleanPhone] = newUser;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));

      return { success: true, user: newUser };
    } catch (err: any) {
      console.warn('Firestore admin create user error, saving locally:', err);
      const localUsersStr = localStorage.getItem(LOCAL_USERS_KEY) || '{}';
      const localUsers = JSON.parse(localUsersStr);
      if (localUsers[cleanPhone]) {
        return { success: false, error: 'ئەم ژمارە مۆبایلە پێشتر تۆمارکراوە.' };
      }
      localUsers[cleanPhone] = newUser;
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
      return { success: true, user: newUser };
    }
  }

  /**
   * Delete a customer user from Firestore and LocalStorage
   */
  public async deleteCustomerUser(userId: string, phoneNumber?: string): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Delete from Firestore
      try {
        const userDocRef = doc(db, 'customer_users', userId);
        await deleteDoc(userDocRef);
      } catch (fsErr) {
        console.warn('Firestore delete user error, proceeding with local cleanup:', fsErr);
      }

      // 2. Delete from LocalStorage
      try {
        const localUsersStr = localStorage.getItem(LOCAL_USERS_KEY) || '{}';
        const localUsers = JSON.parse(localUsersStr);
        let updated = false;

        for (const [k, v] of Object.entries(localUsers)) {
          const userObj = v as CustomerUser;
          if (userObj.id === userId || (phoneNumber && normalizePhoneNumber(userObj.phoneNumber) === normalizePhoneNumber(phoneNumber))) {
            delete localUsers[k];
            updated = true;
          }
        }

        if (updated) {
          localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(localUsers));
        }

        // If currently signed in user, sign out
        if (this.currentUser && (this.currentUser.id === userId || (phoneNumber && normalizePhoneNumber(this.currentUser.phoneNumber) === normalizePhoneNumber(phoneNumber)))) {
          this.signOut();
        }
      } catch (e) {
        console.warn('Error clearing user from local storage:', e);
      }

      return { success: true };
    } catch (err: any) {
      console.error('Failed to delete customer user:', err);
      return { success: false, error: err.message || 'نەتوانرا بەکارهێنەر بسڕدرێتەوە' };
    }
  }

  /**
   * Delete multiple customer users
   */
  public async deleteMultipleUsers(userIds: string[]): Promise<{ success: boolean; error?: string }> {
    try {
      for (const id of userIds) {
        await this.deleteCustomerUser(id);
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to delete multiple users:', err);
      return { success: false, error: err.message || 'نەتوانرا بەکارهێنەرەکان بسڕدرێنەوە' };
    }
  }
}

export const customerAuthService = new CustomerAuthService();
