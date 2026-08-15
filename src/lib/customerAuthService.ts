/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomerUser } from '../types';
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const STORAGE_KEY = 'coach_customer_session_v1';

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

  public subscribeToAuth(callback: (user: CustomerUser | null) => void): () => void {
    return this.subscribe(callback);
  }
}

export const customerAuthService = new CustomerAuthService();
