import {
  CropTransform,
  CurvePoint,
  EditParameters,
  ExportConfig,
  PhotoItem,
  PresetCategory,
} from '../types/editor';

const DB_NAME = 'lumabatch_studio_db';
const DB_VERSION = 1;

const STORE_PHOTOS = 'photos';
const STORE_BLOBS = 'blobs';
const STORE_META = 'meta';

export interface StoredPhotoMeta {
  id: string;
  order: number;
  name: string;
  fileSize?: number;
  presetId: string | null;
  presetStrength: number;
  manualAdjustments: EditParameters;
  customCurveOverride: CurvePoint[] | null;
  crop?: CropTransform;
  status: 'pending' | 'applied';
  selected: boolean;
}

export interface StoredSessionMeta {
  activePhotoId: string | null;
  selectedPresetCategory: PresetCategory | 'all';
  exportConfig?: ExportConfig;
  syncIncludeCrop?: boolean;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Could not open IndexedDB'));
    };
  });

  return dbPromise;
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction error'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function photoToMeta(photo: PhotoItem, order: number): StoredPhotoMeta {
  return {
    id: photo.id,
    order,
    name: photo.name,
    fileSize: photo.fileSize,
    presetId: photo.presetId,
    presetStrength: photo.presetStrength,
    manualAdjustments: photo.manualAdjustments,
    customCurveOverride: photo.customCurveOverride,
    crop: photo.crop,
    status: photo.status,
    selected: photo.selected,
  };
}

/**
 * Persists newly imported photo binaries (write-once) + initial metadata.
 */
export async function saveImportedPhotosToDb(
  newPhotos: PhotoItem[],
  startOrder: number
): Promise<void> {
  if (newPhotos.length === 0) return;
  const db = await openDb();
  const tx = db.transaction([STORE_BLOBS, STORE_PHOTOS], 'readwrite');
  const blobStore = tx.objectStore(STORE_BLOBS);
  const photoStore = tx.objectStore(STORE_PHOTOS);

  newPhotos.forEach((photo, idx) => {
    if (photo.file) {
      blobStore.put({ id: photo.id, blob: photo.file });
    }
    photoStore.put(photoToMeta(photo, startOrder + idx));
  });

  await txDone(tx);
}

/**
 * Lightweight sync of edit parameters and session state ONLY (never rewrites multi-MB blobs).
 */
export async function syncSessionEditsToDb(
  photos: PhotoItem[],
  sessionMeta: StoredSessionMeta
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_PHOTOS, STORE_META], 'readwrite');
  const photoStore = tx.objectStore(STORE_PHOTOS);
  const metaStore = tx.objectStore(STORE_META);

  photos.forEach((photo, idx) => {
    photoStore.put(photoToMeta(photo, idx));
  });

  metaStore.put({ key: 'session', ...sessionMeta });
  await txDone(tx);
}

/**
 * Deletes a single photo's metadata and binary blob atomically.
 */
export async function deletePhotoFromDb(photoId: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_PHOTOS, STORE_BLOBS], 'readwrite');
  tx.objectStore(STORE_PHOTOS).delete(photoId);
  tx.objectStore(STORE_BLOBS).delete(photoId);
  await txDone(tx);
}

/**
 * Clears all persisted photos, blobs, and session metadata cleanly.
 */
export async function clearSessionDb(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_PHOTOS, STORE_BLOBS, STORE_META], 'readwrite');
  tx.objectStore(STORE_PHOTOS).clear();
  tx.objectStore(STORE_BLOBS).clear();
  tx.objectStore(STORE_META).clear();
  await txDone(tx);
}

export interface LoadedSessionData {
  records: Array<{ meta: StoredPhotoMeta; blob: Blob }>;
  sessionMeta: StoredSessionMeta | null;
}

/**
 * Restores all persisted photo binaries, edit recipes, and session state on startup.
 */
export async function loadSessionFromDb(): Promise<LoadedSessionData> {
  const db = await openDb();
  const tx = db.transaction([STORE_PHOTOS, STORE_BLOBS, STORE_META], 'readonly');

  const photosReq = tx.objectStore(STORE_PHOTOS).getAll();
  const blobsReq = tx.objectStore(STORE_BLOBS).getAll();
  const metaReq = tx.objectStore(STORE_META).get('session');

  await txDone(tx);

  const photoMetas = (photosReq.result as StoredPhotoMeta[] | undefined) ?? [];
  const blobEntries =
    (blobsReq.result as Array<{ id: string; blob: Blob }> | undefined) ?? [];
  const blobMap = new Map<string, Blob>();
  for (const entry of blobEntries) {
    if (entry && entry.id && entry.blob) {
      blobMap.set(entry.id, entry.blob);
    }
  }

  photoMetas.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const records: Array<{ meta: StoredPhotoMeta; blob: Blob }> = [];
  for (const meta of photoMetas) {
    const blob = blobMap.get(meta.id);
    if (blob) {
      records.push({ meta, blob });
    }
  }

  const rawMeta = metaReq.result as (StoredSessionMeta & { key: string }) | undefined;
  const sessionMeta: StoredSessionMeta | null = rawMeta
    ? {
        activePhotoId: rawMeta.activePhotoId ?? null,
        selectedPresetCategory: rawMeta.selectedPresetCategory ?? 'all',
        exportConfig: rawMeta.exportConfig,
        syncIncludeCrop:
          typeof rawMeta.syncIncludeCrop === 'boolean' ? rawMeta.syncIncludeCrop : false,
      }
    : null;

  return { records, sessionMeta };
}
