import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ZodError } from "zod";
import { createRouter } from "./routes.js";

const app = express();
const port = Number(process.env.PORT) || 8787;

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/api", createRouter());

const webDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/dist");
app.use(express.static(webDist));
app.get(/^(?!\/api).*/, (_req, res, next) => {
  res.sendFile(path.join(webDist, "index.html"), (err) => {
    if (err) next();
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: err.issues[0]?.message || "Invalid request" });
      return;
    }
    const message = err instanceof Error ? err.message : "Server error";
    if (!res.headersSent) {
      console.error(err);
      res.status(500).json({ error: message });
    }
  },
);

app.listen(port, () => {
  console.log(`PAUSE api on http://localhost:${port}`);
});
