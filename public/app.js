const form = document.querySelector("#audit-form");
const input = document.querySelector("#url-input");
const button = document.querySelector("#submit-button");
const statusBox = document.querySelector("#status");
const reportBox = document.querySelector("#report");

function setStatus(message, type = "neutral") {
  statusBox.textContent = message;
  statusBox.dataset.type = type;
}

function formatMaybe(value) {
  if (value === null || value === undefined || value === "") {
    return "Not found";
  }

  return String(value);
}

function metric(label, value) {
  const item = document.createElement("article");
  item.className = "metric";

  const labelElement = document.createElement("span");
  labelElement.className = "metric-label";
  labelElement.textContent = label;

  const valueElement = document.createElement("strong");
  valueElement.className = "metric-value";
  valueElement.textContent = formatMaybe(value);

  item.append(labelElement, valueElement);
  return item;
}

function renderReport(report) {
  reportBox.replaceChildren();

  const title = document.createElement("h2");
  title.textContent = "Audit report";

  const url = document.createElement("a");
  url.className = "audited-url";
  url.href = report.finalUrl;
  url.target = "_blank";
  url.rel = "noreferrer";
  url.textContent = report.finalUrl;

  const grid = document.createElement("div");
  grid.className = "metric-grid";
  grid.append(
    metric("HTTP status", report.httpStatus),
    metric("Response time", `${report.responseTimeMs} ms`),
    metric("Page title", report.pageTitle),
    metric("Meta description", report.metaDescription),
    metric("H1 count", report.h1Count),
    metric("Images missing alt text", report.imagesMissingAlt),
    metric("Approximate word count", report.wordCount)
  );

  reportBox.append(title, url, grid);
  reportBox.hidden = false;
}

async function auditUrl(url) {
  const response = await fetch("/api/audit", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({ url })
  });

  const payload = await response.json();
  if (!response.ok) {
    const message = payload && payload.error && payload.error.message
      ? payload.error.message
      : "The URL could not be audited.";
    throw new Error(message);
  }

  return payload.report;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  reportBox.hidden = true;
  button.disabled = true;
  setStatus("Auditing page...", "loading");

  try {
    const report = await auditUrl(input.value);
    renderReport(report);
    setStatus("Audit complete.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    button.disabled = false;
  }
});
