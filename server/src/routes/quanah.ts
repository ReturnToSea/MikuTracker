import { erdaLevelChange, erdaOwned, erdaWantAll, hexaInput, quanahCharacterInput, quanahItemInput, quanahLogInput, quanahOptionsQuery, quanahProgressInput, quanahSettingsInput, quanahStarQuery } from "@miku/shared";
import { Router } from "express";
import { z } from "zod";
import { quanahBosses } from "../gameFigures/quanah";
import { currentOwner } from "../owner";
import { deleteQuanahCharacter, quanahBoard, quanahItemOptions, saveQuanahCharacter, saveQuanahItem } from "../services/quanah";
import { changeErdaLevel, erdaWantAll as wantAll, quanahErdaBoard, saveErdaOwned } from "../services/erdaLink";
import { addQuanahLog, deleteQuanahLog, quanahRates, saveQuanahLog } from "../services/quanahLogs";
import { quanahFlameGoals, quanahHexaBoard, quanahProgressBoard, quanahSettings, quanahStarForce, saveQuanahHexa, saveQuanahProgress, saveQuanahSettings } from "../services/quanahProgress";

const idParam = z.coerce.number().int().positive();

// Event World: Quanah (v6.0.0): the owner's Quanah character and its Gear tab.
export const quanahRouter = Router();

// Stryker disable next-line StringLiteral: Express treats "" the same as "/" for a router's root
quanahRouter.get("/", async (_req, res) => {
  res.json(await quanahBoard(currentOwner(res)));
});

quanahRouter.put("/character", async (req, res) => {
  await saveQuanahCharacter(currentOwner(res), quanahCharacterInput.parse(req.body));
  res.status(204).end();
});
quanahRouter.delete("/character", async (_req, res) => {
  await deleteQuanahCharacter(currentOwner(res));
  res.status(204).end();
});

quanahRouter.get("/items/:key/options", async (req, res) => {
  const q = quanahOptionsQuery.parse(req.query);
  res.json(await quanahItemOptions(currentOwner(res), req.params.key, q.att));
});
quanahRouter.get("/items/:key/star-force", async (req, res) => {
  const q = quanahStarQuery.parse(req.query);
  res.json(await quanahStarForce(currentOwner(res), req.params.key, q.stars, q.modes));
});
quanahRouter.put("/items/:key", async (req, res) => {
  await saveQuanahItem(currentOwner(res), req.params.key, quanahItemInput.parse(req.body));
  res.status(204).end();
});

// v6.1.0: the HEXA tab, Settings and the Progress page.
quanahRouter.get("/hexa", async (_req, res) => {
  res.json(await quanahHexaBoard(currentOwner(res)));
});
quanahRouter.put("/hexa", async (req, res) => {
  await saveQuanahHexa(currentOwner(res), hexaInput.parse(req.body));
  res.status(204).end();
});
// v6.3.0: an Erel Light's HEXA tab, its Erda Link: the board, a stone's level, "Want everything / as now", the owned.
quanahRouter.get("/erda-link", async (_req, res) => {
  res.json(await quanahErdaBoard(currentOwner(res)));
});
quanahRouter.put("/erda-link/level", async (req, res) => {
  await changeErdaLevel(currentOwner(res), erdaLevelChange.parse(req.body));
  res.status(204).end();
});
quanahRouter.put("/erda-link/want", async (req, res) => {
  await wantAll(currentOwner(res), erdaWantAll.parse(req.body).want);
  res.status(204).end();
});
quanahRouter.put("/erda-link/owned", async (req, res) => {
  await saveErdaOwned(currentOwner(res), erdaOwned.parse(req.body).owned);
  res.status(204).end();
});
quanahRouter.get("/settings", async (_req, res) => {
  res.json(await quanahSettings(currentOwner(res)));
});
quanahRouter.put("/settings", async (req, res) => {
  await saveQuanahSettings(currentOwner(res), quanahSettingsInput.parse(req.body));
  res.status(204).end();
});
// v6.2.0: the flame goals' scores (the Settings page), and the Rates page's logs.
quanahRouter.get("/flame-goals", async (_req, res) => {
  res.json(await quanahFlameGoals(currentOwner(res)));
});
quanahRouter.get("/rates", async (_req, res) => {
  res.json(await quanahRates(currentOwner(res)));
});
quanahRouter.post("/logs", async (req, res) => {
  await addQuanahLog(currentOwner(res), quanahLogInput.parse(req.body));
  res.status(204).end();
});
quanahRouter.put("/logs/:id", async (req, res) => {
  await saveQuanahLog(currentOwner(res), idParam.parse(req.params.id), quanahLogInput.parse(req.body));
  res.status(204).end();
});
quanahRouter.delete("/logs/:id", async (req, res) => {
  await deleteQuanahLog(currentOwner(res), idParam.parse(req.params.id));
  res.status(204).end();
});
// The planner's bosses (v6.1.1): each one's name, ticket and drop, for the Settings page.
quanahRouter.get("/bosses", (_req, res) => {
  res.json(quanahBosses());
});
quanahRouter.get("/progress", async (_req, res) => {
  res.json(await quanahProgressBoard(currentOwner(res)));
});
quanahRouter.put("/progress", async (req, res) => {
  await saveQuanahProgress(currentOwner(res), quanahProgressInput.parse(req.body));
  res.status(204).end();
});
