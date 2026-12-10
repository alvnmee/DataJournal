const maximumFileSize = 25 * 1024 * 1024;
const allowedExtensions = ["csv", "json", "xlsx", "parquet", "zip"];
const submissionForm = document.getElementById("dataset-upload-form");
const fieldErrorNodes = {
    email: document.getElementById("email-error"),
    datasetName: document.getElementById("name-error"),
    category: document.getElementById("category-error"),
    license: document.getElementById("license-error"),
    description: document.getElementById("description-error"),
    file: document.getElementById("file-error"),
    visibility: document.getElementById("visibility-error"),
    termsAgreement: document.getElementById("terms-error"),
    licenseConfirmation: document.getElementById("confirmation-error")
};
let isSubmissionInProgress = false;
let isSubmissionComplete = false;
let generatedIdFallbackCount = 0;

// FUNCTION: validateEmail
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

// FUNCTION: validateDatasetFile
function validateDatasetFile(file) {
    if (!file) return "Choose a dataset file to continue.";
    const extension = file.name.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
        return "Choose a CSV, JSON, XLSX, Parquet, or ZIP file.";
    }
    if (file.size > maximumFileSize) {
        return "Choose a file that is 25 MB or smaller.";
    }
    if (file.size === 0) {
        return "The selected file is empty. Choose another file.";
    }
    return "";
}

// FUNCTION: getFieldError
function getFieldError(fieldName) {
    const email = document.getElementById("submitter-email");
    const datasetName = document.getElementById("dataset-name");
    const category = document.getElementById("dataset-category");
    const license = document.getElementById("dataset-license");
    const description = document.getElementById("dataset-description");
    const file = document.getElementById("dataset-file").files[0];

    switch (fieldName) {
        case "email":
            if (!email.value.trim()) return "Enter your email address.";
            return validateEmail(email.value) ? "" : "Enter an email address in the format name@example.com.";
        case "datasetName":
            if (!datasetName.value.trim()) return "Enter a name for your dataset.";
            if (datasetName.value.trim().length < 4) return "Use at least 4 characters for the dataset name.";
            return datasetName.value.trim().length > 90 ? "Keep the dataset name under 90 characters." : "";
        case "category":
            return category.value ? "" : "Choose a dataset category.";
        case "license":
            return license.value ? "" : "Choose the license that applies to this dataset.";
        case "description":
            if (!description.value.trim()) return "Add a short description of the dataset.";
            return description.value.trim().length >= 40 ? "" : "Write at least 40 characters so others have useful context.";
        case "file":
            return validateDatasetFile(file);
        case "visibility":
            return submissionForm.querySelector('input[name="visibility"]:checked') ? "" : "Choose whether this dataset is public or private.";
        case "termsAgreement":
            return document.getElementById("terms-agreement").checked ? "" : "Agree to the Data Journal terms and policy to continue.";
        case "licenseConfirmation":
            return document.getElementById("license-confirmation").checked ? "" : "Confirm that the license is valid and that you may share this data.";
        default:
            return "";
    }
}

// FUNCTION: setFieldError
function setFieldError(fieldName, message) {
    const errorNode = fieldErrorNodes[fieldName];
    const controlSelectors = {
        email: "#submitter-email",
        datasetName: "#dataset-name",
        category: "#dataset-category",
        license: "#dataset-license",
        description: "#dataset-description",
        file: "#dataset-file",
        visibility: 'input[name="visibility"]',
        termsAgreement: "#terms-agreement",
        licenseConfirmation: "#license-confirmation"
    };

    errorNode.textContent = message;
    submissionForm.querySelectorAll(controlSelectors[fieldName]).forEach((control) => {
        if (message) control.setAttribute("aria-invalid", "true");
        else control.removeAttribute("aria-invalid");
    });
}

// FUNCTION: validateField
function validateField(fieldName) {
    const message = getFieldError(fieldName);
    setFieldError(fieldName, message);
    return message === "";
}

// FUNCTION: validateSubmission
function validateSubmission() {
    const errors = Object.keys(fieldErrorNodes).filter((fieldName) => !validateField(fieldName));
    const summary = document.getElementById("form-error-summary");
    const summaryList = summary.querySelector("ul");
    const fieldLinks = {
        email: "submitter-email",
        datasetName: "dataset-name",
        category: "dataset-category",
        license: "dataset-license",
        description: "dataset-description",
        file: "dataset-file",
        visibility: "public-visibility",
        termsAgreement: "terms-agreement",
        licenseConfirmation: "license-confirmation"
    };

    summaryList.innerHTML = errors.map((fieldName) => {
        const message = fieldErrorNodes[fieldName].textContent;
        return `<li><a href="#${fieldLinks[fieldName]}">${window.escapeHtml(message)}</a></li>`;
    }).join("");
    summary.hidden = errors.length === 0;
    return errors;
}

// FUNCTION: updateDescriptionCount
function updateDescriptionCount() {
    const description = document.getElementById("dataset-description");
    document.getElementById("description-count").textContent = `${description.value.length} / 1200`;
}

// FUNCTION: updateSelectedFileName
function updateSelectedFileName() {
    const input = document.getElementById("dataset-file");
    document.getElementById("selected-file-name").textContent = input.files[0]?.name || "No file selected";
    validateField("file");
}

// FUNCTION: createUploadedDatasetId
function createUploadedDatasetId() {
    const storedDatasets = window.DataJournalStorage.getUploadedDatasets();
    const existingIds = new Set([
        ...window.DATASETS.map((dataset) => dataset.id),
        ...storedDatasets.map((dataset) => dataset.id)
    ]);
    let datasetId;

    do {
        const randomId = window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : `${Date.now().toString(36)}-${(++generatedIdFallbackCount).toString(36)}-${Math.random().toString(36).slice(2)}`;
        datasetId = `upload-${randomId}`;
    } while (existingIds.has(datasetId));

    return datasetId;
}

