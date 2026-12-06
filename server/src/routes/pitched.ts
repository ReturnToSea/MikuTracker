import { pitchedClearInput, pitchedCrystalsInput, pitchedDropInput, pitchedItemInput, pitchedQuery } from "@miku/shared";
import { Router } from "express";
import { z } from "zod";
import { currentOwner } from "../owner";
import { addPitchedClear, addPitchedDrop, pitchedGrid, pitchedLog, removePitchedClear, removePitchedDrop, setPitchedCrystals, setPitchedItem, untickPitchedItem } from "../services/pitched";

const idParam = z.coerce.number().int().positive();
const id = (req: { params: Record<string, string> }) => idParam.parse(req.params.characterId);

export const pitchedRouter = Router();

// The grid of a world: every Pitched Boss item, each character's ticks and crystals.
// Stryker disable next-line StringLiteral: Express treats "" the same as "/" for a router's root
pitchedRouter.get("/", async (req, res) => {
  res.json(await pitchedGrid(currentOwner(res), pitchedQuery.parse(req.query).world));
});

// Ticking an item ({}), or saving its details; unticking it.
pitchedRouter.put("/:characterId/items/:item", async (req, res) => {
  await setPitchedItem(currentOwner(res), id(req), req.params.item, pitchedItemInput.parse(req.body));
  res.status(204).end();
});
pitchedRouter.delete("/:characterId/items/:item", async (req, res) => {
  await untickPitchedItem(currentOwner(res), id(req), req.params.item);
  res.status(204).end();
});

// A character's Pitched Whisper Crystals.
pitchedRouter.put("/:characterId/crystals", async (req, res) => {
  await setPitchedCrystals(currentOwner(res), id(req), pitchedCrystalsInput.parse(req.body).count);
  res.status(204).end();
});

// A character's drop log: its weeks, newest first, and totals.
pitchedRouter.get("/:characterId/log", async (req, res) => {
  res.json(await pitchedLog(currentOwner(res), id(req)));
});

// Logging a drop on a week's clear (and ticking it in the grid, if asked); removing one.
pitchedRouter.post("/:characterId/drops", async (req, res) => {
  await addPitchedDrop(currentOwner(res), id(req), pitchedDropInput.parse(req.body));
  res.status(204).end();
});
pitchedRouter.delete("/:characterId/drops/:week/:boss/:item", async (req, res) => {
  await removePitchedDrop(currentOwner(res), id(req), req.params.week, req.params.boss, req.params.item);
  res.status(204).end();
});

// Adding a clear the Bosses page doesn't have; removing one added here (with its drops).
pitchedRouter.post("/:characterId/clears", async (req, res) => {
  await addPitchedClear(currentOwner(res), id(req), pitchedClearInput.parse(req.body));
  res.status(204).end();
});
pitchedRouter.delete("/:characterId/clears/:week/:boss", async (req, res) => {
  await removePitchedClear(currentOwner(res), id(req), req.params.week, req.params.boss);
  res.status(204).end();
});
