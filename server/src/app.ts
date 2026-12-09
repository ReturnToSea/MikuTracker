import { existsSync } from "node:fs";
import path from "node:path";
import express, { type Express } from "express";
import { getConfig } from "./config";
import { requireAuth } from "./middleware/auth";
import { errorHandler } from "./middleware/errors";
import { type NexonClient, nexon as realNexon } from "./nexon";
import { bossesRouter } from "./routes/bosses";
import { charactersRouter } from "./routes/characters";
import { checklistRouter } from "./routes/checklist";
import { expTableRouter } from "./routes/expTable";
import { gearRouter } from "./routes/gear";
import { familiarsRouter } from "./routes/familiars";
import { hexaRouter } from "./routes/hexa";
import { pitchedRouter } from "./routes/pitched";
import { quanahRouter } from "./routes/quanah";
import { statsRouter } from "./routes/stats";
import { refreshRouter } from "./routes/refresh";
import { searchRouter } from "./routes/search";
import { settingsRouter } from "./routes/settings";
import { symbolsRouter } from "./routes/symbols";
import { themeArtRouter } from "./routes/themeArt";

// The built React app (npm run build). Tests pass a temporary folder instead.
export const CLIENT_DIST = path.resolve(import.meta.dirname, "../../client/dist");

// Big numbers (EXP, raid power) are BigInt in the database. JSON has no BigInt, so they're sent
// as plain numbers, which are exact up to 9,007,199,254,740,991; anything bigger is a bug, not
// something to round silently.
export function jsonValue(_key: string, value: unknown): unknown {
  if (typeof value !== "bigint") return value;
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new Error(`${value} is too big to send exactly`);
  }
  return Number(value);
}

// `clientDist`: where the built React app is. `nexon`: Nexon's rankings (tests pass a fake that
// never reaches the network). `extraRoutes`: more routes, mounted after the app's own and before
// the 404 and the error handler; only tests use it, to check how every kind of error is answered.
export interface AppOptions {
  clientDist?: string;
  nexon?: () => NexonClient;
  extraRoutes?: (app: Express) => void;
}

export function createApp({ clientDist = CLIENT_DIST, nexon = realNexon, extraRoutes }: AppOptions = {}) {
  const app = express();
  app.use(express.json()); // bodies over 100 KB (Express's default limit) are refused with a 413
  app.set("json replacer", jsonValue);

  // Stryker disable next-line StringLiteral: the login check only records the owner, and nothing outside /api reads it (testable once login exists)
  app.use("/api", requireAuth);
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/settings", settingsRouter);
  app.use("/api/exp-table", expTableRouter);
  app.use("/api/search", searchRouter(nexon));
  app.use("/api/characters", charactersRouter(nexon));
  app.use("/api/refresh", refreshRouter);
  app.use("/api/theme-art", themeArtRouter);
  app.use("/api/bosses", bossesRouter);
  app.use("/api/pitched", pitchedRouter);
  app.use("/api/checklist", checklistRouter);
  app.use("/api/hexa", hexaRouter);
  app.use("/api/familiars", familiarsRouter);
  app.use("/api/stats", statsRouter);
  app.use("/api/symbols", symbolsRouter);
  app.use("/api/gear", gearRouter);
  app.use("/api/quanah", quanahRouter);
  extraRoutes?.(app);
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Theme art, boss art and item icons from the data folder, and the built app (any other address gets the app's page,
  // which then shows the right tab).
  app.use("/theme-art", express.static(getConfig().themeArtDir));
  app.use("/boss-art", express.static(getConfig().bossArtDir));
  // Item icons are named after the item, which never changes its picture: browsers may keep them.
  app.use("/item-icons", express.static(getConfig().itemIconDir, { maxAge: "30d" }));
  // Avatar files are named after their contents, so a file never changes: browsers may keep it.
  app.use("/avatars", express.static(getConfig().avatarDir, { immutable: true, maxAge: "365d" }));
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get("*splat", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
