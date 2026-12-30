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

  async function uploadPhoto(rec, opts) {
    const o = opts || {};
    const cfg = root.PPConfig || {};
    const cloud = root.PPCloud;
    if (!o.enabled || !cloud || !cloud.isSignedIn || !cloud.isSignedIn()) return { uploaded: false };
    const user = cloud.getUser && cloud.getUser();
    const sess = cloud.getSession && cloud.getSession();
    if (!user || !sess || !rec || !rec.dataUrl) return { uploaded: false };
    const blob = await (await fetch(rec.dataUrl)).blob();
    const path = user.id + "/" + rec.id + ".jpg";
    const res = await fetch(String(cfg.SUPABASE_URL || "").replace(/\/$/, "") + "/storage/v1/object/progress-photos/" + path, {
      method: "POST",
      headers: {
        apikey: cfg.SUPABASE_ANON_KEY,
        Authorization: "Bearer " + sess.access_token,
        "Content-Type": "image/jpeg",
        "x-upsert": "true",
      },
      body: blob,
    });
    if (!res.ok) throw new Error("Could not upload the progress photo.");
    return { uploaded: true, path: path };
  }

  async function deleteCloudPhotos() {
    const cfg = root.PPConfig || {};
    const cloud = root.PPCloud;
    if (!cloud || !cloud.isSignedIn || !cloud.isSignedIn()) return { deleted: 0 };
    const user = cloud.getUser && cloud.getUser();
    const sess = cloud.getSession && cloud.getSession();
    if (!user || !sess) return { deleted: 0 };
    const base = String(cfg.SUPABASE_URL || "").replace(/\/$/, "");
    const headers = {
      apikey: cfg.SUPABASE_ANON_KEY,
      Authorization: "Bearer " + sess.access_token,
      "Content-Type": "application/json",
    };
    const prefixes = [];
    let offset = 0;
    for (;;) {
      const listed = await fetch(base + "/storage/v1/object/list/progress-photos", {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ prefix: user.id, limit: 1000, offset: offset }),
      });
      if (!listed.ok) throw new Error("Could not list cloud progress photos.");
      const rows = await listed.json();
      const batch = Array.isArray(rows) ? rows : [];
      batch.forEach((row) => {
        if (row && row.name) prefixes.push(user.id + "/" + row.name);
      });
      if (batch.length < 1000) break;
      offset += batch.length;
    }
    if (!prefixes.length) return { deleted: 0 };
    const removed = await fetch(base + "/storage/v1/object/progress-photos", {
      method: "DELETE",
      headers: headers,
      body: JSON.stringify({ prefixes: prefixes }),
    });
    if (!removed.ok) throw new Error("Could not delete cloud progress photos. The account was not deleted.");
    return { deleted: prefixes.length };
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
    uploadPhoto: uploadPhoto,
    deleteCloudPhotos: deleteCloudPhotos,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
