import { initializeApp, getApps } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

export interface ConnectionStatus {
  checked: boolean;
  connected: boolean;
  status: 'checking' | 'connected' | 'offline' | 'permission_denied' | 'error';
  message: string;
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Explicit database ID required for AI Studio provisioned Enterprise Firestore
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// Ensure Firebase Auth persists across page reloads
export const authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error('Firebase Auth persistence configuration failed:', err);
});

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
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
  throw new Error(JSON.stringify(errInfo));
}

export function formatReadableError(error: unknown, fallback = 'Operation failed. Please try again.'): string {
  if (!error) return fallback;
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) return parsed.error;
  } catch {
    // not JSON
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password. Please check your credentials.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with this email address.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email address.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Use Google Sign-In or enable Email/Password.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (raw.includes('auth/network-request-failed') || raw.includes('the client is offline')) {
    return 'Network connection lost. Check your internet connection and retry.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'Permission denied by Firestore security rules. Confirm you are signed in with the right account and rules are deployed.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Firestore daily free-tier quota exceeded. Quota resets at midnight Pacific.';
  }
  if (raw.includes('requires an index')) {
    return 'A Firestore composite index is required for this query. Check browser console for the index creation link.';
  }
  return raw || fallback;
}

/**
 * Honest startup connectivity check — never silently reports connected on failure.
 */
export async function testConnection(): Promise<ConnectionStatus> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      checked: true,
      connected: false,
      status: 'offline',
      message: 'Browser appears offline. Reconnect to sync with Firestore.',
    };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      checked: true,
      connected: true,
      status: 'connected',
      message: 'Connected to Cloud Firestore.',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline') || msg.includes('unavailable')) {
      return {
        checked: true,
        connected: false,
        status: 'offline',
        message: 'Unable to reach Cloud Firestore. Check your connection or Firebase config.',
      };
    }
    // A permission-denied response on the locked test/connection sentinel proves
    // the server IS reachable and enforcing default-deny security rules!
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return {
        checked: true,
        connected: true,
        status: 'connected',
        message: 'Connected to Cloud Firestore (security rules active).',
      };
    }
    return {
      checked: true,
      connected: false,
      status: 'error',
      message: formatReadableError(error, 'Firestore connection error.'),
    };
  }
}

export async function uploadStorageFile(
  path: string,
  file: File,
  maxBytes = 15 * 1024 * 1024
): Promise<{ url: string; name: string; contentType: string }> {
  if (file.size > maxBytes) {
    throw new Error(`File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))}MB).`);
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${path}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
  const url = await getDownloadURL(storageRef);
  return { url, name: file.name, contentType: file.type || 'application/octet-stream' };
}
