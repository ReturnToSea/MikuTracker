import { hexaInput, quanahCharacterInput, quanahItemInput, quanahOptionsQuery, quanahProgressInput, quanahSettingsInput } from "@miku/shared";
import { Router } from "express";
import { quanahBosses } from "../gameFigures/quanah";
import { currentOwner } from "../owner";
import { deleteQuanahCharacter, quanahBoard, quanahItemOptions, saveQuanahCharacter, saveQuanahItem } from "../services/quanah";
import { quanahHexaBoard, quanahProgressBoard, quanahSettings, saveQuanahHexa, saveQuanahProgress, saveQuanahSettings } from "../services/quanahProgress";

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
  res.json(await quanahItemOptions(currentOwner(res), req.params.key, q.level, q.att));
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
quanahRouter.get("/settings", async (_req, res) => {
  res.json(await quanahSettings(currentOwner(res)));
});
quanahRouter.put("/settings", async (req, res) => {
  await saveQuanahSettings(currentOwner(res), quanahSettingsInput.parse(req.body));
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
