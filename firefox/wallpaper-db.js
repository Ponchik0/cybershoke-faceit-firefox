/**
 * IndexedDB storage for CYBERSHOKE Firefox/Zen Wallpaper Studio.
 * Stores large image/GIF/video blobs cleanly outside browser.storage.local quotas.
 */
(() => {
  const DB_NAME = "csx-ff-wallpapers";
  const DB_VERSION = 1;
  const STORE_NAME = "files";

  let dbPromise = null;

  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
      });
    }
    return dbPromise;
  }

  async function runTx(mode, action) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      const req = action(store);
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed"));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
    });
  }

  globalThis.CsxWpDb = {
    get: (id) => runTx("readonly", (store) => store.get(id)),
    put: (id, blob) => runTx("readwrite", (store) => store.put(blob, id)),
    del: (id) => runTx("readwrite", (store) => store.delete(id)),
    clear: () => runTx("readwrite", (store) => store.clear())
  };
})();
