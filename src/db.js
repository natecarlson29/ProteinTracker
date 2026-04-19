const DB_NAME = 'protein-tracker';
const DB_VERSION = 1;

let dbInstance = null;

const DEFAULT_SETTINGS = {
  dailyGoal: 150,
  theme: 'system',
  presets: [
    { id: 'p1', label: 'Protein Shake', grams: 30 },
    { id: 'p2', label: 'Chicken Breast', grams: 35 },
    { id: 'p3', label: 'Greek Yogurt', grams: 15 },
    { id: 'p4', label: 'Eggs (2)', grams: 12 },
  ],
};

function wrapRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function wrapTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function openDB() {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('entries')) {
        const store = db.createObjectStore('entries', { keyPath: 'id', autoIncrement: true });
        store.createIndex('by-date', 'date', { unique: false });
        store.createIndex('by-date-created', ['date', 'createdAt'], { unique: false });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };

    request.onsuccess = async () => {
      dbInstance = request.result;
      await seedDefaults(dbInstance);
      resolve(dbInstance);
    };

    request.onerror = () => reject(request.error);
  });
}

async function seedDefaults(db) {
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const existing = await wrapRequest(store.get(key));
    if (existing === undefined) {
      store.put({ key, value });
    }
  }

  await wrapTransaction(tx);
}

export async function addEntry(date, label, grams) {
  const db = await openDB();
  const tx = db.transaction('entries', 'readwrite');
  const store = tx.objectStore('entries');
  const entry = { date, label, grams, createdAt: Date.now() };
  const id = await wrapRequest(store.add(entry));
  await wrapTransaction(tx);
  entry.id = id;
  window.dispatchEvent(new CustomEvent('db:entries-changed', { detail: { date } }));
  return entry;
}

export async function getEntriesByDate(date) {
  const db = await openDB();
  const tx = db.transaction('entries', 'readonly');
  const store = tx.objectStore('entries');
  const index = store.index('by-date-created');
  const range = IDBKeyRange.bound([date, 0], [date, Infinity]);
  return wrapRequest(index.getAll(range));
}

export async function getEntriesByDateRange(startDate, endDate) {
  const db = await openDB();
  const tx = db.transaction('entries', 'readonly');
  const store = tx.objectStore('entries');
  const index = store.index('by-date');
  const range = IDBKeyRange.bound(startDate, endDate);
  return wrapRequest(index.getAll(range));
}

export async function deleteEntry(id) {
  const db = await openDB();
  const tx = db.transaction('entries', 'readwrite');
  const store = tx.objectStore('entries');
  const entry = await wrapRequest(store.get(id));
  await wrapRequest(store.delete(id));
  await wrapTransaction(tx);
  if (entry) {
    window.dispatchEvent(new CustomEvent('db:entries-changed', { detail: { date: entry.date } }));
  }
}

export async function getSetting(key) {
  const db = await openDB();
  const tx = db.transaction('settings', 'readonly');
  const store = tx.objectStore('settings');
  const result = await wrapRequest(store.get(key));
  return result ? result.value : undefined;
}

export async function setSetting(key, value) {
  const db = await openDB();
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  await wrapRequest(store.put({ key, value }));
  await wrapTransaction(tx);
  window.dispatchEvent(new CustomEvent('db:settings-changed', { detail: { key } }));
}
