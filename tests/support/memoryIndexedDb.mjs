// IndexedDB en memoria con lo justo que usa src/offline/idb.js. Clona los valores, como el navegador.
export function indexedDbInMemory() {
  const stores = new Map();
  const later = (fn) => setTimeout(fn, 0);

  function transaction() {
    const tx = { oncomplete: null, onerror: null, onabort: null, error: null };
    let pending = 0;
    let done = false;
    const settle = () => later(() => {
      if (pending || done) return;
      done = true;
      if (tx.error) tx.onerror?.();
      else tx.oncomplete?.();
    });
    const run = (work) => {
      const request = { result: undefined, onsuccess: null, onerror: null };
      pending += 1;
      later(() => {
        try {
          request.result = work();
          request.onsuccess?.();
        } catch (error) {
          tx.error = error;
        }
        pending -= 1;
        settle();
      });
      return request;
    };
    tx.objectStore = (name) => {
      const { map, keyPath } = stores.get(name);
      return {
        getAll: () => run(() => [...map.values()].map((v) => structuredClone(v))),
        getAllKeys: () => run(() => [...map.keys()]),
        get: (key) => run(() => structuredClone(map.get(key))),
        put(value, key) {
          const copy = structuredClone(value);
          return run(() => void map.set(keyPath ? copy[keyPath] : key, copy));
        },
        delete: (key) => run(() => void map.delete(key)),
      };
    };
    return tx;
  }

  return {
    open() {
      const request = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null };
      later(() => {
        request.result = {
          objectStoreNames: { contains: (name) => stores.has(name) },
          createObjectStore: (name, options) => void stores.set(name, { map: new Map(), keyPath: options?.keyPath }),
          transaction,
          close() {},
        };
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
}
