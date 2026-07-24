const assert = require("node:assert/strict");
const test = require("node:test");
const {
  AuditError,
  auditUrl,
  isHtmlContentType,
  parsePageHtml,
  validateUrl
} = require("../src/audit");

test("parsePageHtml returns expected metrics for a normal HTML page", () => {
  const html = `
    <!doctype html>
    <html>
      <head>
        <title> Example page </title>
        <meta name="description" content=" A compact description. ">
      </head>
      <body>
        <h1>Main heading</h1>
        <h1>Second heading</h1>
        <p>Hello world from Page Pulse.</p>
        <script>these words should not count</script>
        <img src="/ok.png" alt="Logo">
        <img src="/missing.png">
        <img src="/empty.png" alt=" ">
      </body>
    </html>
  `;

  assert.deepEqual(parsePageHtml(html), {
    pageTitle: "Example page",
    metaDescription: "A compact description.",
    h1Count: 2,
    imagesMissingAlt: 2,
    wordCount: 9
  });
});

test("parsePageHtml rejects non-string input with a clear error", () => {
  assert.throws(() => parsePageHtml(null), {
    name: "TypeError",
    message: "HTML must be a string."
  });
});

test("validateUrl rejects malformed and unsupported URLs", () => {
  assert.throws(() => validateUrl("not a url"), AuditError);
  assert.throws(() => validateUrl("ftp://example.com/file.txt"), {
    name: "AuditError",
    code: "INVALID_URL"
  });
});

test("isHtmlContentType only accepts HTML content types", () => {
  assert.equal(isHtmlContentType("text/html; charset=utf-8"), true);
  assert.equal(isHtmlContentType("application/xhtml+xml"), true);
  assert.equal(isHtmlContentType("application/json"), false);
  assert.equal(isHtmlContentType(""), false);
});

test("auditUrl returns a full report from an HTML response", async () => {
  const fetchImpl = async () => new Response("<html><head><title>Hi</title></head><body><h1>Hi</h1><p>One two.</p></body></html>", {
    status: 200,
    headers: {
      "content-type": "text/html"
    }
  });

  const report = await auditUrl("https://example.com", { fetchImpl });

  assert.equal(report.requestedUrl, "https://example.com/");
  assert.equal(report.httpStatus, 200);
  assert.equal(report.pageTitle, "Hi");
  assert.equal(report.h1Count, 1);
  assert.equal(report.wordCount, 2);
});

test("auditUrl rejects non-HTML responses without crashing", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json"
    }
  });

  await assert.rejects(() => auditUrl("https://example.com/api", { fetchImpl }), {
    name: "AuditError",
    code: "NON_HTML_RESPONSE",
    statusCode: 422
  });
});
