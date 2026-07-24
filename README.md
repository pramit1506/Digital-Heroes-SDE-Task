# Page Pulse

Page Pulse is a small web tool that audits a URL and returns basic page quality signals: HTTP status, response time, page title, meta description, H1 count, images missing alt text, and approximate word count.

## Setup

Requirements:

- Node.js 18 or newer
- npm

Install and run:

```bash
npm install
npm start
```

Open `http://localhost:3000`.

Run tests:

```bash
npm test
```

## API Contract

### `POST /api/audit`

Request body:

```json
{
  "url": "https://example.com"
}
```

Successful response:

```json
{
  "report": {
    "requestedUrl": "https://example.com/",
    "finalUrl": "https://example.com/",
    "httpStatus": 200,
    "responseTimeMs": 214,
    "pageTitle": "Example Domain",
    "metaDescription": null,
    "h1Count": 1,
    "imagesMissingAlt": 0,
    "wordCount": 21
  }
}
```

Error response:

```json
{
  "error": {
    "code": "INVALID_URL",
    "message": "Enter a valid absolute URL, including http:// or https://.",
    "details": {}
  }
}
```

Common error codes:

- `INVALID_URL` with HTTP 400 when the URL is missing, malformed, or not `http`/`https`.
- `TIMEOUT` with HTTP 504 when the page does not respond within the timeout.
- `NON_HTML_RESPONSE` with HTTP 422 when the response is not HTML.
- `PAGE_TOO_LARGE` with HTTP 413 when the HTML body is larger than the configured safety limit.
- `FETCH_FAILED` with HTTP 502 when the URL cannot be reached.

## Design Decisions

1. The audit endpoint uses `POST /api/audit` with a JSON body. A URL can contain long query strings, so JSON avoids brittle query parameter handling and leaves room for future options like custom timeout or user-agent settings.

2. The backend treats non-HTML responses as typed API errors. The tool is meant to parse pages, not downloads or JSON APIs, so it checks `content-type` before parsing and returns a clear `NON_HTML_RESPONSE` message instead of returning misleading empty metrics.

3. The parser is separated from the Express route. `parsePageHtml` can be tested directly without network calls, while `auditUrl` owns URL validation, fetch timing, content-type handling, and response shaping. This keeps correctness tests fast and the API layer thin.

## Deployment

This app is ready for a free Node host such as Render, Railway, Fly.io, or any service that runs `npm install` and `npm start`. A `render.yaml` file is included for Render.

For Render:

1. Push this project to a public GitHub repository.
2. Create a new Render Web Service from that repository.
3. Use `npm install` as the build command and `npm start` as the start command.
4. Add the deployed URL to your submission.

The footer includes the required visible credit line: `Built for Digital Heroes Training Task`, linked to `https://digitalheroesco.com`.

## Loom Demo Notes

For the Loom walkthrough, show:

1. The home page running locally or on the deployed URL.
2. A successful audit for a public HTML URL.
3. An error case such as `not-a-url` or a non-HTML URL.
4. The `src/audit.js` parser and the tests in `test/audit.test.js`.
5. One improvement for another day: add stronger server-side SSRF protection by resolving hostnames and blocking private/internal IP ranges before fetching.
