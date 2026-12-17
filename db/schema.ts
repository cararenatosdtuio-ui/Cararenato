import { sqliteTable, text } from "drizzle-orm/sqlite-core";
export const profiles = sqliteTable("profiles", {
  uid: text("uid").primaryKey(),
  data: text("data").notNull(),
});
import { integer, primaryKey } from "drizzle-orm/sqlite-core";
export const members = sqliteTable("members", {
  id: text("id").primaryKey(),
  username: text("username").unique().notNull(),
  nick: text("nick").notNull(),
  password: text("password").notNull(),
  day: text("day").default(""),
  canto: integer("canto").default(0),
  canato: integer("canato").default(0),
  items: text("items").default("[]"),
  blocked: integer("blocked").default(0),
});
export const sessions = sqliteTable("sessions", {
  hash: text("hash").primaryKey(),
  uid: text("uid").notNull(),
  expires: integer("expires").notNull(),
});
export const limits = sqliteTable("limits", {
  id: text("id").primaryKey(),
  hits: integer("hits").default(1),
});
export const entries = sqliteTable("entries", {
  id: text("id").primaryKey(),
  uid: text("uid").notNull(),
  kind: text("kind").notNull(),
  target: text("target"),
  body: text("body").notNull(),
  ts: integer("ts").notNull(),
});
export const edges = sqliteTable(
  "edges",
  {
    uid: text("uid").notNull(),
    other: text("other").notNull(),
    kind: text("kind").notNull(),
  },
  (t) => [primaryKey({ columns: [t.uid, t.other, t.kind] })],
);
export const presence = sqliteTable("presence", {
  uid: text("uid").primaryKey(),
  room: integer("room").notNull(),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  z: integer("z").notNull(),
  ts: integer("ts").notNull(),
});
export const playtime = sqliteTable(
  "playtime",
  {
    uid: text("uid").notNull(),
    room: integer("room").notNull(),
    day: text("day").notNull(),
    ms: integer("ms").notNull(),
  },
  (t) => [primaryKey({ columns: [t.uid, t.room] })],
);
