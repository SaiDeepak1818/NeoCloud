import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer } from "ws";
import { apiRouter, isAuthenticatedRequest } from "./server/apiRouter.js";
import { terminalGateway } from "./server/terminalGateway.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const port = 3e3;
  app.use(express.json({ limit: "100mb" }));
  app.use(express.urlencoded({ extended: true, limit: "100mb" }));
  app.use((err, _req, res, next) => {
    if (err && (err.type === "entity.too.large" || err.status === 413)) {
      return res.status(413).json({
        error: "PayloadTooLargeError: The uploaded file or payload exceeds the maximum allowed size (100MB).",
        code: "PayloadTooLarge"
      });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Malformed JSON payload in request", code: "MalformedJSON" });
    }
    next(err);
  });
  app.use("/api", apiRouter);
  const wss = new WebSocketServer({ noServer: true });
  server.on("upgrade", (request, socket, head) => {
    try {
      const url = new URL(request.url || "", `http://${request.headers.host || "localhost"}`);
      if (url.pathname === "/ws/terminal") {
        if (!isAuthenticatedRequest(request)) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit("connection", ws, request);
        });
      }
    } catch {
    }
  });
  wss.on("connection", (ws, request) => {
    const url = new URL(request.url || "", `http://${request.headers.host || "localhost"}`);
    const sessionId = url.searchParams.get("sessionId");
    const sandboxId = url.searchParams.get("sandboxId") || "default-sbx";
    const provider = url.searchParams.get("provider") || "aws";
    const mode = url.searchParams.get("mode") || "cloud_cli";
    let session = sessionId ? terminalGateway.getSession(sessionId) : null;
    if (!session) {
      session = terminalGateway.createSession(sandboxId, provider, mode);
    }
    session.attachSocket(ws);
    ws.on("message", (message) => {
      try {
        const parsed = JSON.parse(message.toString());
        if (parsed.type === "input" && parsed.data !== void 0) {
          session?.handleInput(parsed.data);
        } else if (parsed.type === "switch_mode" && parsed.mode) {
          session?.switchMode(parsed.mode);
        }
      } catch {
        session?.handleInput(message.toString());
      }
    });
    ws.on("close", () => {
    });
  });
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }
  server.on("error", (err) => {
    console.error("[NeoCloud Server Error]", err);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`[NeoCloud Platform] Running on http://0.0.0.0:${port}`);
  });
}
startServer().catch((err) => {
  console.error("Server startup failed:", err);
  process.exit(1);
});
