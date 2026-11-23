const DB_NAME = "AbhiTechRememberedWorkbooks";
const DB_VERSION = 1;
const WORKBOOK_STORE = "workbooks";
const METADATA_STORE = "metadata";

let databasePromise;

const openDatabase = () => {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(
          new Error("This browser does not support local workbook storage."),
        );
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(WORKBOOK_STORE)) {
          database.createObjectStore(WORKBOOK_STORE, { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains(METADATA_STORE)) {
          database.createObjectStore(METADATA_STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () =>
        reject(
          request.error || new Error("Could not open local workbook storage."),
        );
    }).catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
};

const waitForTransaction = (transaction) =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () =>
      reject(transaction.error || new Error("Local workbook storage was interrupted."));
    transaction.onerror = () =>
      reject(transaction.error || new Error("Could not update local workbook storage."));
  });

export const saveRememberedWorkbook = async (workbook, metadata) => {
  const database = await openDatabase();
  const transaction = database.transaction(
    [WORKBOOK_STORE, METADATA_STORE],
    "readwrite",
  );
  transaction.objectStore(WORKBOOK_STORE).put(workbook);
  transaction.objectStore(METADATA_STORE).put(metadata);
  await waitForTransaction(transaction);
};

export const listRememberedWorkbooks = async () => {
  const database = await openDatabase();
  const transaction = database.transaction(METADATA_STORE, "readonly");
  const request = transaction.objectStore(METADATA_STORE).getAll();
  const metadata = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () =>
      reject(request.error || new Error("Could not read saved workbook details."));
  });
  return metadata.sort((a, b) => b.savedAt - a.savedAt);
};

export const loadRememberedWorkbook = async (id) => {
  const database = await openDatabase();
  const transaction = database.transaction(WORKBOOK_STORE, "readonly");
  const request = transaction.objectStore(WORKBOOK_STORE).get(id);
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () =>
      reject(request.error || new Error("Could not load the saved workbook."));
  });
};

export const deleteRememberedWorkbooks = async (ids) => {
  if (!ids.length) return;
  const database = await openDatabase();
  const transaction = database.transaction(
    [WORKBOOK_STORE, METADATA_STORE],
    "readwrite",
  );
  ids.forEach((id) => {
    transaction.objectStore(WORKBOOK_STORE).delete(id);
    transaction.objectStore(METADATA_STORE).delete(id);
  });
  await waitForTransaction(transaction);
};
