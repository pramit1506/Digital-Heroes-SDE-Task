const { performance } = require("node:perf_hooks");
const cheerio = require("cheerio");

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 2 * 1024 * 1024;

class AuditError extends Error {
  constructor(code, message, statusCode = 500, details = {}) {
    super(message);
    this.name = "AuditError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

function normalizeWhitespace(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.replace(/\s+/g, " ").trim();
}

function validateUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim() === "") {
    throw new AuditError("INVALID_URL", "A URL is required.", 400);
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AuditError("INVALID_URL", "Enter a valid absolute URL, including http:// or https://.", 400);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new AuditError("INVALID_URL", "Only http:// and https:// URLs can be audited.", 400);
  }

  parsed.hash = "";
  return parsed.toString();
}

function isHtmlContentType(contentType) {
  if (!contentType) {
    return false;
  }

  const normalized = contentType.toLowerCase();
  return normalized.includes("text/html") || normalized.includes("application/xhtml+xml");
}

function parsePageHtml(html) {
  if (typeof html !== "string") {
    throw new TypeError("HTML must be a string.");
  }

  const $ = cheerio.load(html);
  const pageTitle = normalizeWhitespace($("title").first().text()) || null;
  let metaDescription = null;

  $("meta").each((_, element) => {
    const name = String($(element).attr("name") || "").toLowerCase();
    if (name === "description" && metaDescription === null) {
      metaDescription = normalizeWhitespace($(element).attr("content") || "") || null;
    }
  });

  const body = $("body").clone();
  body.find("script, style, noscript, template, svg").remove();
  const bodyText = normalizeWhitespace(body.text());
  const wordCount = bodyText ? bodyText.split(/\s+/).length : 0;

  let imagesMissingAlt = 0;
  $("img").each((_, image) => {
    const alt = $(image).attr("alt");
    if (typeof alt !== "string" || alt.trim() === "") {
      imagesMissingAlt += 1;
    }
  });

  return {
    pageTitle,
    metaDescription,
    h1Count: $("h1").length,
    imagesMissingAlt,
    wordCount
  };
}

async function auditUrl(rawUrl, options = {}) {
  const url = validateUrl(rawUrl);
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl || global.fetch;

  if (typeof fetchImpl !== "function") {
    throw new AuditError("FETCH_UNAVAILABLE", "This runtime does not provide fetch(). Use Node 18 or newer.", 500);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = performance.now();

  let response;
  let responseTimeMs;

  try {
    response = await fetchImpl(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "accept": "text/html,application/xhtml+xml",
        "user-agent": "PagePulseBot/1.0 (+https://digitalheroesco.com)"
      }
    });
    responseTimeMs = Math.round(performance.now() - startedAt);
  } catch (error) {
    responseTimeMs = Math.round(performance.now() - startedAt);
    if (error && error.name === "AbortError") {
      throw new AuditError("TIMEOUT", `The page did not respond within ${timeoutMs}ms.`, 504, { responseTimeMs });
    }

    throw new AuditError("FETCH_FAILED", "The page could not be fetched.", 502, {
      responseTimeMs,
      cause: error && error.message ? error.message : "Unknown fetch error"
    });
  } finally {
    clearTimeout(timeout);
  }

  const contentType = response.headers.get("content-type") || "";
  const contentLength = Number(response.headers.get("content-length") || 0);

  if (contentLength > MAX_HTML_BYTES) {
    throw new AuditError("PAGE_TOO_LARGE", "The HTML document is too large to audit safely.", 413, {
      httpStatus: response.status,
      responseTimeMs,
      contentLength
    });
  }

  if (!isHtmlContentType(contentType)) {
    throw new AuditError("NON_HTML_RESPONSE", "The URL returned a non-HTML response.", 422, {
      httpStatus: response.status,
      responseTimeMs,
      contentType: contentType || "unknown"
    });
  }

  const html = await response.text();
  if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
    throw new AuditError("PAGE_TOO_LARGE", "The HTML document is too large to audit safely.", 413, {
      httpStatus: response.status,
      responseTimeMs,
      contentLength: Buffer.byteLength(html, "utf8")
    });
  }

  return {
    requestedUrl: url,
    finalUrl: response.url || url,
    httpStatus: response.status,
    responseTimeMs,
    ...parsePageHtml(html)
  };
}

module.exports = {
  AuditError,
  auditUrl,
  isHtmlContentType,
  parsePageHtml,
  validateUrl
};
