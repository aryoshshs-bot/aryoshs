import { PDFMetadata, AppSettings } from '../types';
import { db, auth } from './firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  onSnapshot,
  setDoc,
  getDoc,
  updateDoc,
  increment
} from 'firebase/firestore';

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
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const COLLECTION_NAME = 'packages';

export const packageService = {
  getPackages: async (): Promise<PDFMetadata[]> => {
    try {
      const q = query(collection(db, COLLECTION_NAME), orderBy('uploadDate', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PDFMetadata));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      return [];
    }
  },

  subscribeToPackages: (callback: (packages: PDFMetadata[]) => void) => {
    const q = query(collection(db, COLLECTION_NAME), orderBy('uploadDate', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const packages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PDFMetadata));
      callback(packages);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
    });
  },

  addPackage: async (pkg: PDFMetadata) => {
    try {
      const { id, ...data } = pkg;
      await setDoc(doc(db, COLLECTION_NAME, id), data);
      return pkg;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${COLLECTION_NAME}/${pkg.id}`);
    }
  },

  incrementViews: async (id: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(docRef, {
        views: increment(1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${COLLECTION_NAME}/${COLLECTION_NAME}/${id}/views`);
    }
  },

  deletePackage: async (pkg: PDFMetadata) => {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, pkg.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${pkg.id}`);
    }
  },

  getSettings: async (): Promise<AppSettings | null> => {
    try {
      const docRef = doc(db, 'settings', 'global');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as AppSettings;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'settings/global');
      return null;
    }
  },

  subscribeToSettings: (callback: (settings: AppSettings | null) => void) => {
    const docRef = doc(db, 'settings', 'global');
    return onSnapshot(docRef, (doc) => {
      if (doc.exists()) {
        callback(doc.data() as AppSettings);
      } else {
        callback(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/global');
    });
  },

  updateSettings: async (settings: AppSettings) => {
    try {
      await setDoc(doc(db, 'settings', 'global'), settings);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/global');
    }
  }
};
