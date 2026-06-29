import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { assetsRouter } from "./routes/assets.js";
import { filesRouter } from "./routes/files.js";
import { tabsRouter } from "./routes/tabs.js";
    
const app = express();
const port = Number(process.env.PORT ?? 5001);
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";

const uploadsPath = path.resolve("backend/uploads");
fs.mkdirSync(uploadsPath, { recursive: true });

app.use(
  cors({
    origin: frontendOrigin,
    credentials: true
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadsPath));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/tabs", tabsRouter);
app.use("/api/assets", assetsRouter);
app.use("/api/files", filesRouter);

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Internal server error";
  response.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});