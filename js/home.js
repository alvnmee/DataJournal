// FUNCTION: renderFeaturedDatasets
function renderFeaturedDatasets() {
    const grid = document.getElementById("featured-datasets");
    const featuredIds = ["human-genome", "sentiment-reviews", "cifar-10"];
    const featured = featuredIds
        .map((id) => window.DATASETS.find((dataset) => dataset.id === id))
        .filter(Boolean);

    grid.innerHTML = featured.map(window.renderDatasetCard).join("");
}

document.addEventListener("DOMContentLoaded", renderFeaturedDatasets);
