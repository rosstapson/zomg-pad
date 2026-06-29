import { index, integer, pgTable, serial, text, timestamp, varchar, bigint } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const noteTabs = pgTable(
  "note_tabs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull().default("Untitled"),
    position: integer("position").notNull().default(0),
    content: text("content").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    userIdIdx: index("note_tabs_user_id_idx").on(table.userId),
    userPositionIdx: index("note_tabs_user_position_idx").on(table.userId, table.position)
  })
);

export const userPreferences = pgTable(
  "user_preferences",
  {
    userId: integer("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    lastActiveTabId: integer("last_active_tab_id").references(() => noteTabs.id, {
      onDelete: "set null"
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    lastActiveIdx: index("user_preferences_last_active_idx").on(table.lastActiveTabId)
  })
);

export const userFiles = pgTable(
  "user_files",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    originalName: varchar("original_name", { length: 500 }).notNull(),
    filePath: text("file_path").notNull(),
    mimeType: varchar("mime_type", { length: 120 }).notNull(),
    byteSize: bigint("byte_size", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    userFileIdx: index("user_files_user_id_idx").on(table.userId)
  })
);

export const noteAssets = pgTable(
  "note_assets",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tabId: integer("tab_id").references(() => noteTabs.id, { onDelete: "set null" }),
    filePath: text("file_path").notNull(),
    mimeType: varchar("mime_type", { length: 120 }).notNull(),
    byteSize: integer("byte_size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    userAssetIdx: index("note_assets_user_id_idx").on(table.userId),
    tabAssetIdx: index("note_assets_tab_id_idx").on(table.tabId)
  })
);