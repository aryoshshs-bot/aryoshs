import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot,
  query,
  orderBy
} from 'firebase/firestore';
import { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject 
} from 'firebase/storage';
import { db, auth, storage } from './firebase';
import { PDFMetadata } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
  UPLOAD = 'upload',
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
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const PACKAGE_COLLECTION = 'packages';

export const packageService = {
  subscribeToPackages: (onUpdate: (packages: PDFMetadata[]) => void) => {
    const q = query(collection(db, PACKAGE_COLLECTION), orderBy('uploadDate', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const packages = snapshot.docs.map(doc => doc.data() as PDFMetadata);
      onUpdate(packages);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, PACKAGE_COLLECTION);
    });
  },

  uploadFile: async (file: File, path: string) => {
    try {
      const fileRef = ref(storage, path);
      await uploadBytes(fileRef, file);
      return await getDownloadURL(fileRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPLOAD, path);
      return '';
    }
  },

  addPackage: async (pkg: PDFMetadata) => {
    try {
      await setDoc(doc(db, PACKAGE_COLLECTION, pkg.id), pkg);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${PACKAGE_COLLECTION}/${pkg.id}`);
    }
  },

  deletePackage: async (pkg: PDFMetadata) => {
    try {
      // 1. Delete Firestore Metadata
      await deleteDoc(doc(db, PACKAGE_COLLECTION, pkg.id));
      
      // 2. Delete Storage Files if they are internal urls
      if (pkg.url.includes('firebasestorage')) {
        const fileRef = ref(storage, `pdfs/${pkg.id}.pdf`);
        await deleteObject(fileRef).catch((e) => console.warn('PDF cleanup skipped:', e));
      }
      if (pkg.thumbnail && pkg.thumbnail.includes('firebasestorage')) {
        const thumbRef = ref(storage, `thumbnails/${pkg.id}`);
        await deleteObject(thumbRef).catch((e) => console.warn('Thumbnail cleanup skipped:', e));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${PACKAGE_COLLECTION}/${pkg.id}`);
    }
  }
};
