/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EmployeeVerification } from '../types';
import { db } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  onSnapshot, 
  updateDoc, 
  deleteDoc,
  query,
  where
} from 'firebase/firestore';

const COLLECTION_NAME = 'employees';
const LOCAL_STORAGE_KEY = 'coach_travel_employees_cache_v1';

export function generateEmployeeCode(): string {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `CT-EMP-${randomNum}`;
}

export function buildVerificationUrl(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/verify-employee/${encodeURIComponent(code)}`;
}

class EmployeeService {
  private localEmployees: Map<string, EmployeeVerification> = new Map();

  constructor() {
    this.loadFromLocalStorage();
  }

  private loadFromLocalStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (data) {
        const parsed: EmployeeVerification[] = JSON.parse(data);
        parsed.forEach(emp => this.localEmployees.set(emp.id, emp));
      }
    } catch (e) {
      console.warn('Failed to load local employees:', e);
    }
  }

  private saveToLocalStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const list = Array.from(this.localEmployees.values());
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('Failed to save local employees:', e);
    }
  }

  /**
   * Create a new verified employee record
   */
  public async createEmployee(data: {
    fullName: string;
    roleTitle?: string;
    department?: string;
    phone?: string;
    email?: string;
    notes?: string;
    customCode?: string;
  }): Promise<{ success: boolean; employee?: EmployeeVerification; link?: string; error?: string }> {
    const trimmedName = data.fullName.trim();
    if (!trimmedName) {
      return { success: false, error: 'تکایە ناوی تەواوی کارمەند بنووسە' };
    }

    const code = (data.customCode?.trim().toUpperCase()) || generateEmployeeCode();
    const id = `emp_${code.replace(/[^a-zA-Z0-9]/g, '_')}`;

    const newEmployee: EmployeeVerification = {
      id,
      code,
      fullName: trimmedName,
      roleTitle: data.roleTitle?.trim() || 'کارمەندی فەرمی',
      department: data.department?.trim() || 'بەشی گەشتوگوزار و فڕۆکەوانی',
      phone: data.phone?.trim() || undefined,
      email: data.email?.trim() || undefined,
      status: 'active',
      issuedDate: Date.now(),
      notes: data.notes?.trim() || undefined,
      verifiedBy: 'کۆمپانیای کۆچ تراڤڵ (Coach Travel Co.)'
    };

    // Store in local cache immediately
    this.localEmployees.set(id, newEmployee);
    this.saveToLocalStorage();

    // Persist to Firestore
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      const cleanedData: Record<string, any> = {};
      for (const [k, v] of Object.entries(newEmployee)) {
        if (v !== undefined) {
          cleanedData[k] = v;
        }
      }
      await setDoc(docRef, cleanedData);
    } catch (err) {
      console.warn('Firestore employee creation error, preserved in local cache:', err);
    }

    const link = buildVerificationUrl(code);
    return { success: true, employee: newEmployee, link };
  }

  /**
   * Subscribe in real-time to all employees for Admin management
   */
  public subscribeToEmployees(callback: (employees: EmployeeVerification[]) => void): () => void {
    let unsubscribeFirestore: (() => void) | null = null;

    const emitSorted = () => {
      const list = Array.from(this.localEmployees.values()).sort((a, b) => b.issuedDate - a.issuedDate);
      callback(list);
    };

    // Emit initial cached state immediately
    emitSorted();

    try {
      const colRef = collection(db, COLLECTION_NAME);
      unsubscribeFirestore = onSnapshot(colRef, (snapshot) => {
        snapshot.forEach((docSnap) => {
          const emp = docSnap.data() as EmployeeVerification;
          this.localEmployees.set(emp.id || docSnap.id, {
            ...emp,
            id: emp.id || docSnap.id
          });
        });
        this.saveToLocalStorage();
        emitSorted();
      }, (err) => {
        console.warn('Firestore employees subscription error, fallback to local:', err);
        emitSorted();
      });
    } catch (err) {
      console.warn('Failed to listen to employees collection:', err);
      emitSorted();
    }

    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }

  /**
   * Fetch a single employee by verification code (e.g. CT-EMP-123456 or ID)
   */
  public async getEmployeeByCode(codeQuery: string): Promise<EmployeeVerification | null> {
    if (!codeQuery) return null;
    const cleanQuery = decodeURIComponent(codeQuery).trim().toUpperCase();

    // 1. Check local cache first
    for (const emp of this.localEmployees.values()) {
      if (emp.code.toUpperCase() === cleanQuery || emp.id.toUpperCase() === cleanQuery) {
        return emp;
      }
    }

    // 2. Fetch from Firestore by document ID
    try {
      const potentialId = `emp_${cleanQuery.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const docRef = doc(db, COLLECTION_NAME, potentialId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const emp = snap.data() as EmployeeVerification;
        this.localEmployees.set(emp.id, emp);
        this.saveToLocalStorage();
        return emp;
      }

      // Check direct code as doc ID
      const directDocRef = doc(db, COLLECTION_NAME, cleanQuery);
      const directSnap = await getDoc(directDocRef);
      if (directSnap.exists()) {
        const emp = directSnap.data() as EmployeeVerification;
        this.localEmployees.set(emp.id, emp);
        this.saveToLocalStorage();
        return emp;
      }

      // Query by 'code' field
      const q = query(collection(db, COLLECTION_NAME), where('code', '==', cleanQuery));
      const querySnap = await getDocs(q);
      if (!querySnap.empty) {
        const emp = querySnap.docs[0].data() as EmployeeVerification;
        this.localEmployees.set(emp.id, emp);
        this.saveToLocalStorage();
        return emp;
      }

      // Fallback: check all docs for case-insensitive match
      const allDocs = await getDocs(collection(db, COLLECTION_NAME));
      for (const d of allDocs.docs) {
        const data = d.data() as EmployeeVerification;
        if (data.code && data.code.toUpperCase() === cleanQuery) {
          this.localEmployees.set(data.id, data);
          this.saveToLocalStorage();
          return data;
        }
      }
    } catch (err) {
      console.warn('Error fetching employee from Firestore:', err);
    }

    return null;
  }

  /**
   * Toggle employee active / inactive status
   */
  public async toggleStatus(id: string, currentStatus: 'active' | 'inactive'): Promise<boolean> {
    const nextStatus: 'active' | 'inactive' = currentStatus === 'active' ? 'inactive' : 'active';
    const emp = this.localEmployees.get(id);
    if (emp) {
      emp.status = nextStatus;
      this.localEmployees.set(id, emp);
      this.saveToLocalStorage();
    }

    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(docRef, { status: nextStatus });
      return true;
    } catch (err) {
      console.warn('Firestore status toggle failed:', err);
      return true; // cached
    }
  }

  /**
   * Delete an employee record
   */
  public async deleteEmployee(id: string): Promise<boolean> {
    this.localEmployees.delete(id);
    this.saveToLocalStorage();

    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(docRef);
      return true;
    } catch (err) {
      console.warn('Firestore employee deletion error:', err);
      return true;
    }
  }
}

export const employeeService = new EmployeeService();
