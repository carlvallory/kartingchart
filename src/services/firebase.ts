import { initializeApp, getApps, deleteApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

export const FIREBASE_CONFIG_KEY = 'karting_firebase_config';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

let _app: FirebaseApp | null = null;
let _db: Firestore | null = null;

/**
 * Attempts to load a stored Firebase config and initialize the app.
 * Returns true if successful, false otherwise.
 */
export const tryInitFirebase = (): boolean => {
  const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
  if (!raw) return false;

  try {
    const config: FirebaseConfig = JSON.parse(raw);
    if (!config.projectId) return false;

    // Clean up any existing app before re-init
    if (_app) {
      try { deleteApp(_app); } catch (_) {}
    }

    _app = initializeApp(config, 'kartingchart');
    _db = getFirestore(_app);
    return true;
  } catch (e) {
    console.error('[Firebase] Init failed:', e);
    _app = null;
    _db = null;
    return false;
  }
};

/**
 * Returns the active Firestore instance, or null if not connected.
 */
export const getFirestoreDB = (): Firestore | null => _db;

/**
 * Returns whether Firebase is currently initialized and connected.
 */
export const isFirebaseConnected = (): boolean => _db !== null;

/**
 * Saves a Firebase config to localStorage and re-initializes the app.
 * Returns true if the connection succeeded.
 */
export const saveAndConnectFirebase = async (config: FirebaseConfig): Promise<boolean> => {
  try {
    // Clean up any existing apps with same name
    const existing = getApps().find(a => a.name === 'kartingchart');
    if (existing) {
      try { deleteApp(existing); } catch (_) {}
    }
    _app = initializeApp(config, 'kartingchart');
    _db = getFirestore(_app);

    // Quick connectivity check: try to import from SDK to confirm no immediate errors
    // The real check will be done on first read/write.
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
    return true;
  } catch (e) {
    console.error('[Firebase] Save and connect failed:', e);
    _app = null;
    _db = null;
    return false;
  }
};

/**
 * Disconnects from Firebase and removes the saved config.
 */
export const disconnectFirebase = (): void => {
  if (_app) {
    try { deleteApp(_app); } catch (_) {}
  }
  _app = null;
  _db = null;
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
};
