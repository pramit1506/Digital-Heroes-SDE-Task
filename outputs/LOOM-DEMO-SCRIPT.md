# Loom Demo Script

Target length: 2 to 4 minutes.

1. Open the deployed Page Pulse URL.
2. Say: "This is Page Pulse, a URL audit tool built for the Digital Heroes Training Task."
3. Audit `https://example.com` and point out the returned HTTP status, response time, title, H1 count, images missing alt text, and approximate word count.
4. Enter `not-a-url` and show the `INVALID_URL` error message.
5. Open `src/audit.js` and explain that parsing is separated from the Express route so it can be tested directly.
6. Open `test/audit.test.js` and show the happy-path parser test and the failure tests for invalid URL and non-HTML responses.
7. Self-critique: "If I had another day, I would add stronger SSRF protection by resolving hostnames before fetch and blocking private/internal IP ranges. The current version validates protocol, uses a timeout, and caps HTML size, but production URL auditors need deeper network safety."
8. End by showing the footer credit line: `Built for Digital Heroes Training Task`, linked to `digitalheroesco.com`.
