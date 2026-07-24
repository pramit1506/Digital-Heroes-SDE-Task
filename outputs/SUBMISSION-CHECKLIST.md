# Page Pulse Submission Checklist

The app, tests, README, and deployment config are prepared in this workspace.

## Before submission

- Create a public GitHub repository and push this project.
- Deploy it on Render, Railway, Fly.io, or another free Node host.
- Confirm the footer shows `Built for Digital Heroes Training Task` and links to `https://digitalheroesco.com`.
- Record a Loom demo showing one successful audit, one error case, and the code walkthrough.
- Submit the public GitHub repo URL, live deployed URL, and Loom URL.

## Suggested Loom self-critique

If I had another day, I would add stronger SSRF protection by resolving hostnames before fetch and blocking private/internal IP ranges. The current version validates `http` and `https`, uses a timeout, and caps HTML size, but a production-grade URL auditor should also defend against internal-network fetches.
