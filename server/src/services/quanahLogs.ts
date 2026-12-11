import { type QuanahLogInput, quanahLogInput } from "@miku/shared";
import { logProblem, type Place, PLACES, placeRates, type PlaceRates } from "../calc/quanahRates";
import { db } from "../db";
import { HttpError } from "../http";
import { readJson } from "./saved";

// The Quanah Rates page (v6.2.0): the owner's logs of farming sessions and boss runs, and what each place gives by them.
// Nothing here changes the Settings: the page only says what the rates are. Kept when the Quanah character is deleted.

export interface QuanahLogView extends QuanahLogInput {
  id: number;
}
export interface QuanahRatesBoard {
  places: (Place & { rates: PlaceRates; logs: QuanahLogView[] })[]; // each place's logs newest first
}

export async function quanahRates(ownerId: string): Promise<QuanahRatesBoard> {
  const rows = await db().quanahLog.findMany({ where: { ownerId }, orderBy: { id: "desc" } });
  // (one a later version no longer understands is left out)
  const logs = rows.flatMap((r): QuanahLogView[] => {
    const v = quanahLogInput.safeParse({ place: r.place, minutes: r.minutes, counted: r.counted, got: readJson(r.got) });
    return v.success ? [{ id: r.id, ...v.data }] : [];
  });
  return {
    places: PLACES.map((p) => {
      const mine = logs.filter((l) => l.place === p.key);
      return { ...p, rates: placeRates(p, mine), logs: mine };
    }),
  };
}

function checked(input: QuanahLogInput) {
  const problem = logProblem(input);
  if (problem) throw new HttpError(400, problem);
  return { place: input.place, minutes: input.minutes, counted: input.counted, got: JSON.stringify(input.got) };
}
export async function addQuanahLog(ownerId: string, input: QuanahLogInput): Promise<void> {
  await db().quanahLog.create({ data: { ownerId, ...checked(input) } });
}
export async function saveQuanahLog(ownerId: string, id: number, input: QuanahLogInput): Promise<void> {
  const { count } = await db().quanahLog.updateMany({ where: { id, ownerId }, data: checked(input) });
  if (count === 0) throw new HttpError(404, "That log is gone");
}
export async function deleteQuanahLog(ownerId: string, id: number): Promise<void> {
  const { count } = await db().quanahLog.deleteMany({ where: { id, ownerId } });
  if (count === 0) throw new HttpError(404, "That log is gone");
}
