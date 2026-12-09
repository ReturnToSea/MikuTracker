import { quanahCharacterInput, quanahItemInput, quanahOptionsQuery } from "@miku/shared";
import { Router } from "express";
import { currentOwner } from "../owner";
import { deleteQuanahCharacter, quanahBoard, quanahItemOptions, saveQuanahCharacter, saveQuanahItem } from "../services/quanah";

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