// FUNCTION: createUploadedDatasetRecord
function createUploadedDatasetRecord(file) {
    const uploadedAt = new Date();
    const uploadDate = new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(uploadedAt);
    const email = document.getElementById("submitter-email").value.trim();
    const category = document.getElementById("dataset-category").value;
    const categoryMarks = {
        AI: ["plant", "AI"],
        Bioinformatics: ["bio", "BIO"],
        NLP: ["nlp", "NLP"],
        "Computer Vision": ["vision", "IMG"],
        Finance: ["finance", "$"],
        Others: ["mobility", "DATA"]
    };
    const [mark, markText] = categoryMarks[category] || ["mobility", "DATA"];
    const description = document.getElementById("dataset-description").value.trim();
    const format = file.name.split(".").pop().toUpperCase();
    const size = window.DataJournalStorage.formatFileSize(file.size);
    const license = document.getElementById("dataset-license").value;
    const visibility = submissionForm.querySelector('input[name="visibility"]:checked').value;

    return {
        id: createUploadedDatasetId(),
        source: "upload",
        email,
        uploader: email,
        uploaderEmail: email,
        name: document.getElementById("dataset-name").value.trim(),
        category,
        license,
        description,
        fullDescription: description,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
        format,
        size,
        sizeBytes: file.size,
        visibility,
        uploadDate,
        uploadedAt: uploadedAt.toISOString(),
        updated: uploadDate,
        dateValue: uploadedAt.toISOString().slice(0, 10),
        downloads: 0,
        mark,
        markText,
        inside: [
            `Original file: ${file.name}`,
            `Uploaded by: ${email}`,
            `License: ${license}`
        ]
    };
}

// FUNCTION: resetSubmissionForm
function resetSubmissionForm(event) {
    if (isSubmissionInProgress) {
        event.preventDefault();
        return;
    }

    window.setTimeout(() => {
        Object.keys(fieldErrorNodes).forEach((fieldName) => setFieldError(fieldName, ""));
        document.getElementById("form-error-summary").hidden = true;
        const status = document.getElementById("form-status");
        status.hidden = true;
        status.textContent = "";
        status.classList.remove("is-success");
        status.classList.remove("is-error");
        status.classList.remove("is-pending");
        document.getElementById("selected-file-name").textContent = "No file selected";
        updateDescriptionCount();
        isSubmissionComplete = false;
        const submitButton = submissionForm.querySelector('button[type="submit"]');
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-busy");
    }, 0);
}

// FUNCTION: handleSubmission
async function handleSubmission(event) {
    event.preventDefault();
    if (isSubmissionInProgress || isSubmissionComplete) return;

    const status = document.getElementById("form-status");
    status.hidden = true;
    status.classList.remove("is-success");
    status.classList.remove("is-error");
    const errors = validateSubmission();

    if (errors.length > 0) {
        document.getElementById("form-error-summary").focus();
        return;
    }

    const submitButton = submissionForm.querySelector('button[type="submit"]');
    const file = document.getElementById("dataset-file").files[0];
    isSubmissionInProgress = true;
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    status.classList.add("is-pending");
    status.textContent = "Saving your dataset…";
    status.hidden = false;

    try {
        const dataset = createUploadedDatasetRecord(file);
        await window.DataJournalStorage.saveUploadedDataset(dataset, file);
        isSubmissionComplete = true;
        status.classList.remove("is-pending");
        status.classList.add("is-success");
        status.innerHTML = `Dataset saved successfully. <a href="explore.html">View it in Explore</a>.`;
        document.getElementById("form-error-summary").hidden = true;
        status.focus();
    } catch (error) {
        status.classList.remove("is-pending");
        status.classList.add("is-error");
        status.textContent = window.DataJournalStorage.getStorageErrorMessage(error);
        status.focus();
    } finally {
        isSubmissionInProgress = false;
        submitButton.removeAttribute("aria-busy");
        if (!isSubmissionComplete) submitButton.disabled = false;
    }
}

// FUNCTION: initializeUploadForm
function initializeUploadForm() {
    const controlsByField = {
        email: document.getElementById("submitter-email"),
        datasetName: document.getElementById("dataset-name"),
        category: document.getElementById("dataset-category"),
        license: document.getElementById("dataset-license"),
        description: document.getElementById("dataset-description"),
        file: document.getElementById("dataset-file"),
        termsAgreement: document.getElementById("terms-agreement"),
        licenseConfirmation: document.getElementById("license-confirmation")
    };

    Object.entries(controlsByField).forEach(([fieldName, control]) => {
        control.addEventListener("blur", () => validateField(fieldName));
        if (control.type === "checkbox" || control.type === "file" || control.tagName === "SELECT") {
            control.addEventListener("change", () => validateField(fieldName));
        }
    });
    submissionForm.querySelectorAll('input[name="visibility"]').forEach((radio) => {
        radio.addEventListener("change", () => validateField("visibility"));
    });
    document.getElementById("dataset-description").addEventListener("input", updateDescriptionCount);
    document.getElementById("dataset-file").addEventListener("change", updateSelectedFileName);
    submissionForm.addEventListener("submit", handleSubmission);
    submissionForm.addEventListener("reset", resetSubmissionForm);
    document.getElementById("form-error-summary").addEventListener("click", (event) => {
        if (event.target.closest("a")) {
            window.setTimeout(() => document.querySelector(event.target.closest("a").getAttribute("href"))?.focus(), 0);
        }
    });
    updateDescriptionCount();
}

document.addEventListener("DOMContentLoaded", initializeUploadForm);
