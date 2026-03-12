import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { db } from "../db/client.js";
import { noteAssets, noteTabs } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";

const uploadsDir = path.resolve("backend/uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      callback(null, uploadsDir);
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname) || ".png";
      callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
    }
  }),
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      callback(new Error("Only image uploads are supported."));
      return;
    }

    callback(null, true);
  },
  limits: {
    fileSize: 8 * 1024 * 1024
  }
});

const uploadBodySchema = z.object({
  tabId: z.coerce.number().int().positive().optional()
});

export const assetsRouter = Router();

assetsRouter.use(requireAuth);

assetsRouter.post("/upload", upload.single("image"), async (request, response) => {
  const userId = request.userId!;

  if (!request.file) {
    response.status(400).json({ error: "Image file is required." });
    return;
  }

  const parsed = uploadBodySchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const tabId = parsed.data.tabId ?? null;

  if (tabId !== null) {
    const [tab] = await db
      .select({ id: noteTabs.id })
      .from(noteTabs)
      .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)))
      .limit(1);

    if (!tab) {
      response.status(404).json({ error: "Tab not found." });
      return;
    }
  }

  const relativePath = `uploads/${request.file.filename}`;
  const [asset] = await db
    .insert(noteAssets)
    .values({
      userId,
      tabId,
      filePath: relativePath,
      mimeType: request.file.mimetype,
      byteSize: request.file.size
    })
    .returning();

  response.status(201).json({
    asset,
    url: `/${relativePath}`
  });
});