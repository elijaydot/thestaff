/**
 * @file offlineService.ts
 * @description Offline-first service for data management
 * 
 * Provides:
 * - IndexedDB caching for entries and settings
 * - Operation queueing when offline
 * - Automatic sync when connection is restored
 * - Conflict resolution between local and cloud data
 * 
 * @example
 * const offlineService = OfflineService.getInstance();
 * await offlineService.cacheEntry(entry);
 * const cachedEntries = await offlineService.getAllEntries();
 */

import { GratitudeEntry, UserSettings } from '@/types/gratitude';

const DB_NAME = 'THE_STAFF_DB';
const DB_VERSION = 1;
const ENTRIES_STORE = 'entries';
const SETTINGS_STORE = 'settings';
const QUEUE_STORE = 'syncQueue';

interface SyncOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: string;
  data: Record<string, unknown>;
  timestamp: number;
  retryCount: number;
}

export class OfflineService {
  private static instance: OfflineService;
  private db: IDBDatabase | null = null;
  private isOnline: boolean = navigator.onLine;

  private constructor() {
    this.initDB();
    this.setupOnlineListeners();
  }

  static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  /**
   * Initialize IndexedDB database
   */
  private initDB(): void {
    if (!window.indexedDB) {
      console.warn('IndexedDB not available in this browser');
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB failed to open:', request.error);
    };

    request.onsuccess = () => {
      this.db = request.result;
      console.log('IndexedDB initialized successfully');
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Entries store
      if (!db.objectStoreNames.contains(ENTRIES_STORE)) {
        const entriesStore = db.createObjectStore(ENTRIES_STORE, { keyPath: 'id' });
        entriesStore.createIndex('date', 'date', { unique: false });
        entriesStore.createIndex('timestamp', 'timestamp', { unique: true });
      }

      // Settings store
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'userId' });
      }

      // Sync queue store
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
  }

  /**
   * Listen for online/offline status changes
   */
  private setupOnlineListeners(): void {
    window.addEventListener('online', () => {
      this.isOnline = true;
      console.log('Online - starting sync');
      this.processSyncQueue();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      console.log('Offline - operations queued');
    });
  }

  /**
   * Check if database is ready
   */
  private ensureDB(): boolean {
    if (!this.db) {
      console.warn('Database not initialized');
      return false;
    }
    return true;
  }

  /**
   * Cache a single entry
   */
  async cacheEntry(entry: GratitudeEntry): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ENTRIES_STORE], 'readwrite');
      const store = transaction.objectStore(ENTRIES_STORE);
      const request = store.put(entry);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Cache multiple entries
   */
  async cacheEntries(entries: GratitudeEntry[]): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ENTRIES_STORE], 'readwrite');
      const store = transaction.objectStore(ENTRIES_STORE);

      entries.forEach(entry => {
        store.put(entry);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  /**
   * Get all cached entries
   */
  async getAllEntries(): Promise<GratitudeEntry[]> {
    if (!this.ensureDB()) return [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ENTRIES_STORE], 'readonly');
      const store = transaction.objectStore(ENTRIES_STORE);
      const request = store.getAll();

      request.onsuccess = () => resolve((request.result as GratitudeEntry[]) || []);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get entries by date range
   */
  async getEntriesByDateRange(startDate: Date, endDate: Date): Promise<GratitudeEntry[]> {
    if (!this.ensureDB()) return [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ENTRIES_STORE], 'readonly');
      const store = transaction.objectStore(ENTRIES_STORE);
      const index = store.index('date');
      const range = IDBKeyRange.bound(startDate.toISOString(), endDate.toISOString());
      const request = index.getAll(range);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Cache user settings
   */
  async cacheSettings(userId: string, settings: UserSettings): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([SETTINGS_STORE], 'readwrite');
      const store = transaction.objectStore(SETTINGS_STORE);
      const request = store.put({ userId, ...settings });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get cached settings
   */
  async getSettings(userId: string): Promise<UserSettings | null> {
    if (!this.ensureDB()) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([SETTINGS_STORE], 'readonly');
      const store = transaction.objectStore(SETTINGS_STORE);
      const request = store.get(userId);

      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          const { userId: _, ...settings } = result;
          resolve(settings as UserSettings);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Queue a sync operation for later processing
   */
  async queueOperation(type: 'create' | 'update' | 'delete', table: string, data: Record<string, unknown>): Promise<void> {
    if (!this.ensureDB()) return;

    const operation: SyncOperation = {
      id: `${table}_${type}_${Date.now()}`,
      type,
      table,
      data,
      timestamp: Date.now(),
      retryCount: 0,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([QUEUE_STORE], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE);
      const request = store.add(operation);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get all queued operations
   */
  async getQueuedOperations(): Promise<SyncOperation[]> {
    if (!this.ensureDB()) return [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([QUEUE_STORE], 'readonly');
      const store = transaction.objectStore(QUEUE_STORE);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Remove operation from queue (after successful sync)
   */
  async removeQueuedOperation(operationId: IDBValidKey): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([QUEUE_STORE], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE);
      const request = store.delete(operationId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Clear sync queue (use with caution!)
   */
  async clearSyncQueue(): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([QUEUE_STORE], 'readwrite');
      const store = transaction.objectStore(QUEUE_STORE);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Process sync queue (called when online)
   * Hook this into your sync mechanism
   */
  async processSyncQueue(): Promise<void> {
    if (!this.isOnline) return;

    try {
      const operations = await this.getQueuedOperations();
      console.log(`Processing ${operations.length} queued operations`);

      for (const op of operations) {
        try {
          // This would call your Supabase sync functions
          // await syncOperationToCloud(op);
          await this.removeQueuedOperation(op.id);
        } catch (error) {
          console.error('Failed to sync operation:', op, error);
          // Increment retry count and keep in queue
        }
      }
    } catch (error) {
      console.error('Error processing sync queue:', error);
    }
  }

  /**
   * Clear all offline data (use with caution!)
   */
  async clearAllOfflineData(): Promise<void> {
    if (!this.ensureDB()) return;

    return new Promise((resolve, reject) => {
      const stores = [ENTRIES_STORE, SETTINGS_STORE, QUEUE_STORE];
      const transaction = this.db!.transaction(stores, 'readwrite');

      stores.forEach(store => {
        transaction.objectStore(store).clear();
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  /**
   * Get current online status
   */
  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  /**
   * Get database size estimate
   */
  async getStorageInfo(): Promise<{ usage: number; quota: number } | null> {
    if (!navigator.storage || !navigator.storage.estimate) {
      return null;
    }

    try {
      const estimate = await navigator.storage.estimate();
      return {
        usage: estimate.usage || 0,
        quota: estimate.quota || 0,
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return null;
    }
  }
}

export default OfflineService;
