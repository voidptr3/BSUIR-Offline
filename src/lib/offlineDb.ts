import type {OfflineDataset, RawAnnouncement} from '../types/schedule';

const DB_NAME = 'raspisanie_offline_db';
const DB_VERSION = 1;
const STORE_DATASET = 'dataset';
const STORE_ANNOUNCEMENTS = 'announcements';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DATASET)) {
        db.createObjectStore(STORE_DATASET, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_ANNOUNCEMENTS)) {
        db.createObjectStore(STORE_ANNOUNCEMENTS, {keyPath: '_id'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open error'));
  });
}

export async function loadOfflineDataset(): Promise<OfflineDataset | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DATASET, 'readonly');
    const store = tx.objectStore(STORE_DATASET);
    const req = store.get('main');
    req.onsuccess = () => resolve((req.result as OfflineDataset | undefined) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflineDataset(dataset: OfflineDataset): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DATASET, 'readwrite');
    const store = tx.objectStore(STORE_DATASET);
    store.put(dataset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadOfflineAnnouncements(): Promise<RawAnnouncement[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANNOUNCEMENTS, 'readonly');
    const store = tx.objectStore(STORE_ANNOUNCEMENTS);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as RawAnnouncement[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflineAnnouncements(announcements: RawAnnouncement[]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANNOUNCEMENTS, 'readwrite');
    const store = tx.objectStore(STORE_ANNOUNCEMENTS);
    store.clear();
    for (const ann of announcements) {
      store.put(ann);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearOfflineDatabase(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_DATASET, STORE_ANNOUNCEMENTS], 'readwrite');
    tx.objectStore(STORE_DATASET).clear();
    tx.objectStore(STORE_ANNOUNCEMENTS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface UserPreferences {
  show602: boolean;
  showAllAuditories: boolean;
  showScheduleAnnouncements: boolean;
  pinnedAuditories: string[];
  theme: 'light' | 'dark';
  viewMode: 'cards' | 'grid';
}

const PREFS_KEY = 'raspisanie_offline_prefs_v1';

export function loadPreferences(): UserPreferences {
  const fallback: UserPreferences = {
    show602: false,
    showAllAuditories: false,
    showScheduleAnnouncements: true,
    pinnedAuditories: [],
    theme:
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light',
    viewMode:
      typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'grid' : 'cards',
  };

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...fallback,
      ...parsed,
      pinnedAuditories: Array.isArray(parsed.pinnedAuditories)
        ? parsed.pinnedAuditories
        : [],
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
