import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import multer from "multer";
import { db } from "../db/client.js";
import { userFiles } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";

const uploadsDir = path.resolve("backend/uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    }
  }),
  limits: { fileSize: 100 * 1024 * 1024 }
});

export const filesRouter = Router();
filesRouter.use(requireAuth);

filesRouter.get("/", async (req, res) => {
  const userId = req.userId!;
  const files = await db
    .select()
    .from(userFiles)
    .where(eq(userFiles.userId, userId))
    .orderBy(desc(userFiles.createdAt));
  res.json({ files });
});

filesRouter.post("/upload", upload.array("files", 20), async (req, res) => {
  const userId = req.userId!;
  const uploaded = req.files as Express.Multer.File[] | undefined;

  if (!uploaded || uploaded.length === 0) {
    res.status(400).json({ error: "No files provided." });
    return;
  }

  const inserted = await db
    .insert(userFiles)
    .values(
      uploaded.map((file) => ({
        userId,
        originalName: file.originalname,
        filePath: `uploads/${file.filename}`,
        mimeType: file.mimetype,
        byteSize: file.size
      }))
    )
    .returning();

  res.status(201).json({ files: inserted });
});

filesRouter.delete("/:id", async (req, res) => {
  const userId = req.userId!;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid file id." });
    return;
  }

  const [file] = await db
    .select()
    .from(userFiles)
    .where(and(eq(userFiles.id, id), eq(userFiles.userId, userId)))
    .limit(1);

  if (!file) {
    res.status(404).json({ error: "File not found." });
    return;
  }

  const fullPath = path.resolve("backend", file.filePath);
  try {
    fs.unlinkSync(fullPath);
  } catch {
    // disk file may already be missing
  }

  await db.delete(userFiles).where(eq(userFiles.id, id));
  res.status(204).send();
});
