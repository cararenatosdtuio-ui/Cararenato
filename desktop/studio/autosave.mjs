// A disk-backed IndexedDB record avoids localStorage's small per-origin quota.
export function createAutosave(key) {
  let dbPromise,
    queue = Promise.resolve();
  function db() {
    if (!dbPromise)
      dbPromise = new Promise((resolve, reject) => {
        const r = indexedDB.open("CararenatoStudio", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("drafts");
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    return dbPromise;
  }
  async function read() {
    let fallback;
    try {
      const raw = localStorage.getItem(key);
      if (raw)
        fallback = { raw, ts: Number(localStorage.getItem(key + ".ts") || 0) };
    } catch {}
    try {
      const d = await db(),
        record = await new Promise((resolve, reject) => {
          const req = d
            .transaction("drafts", "readonly")
            .objectStore("drafts")
            .get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      return (
        (record && (!fallback || record.ts >= fallback.ts) ? record : fallback)
          ?.raw || null
      );
    } catch {
      return fallback?.raw || null;
    }
  }
  function write(raw) {
    const ts = Date.now();
    const task = queue.then(async () => {
      try {
        const d = await db();
        await new Promise((resolve, reject) => {
          const tx = d.transaction("drafts", "readwrite");
          tx.objectStore("drafts").put({ raw, ts }, key);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        // Existing small localStorage backup is deliberately retained for older Studio versions.
        return true;
      } catch {
        localStorage.setItem(key, raw);
        localStorage.setItem(key + ".ts", String(ts));
        return true;
      }
    });
    queue = task.catch(() => {});
    return task;
  }
  return { read, write };
}
