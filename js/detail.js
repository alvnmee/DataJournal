// FUNCTION: getDatasetDetailValues
function getDatasetDetailValues(dataset) {
    const uploader = [dataset.uploader, dataset.email]
        .find((value) => typeof value === "string" && value.trim()) || "Data Journal contributor";
    const uploaderWords = String(uploader).trim().split(/\s+/).filter(Boolean);
    const mark = String(dataset.mark || "data").toLowerCase().replace(/[^a-z0-9-]/g, "") || "data";
    const inside = Array.isArray(dataset.inside)
        ? dataset.inside.filter((item) => typeof item === "string" && item.trim())
        : [];

    return {
        id: dataset.id || "",
        name: dataset.name || "Untitled dataset",
        category: dataset.category || "Uncategorized",
        description: dataset.description || dataset.fullDescription || "",
        fullDescription: dataset.fullDescription || dataset.description || "",
        uploader: String(uploader),
        uploaderInitials: uploaderWords.map((word) => word[0]).slice(0, 2).join("").toUpperCase() || "DJ",
        updated: dataset.updated || dataset.uploadDate || "—",
        mark,
        markText: dataset.markText || "DATA",
        format: dataset.format || dataset.fileFormat || (typeof dataset.fileType === "string" ? dataset.fileType.split("/").pop() : "—"),
        size: dataset.size || "—",
        license: dataset.license || "—",
        visibility: dataset.visibility || "—",
        inside
    };
}

// FUNCTION: renderDatasetDetail
function renderDatasetDetail(dataset) {
    const detail = document.getElementById("dataset-detail");
    const values = getDatasetDetailValues(dataset);
    const saved = window.getSavedDatasetIds().includes(values.id);
    const safeName = window.escapeHtml(values.name);
    const insideSection = values.inside.length
        ? `<section class="detail-section whats-inside"><h2>What’s Inside?</h2><ul>${values.inside.map((item) => `<li><span class="list-check" aria-hidden="true">✓</span>${window.escapeHtml(item)}</li>`).join("")}</ul></section>`
        : "";

    document.title = `${values.name} — Data Journal`;
    detail.innerHTML = `
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="explore.html">Explore datasets</a><span aria-hidden="true">/</span><span aria-current="page">${safeName}</span></nav>
        <section class="detail-hero">
            <div class="detail-heading"><div class="detail-category-row"><span class="category-label">${window.escapeHtml(values.category)}</span><span class="visibility-label">${window.escapeHtml(values.visibility)} dataset</span></div><h1>${safeName}</h1><p class="detail-subtitle">${window.escapeHtml(values.description)}</p><div class="uploader-line"><span class="avatar avatar-lilac" aria-hidden="true">${window.escapeHtml(values.uploaderInitials)}</span><span>Shared by <strong>${window.escapeHtml(values.uploader)}</strong></span><span class="meta-divider" aria-hidden="true"></span><span>Updated ${window.escapeHtml(values.updated)}</span></div></div>
            <div class="detail-art visual-${values.mark}" aria-hidden="true"><span class="dataset-mark">${window.escapeHtml(values.markText)}</span></div>
        </section>
        <div class="detail-toolbar"><div class="detail-quick-meta"><span><small>FORMAT</small><strong>${window.escapeHtml(values.format)}</strong></span><span><small>FILE SIZE</small><strong>${window.escapeHtml(values.size)}</strong></span><span><small>${dataset.source === "upload" ? "UPLOADED" : "LAST UPDATED"}</small><strong>${window.escapeHtml(dataset.uploadDate || values.updated)}</strong></span></div><div class="detail-actions"><button class="button button-secondary" type="button" data-bookmark="${window.escapeHtml(values.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove saved dataset" : "Save dataset"}"><span aria-hidden="true">${saved ? "◆" : "◇"}</span><span data-bookmark-label>${saved ? "Saved" : "Save dataset"}</span></button><button class="button" type="button" data-download-dataset="${window.escapeHtml(values.id)}">${dataset.source === "upload" ? "Download original file" : "Download"} <span aria-hidden="true">↓</span></button><button class="button button-icon-label" type="button" data-share-page aria-label="Share dataset"><span aria-hidden="true">↗</span><span>Share</span></button></div></div>
        <div class="detail-body-grid"><div class="detail-prose"><section class="detail-section"><h2>Description</h2><p>${window.escapeHtml(values.fullDescription)}</p></section>${insideSection}</div>
        <aside class="dataset-info-card"><p class="eyebrow">Dataset information</p><h2>Dataset Information</h2><dl><div><dt>Category</dt><dd>${window.escapeHtml(values.category)}</dd></div><div><dt>File format</dt><dd>${window.escapeHtml(values.format)}</dd></div><div><dt>File size</dt><dd>${window.escapeHtml(values.size)}</dd></div><div><dt>License</dt><dd>${window.escapeHtml(values.license)}</dd></div><div><dt>Visibility</dt><dd><span class="visibility-value"><span aria-hidden="true">●</span>${window.escapeHtml(values.visibility)}</span></dd></div></dl><a class="license-link" href="https://creativecommons.org/share-your-work/cclicenses/" target="_blank" rel="noreferrer">Understand data licenses <span aria-hidden="true">↗</span></a></aside></div>
        <section class="detail-backlink"><div><p class="eyebrow">Keep exploring</p><h2>There’s more where this came from.</h2></div><a class="button button-secondary" href="explore.html">Back to all datasets <span aria-hidden="true">→</span></a></section>`;
}

// FUNCTION: initializeDatasetDetail
function initializeDatasetDetail() {
    const datasetId = new URLSearchParams(window.location.search).get("id");
    let dataset = window.DATASETS?.find((item) => item.id === datasetId);

    if (!dataset) {
        try {
            dataset = window.DataJournalStorage.getUploadedDatasetById(datasetId);
        } catch (error) {
            document.getElementById("dataset-detail").innerHTML = `
                <section class="empty-state detail-empty">
                    <h1>Dataset details are unavailable.</h1>
                    <p>${window.escapeHtml(window.DataJournalStorage.getStorageErrorMessage(error))}</p>
                    <a class="button" href="explore.html">Browse public datasets <span aria-hidden="true">→</span></a>
                </section>`;
            return;
        }
    }

    if (!dataset) {
        document.getElementById("dataset-detail").innerHTML = '<section class="empty-state detail-empty"><span class="empty-mark" aria-hidden="true">⌕</span><h1>We couldn’t find that dataset.</h1><p>It may have moved. Browse the collection to find another starting point.</p><a class="button" href="explore.html">Browse datasets <span aria-hidden="true">→</span></a></section>';
        return;
    }
    renderDatasetDetail(dataset);
}

document.addEventListener("DOMContentLoaded", initializeDatasetDetail);
