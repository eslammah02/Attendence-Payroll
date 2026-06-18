import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User, 
  signOut 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDocFromServer, 
  collection, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where 
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { Employee, AttendanceRecord, QuarterlyPerformance, UserAccount } from './types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore (resilient setup with fallback database ID if provided)
const dbId = (firebaseConfig as any).firestoreDatabaseId;
export const db = dbId ? getFirestore(app, dbId) : getFirestore(app);
export const auth = getAuth(app);

// Configure Google Auth and Request Google Drive Access Scope
export const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive');

// In-Memory Google Drive token management
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// ----------------------------------------------------
// SIRE/FIRESTORE ERROR HANDLERS (MANDATORY BLUEPRINT)
// ----------------------------------------------------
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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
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
  console.error('Firestore Error Detailed Object: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connections validation on initialization
export async function validateConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or networks.");
    }
  }
}
validateConnection();

// ----------------------------------------------------
// GOOGLE AUTHENTICATION & PORTAL SESSION API
// ----------------------------------------------------
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve OAuth access token from Firebase credential.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Sign-in error details: ', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logoutSession = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// ----------------------------------------------------
// FIRESTORE DATABASE HELPERS (REAL INTEGRATION)
// ----------------------------------------------------

export interface PendingOperation {
  id: string;
  type: 'set' | 'delete';
  collectionPath: string;
  docId: string;
  payload?: any;
  timestamp: number;
}

const PENDING_OPS_KEY = 'attendance_app_pending_ops';

function getPendingOperations(): PendingOperation[] {
  try {
    const data = localStorage.getItem(PENDING_OPS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function savePendingOperation(op: Omit<PendingOperation, 'id' | 'timestamp'>) {
  const pending = getPendingOperations();
  pending.push({
    ...op,
    id: Math.random().toString(36).substring(7),
    timestamp: Date.now()
  });
  localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(pending));
}

export async function processOfflineOperations() {
  if (!navigator.onLine) return;
  const pending = getPendingOperations();
  if (pending.length === 0) return;
  
  const remaining: PendingOperation[] = [];
  
  for (const op of pending) {
    try {
      if (op.type === 'set') {
        await setDoc(doc(db, op.collectionPath, op.docId), op.payload);
      } else if (op.type === 'delete') {
        await deleteDoc(doc(db, op.collectionPath, op.docId));
      }
    } catch (e: any) {
      console.error('Failed to sync offline operation:', op, e);
      // Keep if network related, discard if permission denied, etc.
      if (e.message && e.message.includes('Missing or insufficient permissions')) {
        // discard
      } else {
        remaining.push(op);
      }
    }
  }
  
  if (remaining.length === 0) {
    localStorage.removeItem(PENDING_OPS_KEY);
  } else {
    localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(remaining));
  }
}

// Queue syncer when app comes online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    processOfflineOperations();
  });
}

/**
 * Creates or overwites an account mapping
 */
export async function saveUserAccount(accountId: string, account: UserAccount) {
  const path = `accounts/${accountId}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'set', collectionPath: 'accounts', docId: accountId, payload: account });
    return;
  }
  try {
    await setDoc(doc(db, 'accounts', accountId), account);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserAccountFromFirestore(accountId: string) {
  const path = `accounts/${accountId}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'delete', collectionPath: 'accounts', docId: accountId });
    return;
  }
  try {
    await deleteDoc(doc(db, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Sync employees from Firestore in real-time
 */
export function syncEmployees(
  onUpdate: (employees: Employee[]) => void,
  onSeedNeeded: () => void
) {
  const path = 'employees';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onSeedNeeded();
        return;
      }
      const list: Employee[] = [];
      snapshot.forEach(doc => {
        list.push(doc.data() as Employee);
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Sync records from Firestore
 */
export function syncAttendanceRecords(
  onUpdate: (records: AttendanceRecord[]) => void,
  onSeedNeeded: () => void
) {
  const path = 'records';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onSeedNeeded();
        return;
      }
      const list: AttendanceRecord[] = [];
      snapshot.forEach(doc => {
        list.push(doc.data() as AttendanceRecord);
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Sync quarterly performances from Firestore
 */
export function syncPerformances(onUpdate: (perf: QuarterlyPerformance[]) => void) {
  const path = 'performances';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: QuarterlyPerformance[] = [];
      snapshot.forEach(doc => {
        list.push(doc.data() as QuarterlyPerformance);
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Sync database accounts from Firestore
 */
export function syncAccounts(onUpdate: (accounts: UserAccount[]) => void) {
  const path = 'accounts';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: UserAccount[] = [];
      snapshot.forEach(doc => {
        const data = doc.data() as UserAccount;
        list.push({ ...data, id: doc.id });
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Create or save an employee
 */
export async function saveEmployee(employee: Employee) {
  const path = `employees/${employee.id}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'set', collectionPath: 'employees', docId: employee.id, payload: employee });
    return;
  }
  try {
    await setDoc(doc(db, 'employees', employee.id), employee);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Delete an employee
 */
export async function deleteEmployeeFromFirestore(employeeId: string) {
  const path = `employees/${employeeId}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'delete', collectionPath: 'employees', docId: employeeId });
    return;
  }
  try {
    await deleteDoc(doc(db, 'employees', employeeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Create or Update Attendance record
 */
export async function saveAttendanceRecord(record: AttendanceRecord) {
  const path = `records/${record.id}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'set', collectionPath: 'records', docId: record.id, payload: record });
    return;
  }
  try {
    await setDoc(doc(db, 'records', record.id), record);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Delete attendance record
 */
export async function deleteRecordFromFirestore(recordId: string) {
  const path = `records/${recordId}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'delete', collectionPath: 'records', docId: recordId });
    return;
  }
  try {
    await deleteDoc(doc(db, 'records', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Create quarterly performance audit
 */
export async function savePerformance(perf: QuarterlyPerformance) {
  const path = `performances/${perf.id}`;
  if (!navigator.onLine) {
    savePendingOperation({ type: 'set', collectionPath: 'performances', docId: perf.id, payload: perf });
    return;
  }
  try {
    await setDoc(doc(db, 'performances', perf.id), perf);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ----------------------------------------------------
// GOOGLE DRIVE API OPERATIONS (WORKSPACE INTEGRATION)
// ----------------------------------------------------

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

/**
 * Lists files in the user's Google Drive matching specific criteria
 */
export async function listDriveFiles(): Promise<DriveFile[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Google Drive Access Token is missing. Please sign in with Google.');
  }

  // Filter for spreadsheets or documents or any files created/needed
  const q = "name contains 'Alkan Tanzania' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'text/csv'";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&orderBy=modifiedTime desc`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Failed to list Google Drive files');
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Upload sheet file directly to Google Drive as an Excel spreadsheet or text/csv
 */
export async function uploadToDrive(fileName: string, content: string, mimeType: string = 'text/csv'): Promise<DriveFile> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Google Drive Access Token is missing. Please sign in with Google.');
  }

  const metadata = {
    name: fileName,
    mimeType: 'application/vnd.google-apps.spreadsheet', // Converts text/csv automatically to beautiful interactive Google Sheet!
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', new Blob([content], { type: mimeType }));

  const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: form
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Excel upload to Google Drive failed.');
  }

  return await res.json();
}

/**
 * Delete a file in Google Drive (destructive must call confirm dialog)
 */
export async function deleteDriveFile(fileId: string): Promise<boolean> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Google Drive Access Token is missing. Please sign in with Google.');
  }

  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Failed to delete file from Google Drive');
  }

  return true;
}
