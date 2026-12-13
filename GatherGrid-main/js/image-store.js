/*
 * GatherGrid – cover images stored as Blobs in IndexedDB, not localStorage.
 */
(function (GG) {
  const DATABASE = "gathergrid";
  const STORE = "cover-images";
  let databasePromise;

  function openDatabase() {
    if (!window.indexedDB) {
      return Promise.reject(new Error("This browser does not support persistent cover images."));
    }
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open cover-image storage."));
      request.onblocked = () => reject(new Error("Cover-image storage is blocked by another tab."));
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
    return databasePromise;
  }

  function recordId(eventId) {
    return `${GG.state.currentUser.email}:${eventId}`;
  }

  function runTransaction(mode, operation) {
    return openDatabase().then(
      (database) =>
        new Promise((resolve, reject) => {
          const transaction = database.transaction(STORE, mode);
          let result;
          transaction.oncomplete = () => resolve(result);
          transaction.onerror = () =>
            reject(transaction.error || new Error("Cover-image storage failed."));
          transaction.onabort = () =>
            reject(transaction.error || new Error("Cover-image storage was interrupted."));
          const request = operation(transaction.objectStore(STORE));
          request.onsuccess = () => {
            result = request.result;
          };
          request.onerror = () =>
            reject(request.error || new Error("Could not read the cover image."));
        }),
    );
  }

  function revokeCover(eventId) {
    const url = GG.state.coverImages[eventId];
    if (url) URL.revokeObjectURL(url);
    delete GG.state.coverImages[eventId];
  }

  GG.imageStore = {
    async save(eventId, file) {
      const key = recordId(eventId);
      await runTransaction("readwrite", (store) =>
        store.put({ id: key, blob: file }),
      );
      revokeCover(eventId);
      GG.state.coverImages[eventId] = URL.createObjectURL(file);
    },

    async restore(events) {
      for (const event of events) {
        const record = await runTransaction("readonly", (store) =>
          store.get(recordId(event.id)),
        );
        if (record && record.blob instanceof Blob) {
          revokeCover(event.id);
          GG.state.coverImages[event.id] = URL.createObjectURL(record.blob);
        }
      }
    },

    async remove(eventId) {
      await runTransaction("readwrite", (store) =>
        store.delete(recordId(eventId)),
      );
      revokeCover(eventId);
    },

    async copy(sourceId, targetId) {
      const source = await runTransaction("readonly", (store) =>
        store.get(recordId(sourceId)),
      );
      if (!source) return false;
      const copy = { id: recordId(targetId), blob: source.blob };
      await runTransaction("readwrite", (store) => store.put(copy));
      GG.state.coverImages[targetId] = URL.createObjectURL(source.blob);
      return true;
    },
  };
})(window.GatherGrid);
