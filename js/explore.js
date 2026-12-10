const pageSize = 6;
let selectedPage = 1;
let selectedQuickCategory = "all";
let filteredDatasets = [];
let availableDatasets = [];
let catalogLoadMessage = "";
let catalogLoadRequest = 0;

// FUNCTION: filterDatasets
function filterDatasets() {
    const searchTerm = document.getElementById("dataset-search").value.trim().toLowerCase();
    const category = selectedQuickCategory !== "all" ? selectedQuickCategory : document.getElementById("category-filter").value;
    const format = document.getElementById("format-filter").value;
    const sortOrder = document.getElementById("sort-filter").value;
    const results = availableDatasets.filter((dataset) => {
        const searchText = `${dataset.name} ${dataset.description} ${dataset.category} ${dataset.format} ${dataset.uploader}`.toLowerCase();
        return searchText.includes(searchTerm)
            && (category === "all" || dataset.category === category)
            && (format === "all" || dataset.format === format);
    });

    if (sortOrder === "popular") results.sort((first, second) => second.downloads - first.downloads);
    if (sortOrder === "name") results.sort((first, second) => first.name.localeCompare(second.name));
    if (sortOrder === "recent") results.sort((first, second) => second.dateValue.localeCompare(first.dateValue));
    return results;
}

// FUNCTION: renderPagination
function renderPagination(totalItems) {
    const pagination = document.getElementById("pagination");
    const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
    const firstResult = totalItems === 0 ? 0 : (selectedPage - 1) * pageSize + 1;
    const lastResult = Math.min(selectedPage * pageSize, totalItems);

    pagination.innerHTML = `
        <span class="pagination-summary">Showing ${firstResult}–${lastResult} of ${totalItems} datasets</span>
        <div class="pagination-controls">
            <button class="page-button page-previous" type="button" data-page="${selectedPage - 1}" ${selectedPage === 1 ? "disabled" : ""} aria-label="Previous page">← <span>Previous</span></button>
            ${Array.from({ length: pageCount }, (_, index) => `<button class="page-button${selectedPage === index + 1 ? " is-current" : ""}" type="button" data-page="${index + 1}" aria-label="Page ${index + 1}"${selectedPage === index + 1 ? ' aria-current="page"' : ""}>${index + 1}</button>`).join("")}
            <button class="page-button page-next" type="button" data-page="${selectedPage + 1}" ${selectedPage === pageCount ? "disabled" : ""} aria-label="Next page"><span>Next</span> →</button>
        </div>`;
}

// FUNCTION: renderDatasetResults
function renderDatasetResults() {
    filteredDatasets = filterDatasets();
    const pageCount = Math.max(1, Math.ceil(filteredDatasets.length / pageSize));
    selectedPage = Math.min(selectedPage, pageCount);
    const startIndex = (selectedPage - 1) * pageSize;
    const visibleDatasets = filteredDatasets.slice(startIndex, startIndex + pageSize);
    const grid = document.getElementById("dataset-grid");
    const resultCount = document.getElementById("result-count");

    grid.innerHTML = visibleDatasets.length
        ? visibleDatasets.map(window.renderDatasetCard).join("")
        : '<div class="empty-state"><span class="empty-mark" aria-hidden="true">⌕</span><h3>No datasets found</h3><p>Try another keyword or clear one of your filters.</p><button class="button button-secondary" type="button" data-clear-filters>Clear filters</button></div>';
    const totalPages = Math.max(1, Math.ceil(filteredDatasets.length / pageSize));
    resultCount.innerHTML = `Showing ${filteredDatasets.length} ${filteredDatasets.length === 1 ? "dataset" : "datasets"}<span class="sr-only">, page ${selectedPage} of ${totalPages}</span>`;
    renderPagination(filteredDatasets.length);
    const storageStatus = document.getElementById("catalog-storage-status");
    storageStatus.textContent = catalogLoadMessage;
    storageStatus.hidden = catalogLoadMessage === "";
}

// FUNCTION: refreshDatasetCatalog
async function refreshDatasetCatalog() {
    const requestId = ++catalogLoadRequest;

    try {
        availableDatasets = window.DataJournalStorage.loadPublicDatasets(window.DATASETS);
        catalogLoadMessage = "";
    } catch (error) {
        availableDatasets = [...window.DATASETS];
        catalogLoadMessage = "Some datasets are temporarily unavailable. Please try again later.";
    }

    if (requestId !== catalogLoadRequest) return;
    selectedPage = 1;
    renderDatasetResults();
}

// FUNCTION: setQuickCategory
function setQuickCategory(category) {
    selectedQuickCategory = category;
    document.getElementById("category-filter").value = category;
    document.querySelectorAll("[data-category]").forEach((button) => {
        const selected = button.dataset.category === category;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    selectedPage = 1;
    renderDatasetResults();
}

// FUNCTION: initializeExplorePage
function initializeExplorePage() {
    const searchInput = document.getElementById("dataset-search");
    const categoryFilter = document.getElementById("category-filter");
    const formatFilter = document.getElementById("format-filter");
    const sortFilter = document.getElementById("sort-filter");
    document.getElementById("dataset-filters").addEventListener("submit", (event) => event.preventDefault());

    [searchInput, categoryFilter, formatFilter, sortFilter].forEach((control) => {
        control.addEventListener(control === searchInput ? "input" : "change", () => {
            if (control === categoryFilter) {
                selectedQuickCategory = "all";
                document.querySelectorAll("[data-category]").forEach((button) => {
                    const selected = button.dataset.category === categoryFilter.value;
                    button.classList.toggle("is-selected", selected);
                    button.setAttribute("aria-pressed", String(selected));
                });
            }
            selectedPage = 1;
            renderDatasetResults();
        });
    });

    document.querySelectorAll("[data-category]").forEach((button) => {
        button.addEventListener("click", () => setQuickCategory(button.dataset.category));
    });
    document.getElementById("pagination").addEventListener("click", (event) => {
        const pageButton = event.target.closest("[data-page]");
        if (!pageButton || pageButton.disabled) return;
        selectedPage = Number(pageButton.dataset.page);
        renderDatasetResults();
        document.getElementById("result-count").focus({ preventScroll: true });
        const scrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        document.getElementById("result-count").scrollIntoView({ behavior: scrollBehavior, block: "start" });
    });
    document.getElementById("dataset-grid").addEventListener("click", (event) => {
        if (!event.target.closest("[data-clear-filters]")) return;
        document.getElementById("dataset-filters").reset();
        setQuickCategory("all");
    });
    document.addEventListener("keydown", (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            searchInput.focus();
        }
    });
    window.addEventListener("data-journal:datasets-changed", refreshDatasetCatalog);
    refreshDatasetCatalog();
}

document.addEventListener("DOMContentLoaded", initializeExplorePage);
