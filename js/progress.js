/* Prep & Progress — private progress photos in IndexedDB. Cloud upload is opt-in. */
(function (root) {
  const DB = "prepProgressPhotos.v1";
  const STORE = "photos";
  const MAX_EDGE = 960;

  function defaultMeta() {
    return [];
  }

  function migrateMeta(raw) {
    return Array.isArray(raw) ? raw.filter((p) => p && p.id) : [];
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!root.indexedDB) return reject(new Error("This browser cannot store photos."));
      const req = root.indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Could not open photo storage."));
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function putPhoto(rec) {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(rec);
    await txDone(tx);
    db.close();
    return rec;
  }

  async function getPhoto(id) {
    const db = await openDb();
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    const row = await new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return row;
  }

  async function deletePhoto(id) {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    await txDone(tx);
    db.close();
  }

  async function allPhotos() {
    const db = await openDb();
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    const rows = await new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows;
  }

  function downscaleDataUrl(dataUrl, maxEdge) {
    const edge = maxEdge || MAX_EDGE;
    if (typeof document === "undefined") return Promise.resolve(dataUrl);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, edge / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function comparePair(list, aId, bId) {
    const rows = migrateMeta(list);
    return {
      a: rows.find((p) => p.id === aId) || rows[0] || null,
      b: rows.find((p) => p.id === bId) || rows[rows.length - 1] || null,
    };
  }

  const api = {
    MAX_EDGE: MAX_EDGE,
    defaultMeta: defaultMeta,
    migrateMeta: migrateMeta,
    putPhoto: putPhoto,
    getPhoto: getPhoto,
    deletePhoto: deletePhoto,
    allPhotos: allPhotos,
    downscaleDataUrl: downscaleDataUrl,
    comparePair: comparePair,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
