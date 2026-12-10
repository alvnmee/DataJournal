// FUNCTION: createStorageError
function createStorageError(message, name = "StorageUnavailableError") {
    const error = new Error(message);
    error.name = name;
    return error;
}

(function initializeDataJournalStorage() {
    const uploadMetadataKey = "data-journal-uploaded-datasets";
    const bookmarkMetadataKey = "data-journal-saved";
    const databaseName = "data-journal-files";
    const databaseVersion = 1;
    const fileStoreName = "dataset-files";
    let databasePromise;

    // FUNCTION: getLocalStorage
    function getLocalStorage() {
        try {
            if (!window.localStorage) throw new Error("Saved data is unavailable.");
            return window.localStorage;
        } catch (error) {
            throw createStorageError("Saved data is unavailable.");
        }
    }

    // FUNCTION: readMetadataArray
    function readMetadataArray(key) {
        let serialized;

        try {
            serialized = getLocalStorage().getItem(key);
        } catch (error) {
            if (error.name === "StorageUnavailableError") throw error;
            throw createStorageError("Saved dataset information could not be read.");
        }
        if (serialized === null) return [];

        try {
            const value = JSON.parse(serialized);
            if (!Array.isArray(value)) throw new Error("Stored metadata is not an array.");
            return value;
        } catch (error) {
            throw createStorageError("Saved dataset information could not be read.", "InvalidMetadataError");
        }
    }

    // FUNCTION: writeMetadataArray
    function writeMetadataArray(key, value) {
        try {
            getLocalStorage().setItem(key, JSON.stringify(value));
        } catch (error) {
            const isQuotaError = error.name === "QuotaExceededError" || /quota|storage full/i.test(error.message);
            throw createStorageError(
                isQuotaError
                    ? "The dataset could not be saved. Please try again."
                    : "We couldn’t save your dataset. Please try again.",
                isQuotaError ? "QuotaExceededError" : "StorageUnavailableError"
            );
        }
    }

    // FUNCTION: getUploadedDatasets
    function getUploadedDatasets() {
        const uploads = readMetadataArray(uploadMetadataKey);
        const hasInvalidRecord = uploads.some((dataset) => (
            !dataset
            || typeof dataset.id !== "string"
            || typeof dataset.name !== "string"
            || typeof dataset.visibility !== "string"
        ));

        if (hasInvalidRecord) {
            throw createStorageError("Saved dataset information is unavailable.", "InvalidMetadataError");
        }
        return uploads;
    }

    // FUNCTION: getUploadedDatasetById
    function getUploadedDatasetById(datasetId) {
        return getUploadedDatasets().find((dataset) => dataset.id === datasetId) || null;
    }

    // FUNCTION: getBookmarkIds
    function getBookmarkIds() {
        return readMetadataArray(bookmarkMetadataKey);
    }

    // FUNCTION: saveBookmarkIds
    function saveBookmarkIds(datasetIds) {
        writeMetadataArray(bookmarkMetadataKey, datasetIds);
    }

    // FUNCTION: openDatabase
    function openDatabase() {
        if (databasePromise) return databasePromise;
        if (!window.indexedDB) {
            return Promise.reject(createStorageError("The original file could not be accessed."));
        }

        databasePromise = new Promise((resolve, reject) => {
            const request = window.indexedDB.open(databaseName, databaseVersion);

            request.onupgradeneeded = () => {
                const database = request.result;
                if (!database.objectStoreNames.contains(fileStoreName)) {
                    database.createObjectStore(fileStoreName, { keyPath: "id" });
                }
            };
            request.onsuccess = () => {
                request.result.onversionchange = () => request.result.close();
                resolve(request.result);
            };
            request.onerror = () => {
                databasePromise = null;
                reject(request.error || createStorageError("Dataset information could not be accessed."));
            };
            request.onblocked = () => {
                databasePromise = null;
                reject(createStorageError("The original file could not be accessed."));
            };
        });
        return databasePromise;
    }

    // FUNCTION: saveFileBlob
    async function saveFileBlob(datasetId, fileBlob, fileName) {
        const database = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(fileStoreName, "readwrite");
            transaction.objectStore(fileStoreName).add({
                id: datasetId,
                blob: fileBlob,
                fileName,
                type: fileBlob.type || "application/octet-stream"
            });
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error || createStorageError("The original file could not be saved."));
            transaction.onabort = () => reject(transaction.error || createStorageError("The file save was cancelled."));
        });
    }

    // FUNCTION: getFileBlob
    async function getFileBlob(datasetId) {
        const database = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(fileStoreName, "readonly");
            const request = transaction.objectStore(fileStoreName).get(datasetId);

            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error || createStorageError("The original file could not be retrieved."));
            transaction.onabort = () => reject(transaction.error || createStorageError("The file read was cancelled."));
        });
    }

    // FUNCTION: deleteFileBlob
    async function deleteFileBlob(datasetId) {
        const database = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(fileStoreName, "readwrite");
            transaction.objectStore(fileStoreName).delete(datasetId);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error || createStorageError("The original file could not be removed."));
            transaction.onabort = () => reject(transaction.error || createStorageError("The file removal was cancelled."));
        });
    }

    // FUNCTION: notifyDatasetsChanged
    function notifyDatasetsChanged(datasetId) {
        window.dispatchEvent(new CustomEvent("data-journal:datasets-changed", { detail: { datasetId } }));
    }

    // FUNCTION: saveUploadedDataset
    async function saveUploadedDataset(dataset, file) {
        if (!dataset || !dataset.id || !file || typeof file.slice !== "function") {
            throw createStorageError("A dataset record and a valid file are required.", "InvalidUploadError");
        }

        const existing = getUploadedDatasets();
        if (existing.some((item) => item.id === dataset.id)) {
            throw createStorageError("This dataset ID already exists. Please submit again to create a new ID.", "DuplicateDatasetError");
        }

        const fileBlob = file.slice(0, file.size, file.type || "application/octet-stream");
        await saveFileBlob(dataset.id, fileBlob, dataset.fileName || file.name);

        try {
            const uploads = getUploadedDatasets();
            if (uploads.some((item) => item.id === dataset.id)) {
                throw createStorageError("This dataset ID already exists.", "DuplicateDatasetError");
            }
            uploads.push(dataset);
            writeMetadataArray(uploadMetadataKey, uploads);
        } catch (error) {
            try {
                await deleteFileBlob(dataset.id);
            } catch (cleanupError) {
                error.cleanupError = cleanupError;
            }
            throw error;
        }

        notifyDatasetsChanged(dataset.id);
        return dataset;
    }

    // FUNCTION: loadPublicDatasets
    function loadPublicDatasets(sampleDatasets) {
        const uploads = getUploadedDatasets().filter((dataset) => dataset.visibility === "Public");
        return [...sampleDatasets, ...uploads];
    }

    // FUNCTION: formatFileSize
    function formatFileSize(byteCount) {
        if (byteCount < 1024) return `${byteCount} B`;
        if (byteCount < 1024 * 1024) return `${(byteCount / 1024).toFixed(1)} KB`;
        if (byteCount < 1024 * 1024 * 1024) return `${(byteCount / (1024 * 1024)).toFixed(1)} MB`;
        return `${(byteCount / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    // FUNCTION: getStorageErrorMessage
    function getStorageErrorMessage(error) {
        if (error?.name === "QuotaExceededError") {
            return "The dataset could not be saved. Please try again.";
        }
        if (error?.name === "InvalidMetadataError") {
            return "Some dataset information is unavailable. Please try again later.";
        }
        return "We couldn’t complete your request. Please try again.";
    }

    // FUNCTION: handleStorageEvent
    function handleStorageEvent(event) {
        if (event.key === uploadMetadataKey || event.key === null) {
            notifyDatasetsChanged(null);
        }
    }

    window.DataJournalStorage = Object.freeze({
        uploadMetadataKey,
        getUploadedDatasets,
        getUploadedDatasetById,
        getBookmarkIds,
        saveBookmarkIds,
        saveUploadedDataset,
        loadPublicDatasets,
        getFileBlob,
        deleteFileBlob,
        formatFileSize,
        getStorageErrorMessage
    });
    window.addEventListener("storage", handleStorageEvent);
})();
