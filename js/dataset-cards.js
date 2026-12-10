// FUNCTION: renderDatasetCard
function renderDatasetCard(dataset) {
    const saved = window.getSavedDatasetIds().includes(dataset.id);
    const safeId = window.escapeHtml(dataset.id);
    const categoryClass = dataset.mark.toLowerCase();
    const detailPage = document.body.dataset.page === "home" ? "pages/detail.html" : "detail.html";

    return `
        <article class="dataset-card">
            <div class="dataset-card-head">
                <a class="dataset-icon-link" href="${detailPage}?id=${encodeURIComponent(dataset.id)}" aria-label="View ${window.escapeHtml(dataset.name)} details"><span class="dataset-icon visual-${categoryClass}" aria-hidden="true"><span class="dataset-mark">${window.escapeHtml(dataset.markText)}</span></span></a>
                <button class="save-button${saved ? " is-saved" : ""}" type="button" data-bookmark="${safeId}" aria-pressed="${saved}" aria-label="${saved ? "Remove saved dataset" : "Save dataset"}"><span class="bookmark-icon" aria-hidden="true"></span><span class="sr-only" data-bookmark-label>${saved ? "Saved" : "Save"}</span></button>
            </div>
            <div class="dataset-card-copy"><a class="dataset-title-link" href="${detailPage}?id=${encodeURIComponent(dataset.id)}"><h3>${window.escapeHtml(dataset.name)}</h3></a><p>${window.escapeHtml(dataset.description)}</p></div>
            <div class="dataset-card-footer"><div class="dataset-tags"><span class="category-label">${window.escapeHtml(dataset.category)}</span><span>${window.escapeHtml(dataset.format)}</span><span>${window.escapeHtml(dataset.size)}</span></div></div>
        </article>`;
}

window.renderDatasetCard = renderDatasetCard;
