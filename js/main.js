// FUNCTION: escapeHtml
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// FUNCTION: getSavedDatasetIds
function getSavedDatasetIds() {
    try {
        if (window.DataJournalStorage) return window.DataJournalStorage.getBookmarkIds();
        return JSON.parse(localStorage.getItem("data-journal-saved") || "[]");
    } catch (error) {
        return [];
    }
}

// FUNCTION: showToast
function showToast(message) {
    const region = document.querySelector(".toast-region");

    if (!region) return;
    region.textContent = message;
    region.classList.add("is-visible");
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => {
        region.classList.remove("is-visible");
        region.textContent = "";
    }, 2800);
}

// FUNCTION: setBookmarkState
function setBookmarkState(datasetId) {
    const savedIds = getSavedDatasetIds();
    const isSaved = savedIds.includes(datasetId);
    const nextIds = isSaved ? savedIds.filter((id) => id !== datasetId) : [...savedIds, datasetId];

    try {
        if (window.DataJournalStorage) window.DataJournalStorage.saveBookmarkIds(nextIds);
        else localStorage.setItem("data-journal-saved", JSON.stringify(nextIds));
    } catch (error) {
        showToast("We couldn’t save this dataset right now. Please try again.");
        return false;
    }
    document.querySelectorAll(`[data-bookmark="${CSS.escape(datasetId)}"]`).forEach((button) => {
        const willBeSaved = !isSaved;
        button.setAttribute("aria-pressed", String(willBeSaved));
        button.setAttribute("aria-label", willBeSaved ? "Remove saved dataset" : "Save dataset");
        button.classList.toggle("is-saved", willBeSaved);
        const label = button.querySelector("[data-bookmark-label]");
        if (label) label.textContent = willBeSaved ? "Saved" : "Save";
    });
    showToast(isSaved ? "Dataset removed from your saved list." : "Dataset added to your saved list.");
    return !isSaved;
}

// FUNCTION: triggerFileDownload
function triggerFileDownload(blob, fileName) {
    const fileUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = fileUrl;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

// FUNCTION: downloadDatasetFile
async function downloadDatasetFile(datasetId) {
    try {
        const sampleDataset = window.DATASETS?.find((item) => item.id === datasetId);

        if (sampleDataset && sampleDataset.sampleRows?.length) {
            const quoteCsvCell = (cell) => `"${String(cell).replace(/"/g, '""')}"`;
            const lines = [sampleDataset.sampleHeaders, ...sampleDataset.sampleRows]
                .map((row) => row.map(quoteCsvCell).join(","));
            const sampleFile = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
            triggerFileDownload(sampleFile, `${sampleDataset.id}.csv`);
            showToast("Your download has started.");
            return;
        }

        const uploadedDataset = window.DataJournalStorage.getUploadedDatasetById(datasetId);

        if (uploadedDataset) {
            const fileRecord = await window.DataJournalStorage.getFileBlob(datasetId);
            if (!fileRecord?.blob) {
                showToast("The original file is unavailable. Ask the contributor to upload it again.");
                return;
            }
            triggerFileDownload(fileRecord.blob, uploadedDataset.fileName || fileRecord.fileName);
            showToast(`Downloaded ${uploadedDataset.fileName || fileRecord.fileName}.`);
            return;
        }

        showToast("Download is not available for this dataset yet.");
    } catch (error) {
        showToast(window.DataJournalStorage.getStorageErrorMessage(error));
    }
}

// FUNCTION: downloadSampleFile
const downloadSampleFile = downloadDatasetFile;

// FUNCTION: sharePageLink
async function sharePageLink() {
    const shareData = { title: document.title, url: window.location.href };

    try {
        if (navigator.share) {
            await navigator.share(shareData);
            return;
        }
        await navigator.clipboard.writeText(shareData.url);
        showToast("Link copied to your clipboard.");
    } catch (error) {
        if (error.name !== "AbortError") showToast("Could not share this link. Please copy it from your address bar.");
    }
}

// FUNCTION: toggleMobileNavigation
function toggleMobileNavigation(button) {
    const navigation = document.getElementById("primary-navigation");
    const isOpen = button.getAttribute("aria-expanded") === "true";

    button.setAttribute("aria-expanded", String(!isOpen));
    button.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    navigation.classList.toggle("is-open", !isOpen);
}

// FUNCTION: initializeMainInteractions
function initializeMainInteractions() {
    document.querySelectorAll(".menu-toggle").forEach((button) => {
        button.addEventListener("click", () => toggleMobileNavigation(button));
    });

    document.querySelectorAll(".primary-navigation a").forEach((link) => {
        link.addEventListener("click", () => {
            const menuButton = document.querySelector(".menu-toggle");
            const navigation = document.getElementById("primary-navigation");
            menuButton?.setAttribute("aria-expanded", "false");
            menuButton?.setAttribute("aria-label", "Open navigation");
            navigation?.classList.remove("is-open");
        });
    });

    document.addEventListener("click", (event) => {
        const bookmarkButton = event.target.closest("[data-bookmark]");
        const downloadButton = event.target.closest("[data-download-dataset]");
        const shareButton = event.target.closest("[data-share-page]");

        if (bookmarkButton) setBookmarkState(bookmarkButton.dataset.bookmark);
        if (downloadButton) downloadDatasetFile(downloadButton.dataset.downloadDataset);
        if (shareButton) sharePageLink();
    });

    document.querySelectorAll("[data-current-year]").forEach((element) => {
        element.textContent = String(new Date().getFullYear());
    });
}

window.escapeHtml = escapeHtml;
window.getSavedDatasetIds = getSavedDatasetIds;
window.setBookmarkState = setBookmarkState;
window.showToast = showToast;
window.downloadDatasetFile = downloadDatasetFile;
window.downloadSampleFile = downloadSampleFile;

document.addEventListener("DOMContentLoaded", initializeMainInteractions);
