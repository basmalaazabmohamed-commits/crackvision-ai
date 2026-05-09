const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const chooseBtn = document.getElementById("chooseBtn");
const fileName = document.getElementById("fileName");
const previewWrapper = document.getElementById("previewWrapper");
const imagePreview = document.getElementById("imagePreview");
const form = document.getElementById("predictForm");
const predictBtn = document.getElementById("predictBtn");
const loadingState = document.getElementById("loadingState");
const resultCard = document.getElementById("resultCard");
const resultIcon = document.getElementById("resultIcon");
const resultTitle = document.getElementById("resultTitle");
const confidenceText = document.getElementById("confidenceText");
const resultReason = document.getElementById("resultReason");

let selectedFile = null;

const POSITIVE_REASON =
    "The AI model detected visible crack patterns on the concrete surface. This may indicate possible surface damage, material aging, shrinkage, or structural weakness. Further inspection by a civil engineer is recommended.";
const NEGATIVE_REASON =
    "No visible crack pattern was detected in the uploaded image. The surface appears normal based on the AI analysis.";

chooseBtn.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        fileInput.click();
    }
});

fileInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    handleFile(file);
});

["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropZone.classList.add("drag-over");
    });
});

["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropZone.classList.remove("drag-over");
    });
});

dropZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer.files[0];
    handleFile(file);
});

function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) {
        fileName.textContent = "Please select a valid image file.";
        return;
    }

    selectedFile = file;
    fileName.textContent = file.name;
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        previewWrapper.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
    resetResult();
}

function resetResult() {
    resultCard.classList.add("hidden");
    resultCard.classList.remove("show", "positive", "negative");
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!selectedFile) {
        fileName.textContent = "Please upload an image before prediction.";
        return;
    }

    resetResult();
    loadingState.classList.remove("hidden");
    predictBtn.disabled = true;

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
        const response = await fetch("/predict", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            throw new Error("Prediction request failed.");
        }

        const data = await response.json();
        renderResult(data);
    } catch (error) {
        resultTitle.textContent = "Prediction Failed";
        confidenceText.textContent = "";
        resultReason.textContent =
            "Unable to process the image right now. Please try again and ensure the backend is running.";
        resultCard.classList.remove("hidden");
        resultCard.classList.add("show", "positive");
        resultIcon.className = "fa-solid fa-triangle-exclamation";
    } finally {
        loadingState.classList.add("hidden");
        predictBtn.disabled = false;
    }
});

function renderResult(data) {
    const prediction = data.prediction || "";
    const isPositive = prediction.toLowerCase().includes("positive");

    resultCard.classList.remove("hidden", "positive", "negative", "show");
    resultCard.classList.add(isPositive ? "positive" : "negative");

    resultTitle.textContent = isPositive ? "Crack Detected" : "No Crack Detected";
    confidenceText.textContent = `Confidence: ${Number(data.confidence).toFixed(2)}%`;
    resultReason.textContent = isPositive ? POSITIVE_REASON : NEGATIVE_REASON;
    resultIcon.className = isPositive
        ? "fa-solid fa-triangle-exclamation"
        : "fa-solid fa-circle-check";

    // Trigger slide-up animation reliably on repeated predictions.
    requestAnimationFrame(() => {
        resultCard.classList.add("show");
    });
}
