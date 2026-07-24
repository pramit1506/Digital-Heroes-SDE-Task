const path = require("node:path");
const express = require("express");
const { AuditError, auditUrl } = require("./audit");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/audit", async (request, response, next) => {
  try {
    const report = await auditUrl(request.body && request.body.url);
    response.json({ report });
  } catch (error) {
    next(error);
  }
});

app.use((request, response) => {
  if (request.path.startsWith("/api/")) {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "That API route does not exist."
      }
    });
    return;
  }

  response.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.use((error, _request, response, _next) => {
  if (error instanceof AuditError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details
      }
    });
    return;
  }

  if (error && error.type === "entity.parse.failed") {
    response.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON."
      }
    });
    return;
  }

  console.error(error);
  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong while auditing the page."
    }
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Page Pulse is running at http://localhost:${PORT}`);
  });
}

module.exports = app;
