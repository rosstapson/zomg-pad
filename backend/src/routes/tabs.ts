import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { noteTabs, userPreferences } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";

const createTabSchema = z.object({
  title: z.string().trim().min(1).max(200).optional()
});

const updateTabSchema = z.object({
  title: z.string().trim().min(1).max(200)
});

const saveContentSchema = z.object({
  content: z.string().default("")
});

const reorderSchema = z.object({
  tabIds: z.array(z.number().int().positive()).min(1)
});

const setActiveTabSchema = z.object({
  tabId: z.number().int().positive().nullable()
});

export const tabsRouter = Router();

tabsRouter.use(requireAuth);

tabsRouter.get("/", async (request, response) => {
  const userId = request.userId!;

  const tabs = await db
    .select()
    .from(noteTabs)
    .where(eq(noteTabs.userId, userId))
    .orderBy(asc(noteTabs.position), asc(noteTabs.id));

  const [preferences] = await db
    .select({ lastActiveTabId: userPreferences.lastActiveTabId })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  response.json({
    tabs,
    lastActiveTabId: preferences?.lastActiveTabId ?? null
  });
});

tabsRouter.post("/", async (request, response) => {
  const userId = request.userId!;
  const parsed = createTabSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [{ nextPosition }] = await db
    .select({ nextPosition: sql<number>`coalesce(max(${noteTabs.position}), -1) + 1` })
    .from(noteTabs)
    .where(eq(noteTabs.userId, userId));

  const [createdTab] = await db
    .insert(noteTabs)
    .values({
      userId,
      title: parsed.data.title ?? "Untitled",
      position: nextPosition ?? 0,
      content: "",
      updatedAt: new Date()
    })
    .returning();

  const [existingPreference] = await db
    .select({ userId: userPreferences.userId, lastActiveTabId: userPreferences.lastActiveTabId })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  if (!existingPreference) {
    await db.insert(userPreferences).values({ userId, lastActiveTabId: createdTab.id });
  } else if (!existingPreference.lastActiveTabId) {
    await db
      .update(userPreferences)
      .set({ lastActiveTabId: createdTab.id, updatedAt: new Date() })
      .where(eq(userPreferences.userId, userId));
  }

  response.status(201).json({ tab: createdTab });
});

tabsRouter.put("/reorder", async (request, response) => {
  const userId = request.userId!;
  const parsed = reorderSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { tabIds } = parsed.data;
  const uniqueTabIds = [...new Set(tabIds)];

  if (uniqueTabIds.length !== tabIds.length) {
    response.status(400).json({ error: "tabIds must not contain duplicates." });
    return;
  }

  const ownedTabs = await db
    .select({ id: noteTabs.id })
    .from(noteTabs)
    .where(and(eq(noteTabs.userId, userId), inArray(noteTabs.id, uniqueTabIds)));

  if (ownedTabs.length !== uniqueTabIds.length) {
    response.status(400).json({ error: "One or more tabs do not belong to the user." });
    return;
  }

  await db.transaction(async (tx) => {
    for (const [position, tabId] of uniqueTabIds.entries()) {
      await tx
        .update(noteTabs)
        .set({ position, updatedAt: new Date() })
        .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)));
    }
  });

  response.status(204).send();
});

tabsRouter.put("/active", async (request, response) => {
  const userId = request.userId!;
  const parsed = setActiveTabSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { tabId } = parsed.data;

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

  await db
    .insert(userPreferences)
    .values({ userId, lastActiveTabId: tabId })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        lastActiveTabId: tabId,
        updatedAt: new Date()
      }
    });

  response.status(204).send();
});

tabsRouter.get("/:id", async (request, response) => {
  const userId = request.userId!;
  const tabId = Number(request.params.id);

  if (!Number.isInteger(tabId) || tabId <= 0) {
    response.status(400).json({ error: "Invalid tab id." });
    return;
  }

  const [tab] = await db
    .select()
    .from(noteTabs)
    .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)))
    .limit(1);

  if (!tab) {
    response.status(404).json({ error: "Tab not found." });
    return;
  }

  response.json({ tab });
});

tabsRouter.patch("/:id", async (request, response) => {
  const userId = request.userId!;
  const tabId = Number(request.params.id);

  if (!Number.isInteger(tabId) || tabId <= 0) {
    response.status(400).json({ error: "Invalid tab id." });
    return;
  }

  const parsed = updateTabSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [tab] = await db
    .update(noteTabs)
    .set({
      title: parsed.data.title,
      updatedAt: new Date()
    })
    .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)))
    .returning();

  if (!tab) {
    response.status(404).json({ error: "Tab not found." });
    return;
  }

  response.json({ tab });
});

tabsRouter.put("/:id/content", async (request, response) => {
  const userId = request.userId!;
  const tabId = Number(request.params.id);

  if (!Number.isInteger(tabId) || tabId <= 0) {
    response.status(400).json({ error: "Invalid tab id." });
    return;
  }

  const parsed = saveContentSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [updatedTab] = await db
    .update(noteTabs)
    .set({
      content: parsed.data.content,
      updatedAt: new Date()
    })
    .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)))
    .returning();

  if (!updatedTab) {
    response.status(404).json({ error: "Tab not found." });
    return;
  }

  response.json({ tab: updatedTab });
});

tabsRouter.delete("/:id", async (request, response) => {
  const userId = request.userId!;
  const tabId = Number(request.params.id);

  if (!Number.isInteger(tabId) || tabId <= 0) {
    response.status(400).json({ error: "Invalid tab id." });
    return;
  }

  const [deletedTab] = await db
    .delete(noteTabs)
    .where(and(eq(noteTabs.id, tabId), eq(noteTabs.userId, userId)))
    .returning({ id: noteTabs.id });

  if (!deletedTab) {
    response.status(404).json({ error: "Tab not found." });
    return;
  }

  const [preference] = await db
    .select({ lastActiveTabId: userPreferences.lastActiveTabId })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  if (preference?.lastActiveTabId === deletedTab.id) {
    const [firstRemainingTab] = await db
      .select({ id: noteTabs.id })
      .from(noteTabs)
      .where(eq(noteTabs.userId, userId))
      .orderBy(asc(noteTabs.position), asc(noteTabs.id))
      .limit(1);

    await db
      .insert(userPreferences)
      .values({ userId, lastActiveTabId: firstRemainingTab?.id ?? null })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          lastActiveTabId: firstRemainingTab?.id ?? null,
          updatedAt: new Date()
        }
      });
  }

  response.status(204).send();
});