import { and, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { userPreferences, users } from "../db/schema.js";
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_OPTIONS,
  clearAuthCookie,
  requireAuth,
  signAuthToken
} from "../middleware/auth.js";

const authInputSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(72)
});

function toPublicUser(user: { id: number; email: string }) {
  return {
    id: user.id,
    email: user.email
  };
}

export const authRouter = Router();

authRouter.post("/register", async (request, response) => {
  const parsed = authInputSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { email, password } = parsed.data;

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    response.status(409).json({ error: "Email is already registered." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [newUser] = await db
    .insert(users)
    .values({
      email,
      passwordHash
    })
    .returning({ id: users.id, email: users.email });

  await db.insert(userPreferences).values({ userId: newUser.id }).onConflictDoNothing();

  const token = signAuthToken(newUser.id);
  response.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

  response.status(201).json({ user: toPublicUser(newUser) });
});

authRouter.post("/login", async (request, response) => {
  const parsed = authInputSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { email, password } = parsed.data;

  const [user] = await db
    .select({ id: users.id, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    response.status(401).json({ error: "Invalid credentials." });
    return;
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    response.status(401).json({ error: "Invalid credentials." });
    return;
  }

  const token = signAuthToken(user.id);
  response.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

  response.json({ user: toPublicUser(user) });
});

authRouter.post("/logout", (_request, response) => {
  clearAuthCookie(response);
  response.status(204).send();
});

authRouter.get("/me", requireAuth, async (request, response) => {
  const userId = request.userId;

  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(and(eq(users.id, userId!)))
    .limit(1);

  if (!user) {
    clearAuthCookie(response);
    response.status(401).json({ error: "Unauthorized" });
    return;
  }

  response.json({ user: toPublicUser(user) });
});