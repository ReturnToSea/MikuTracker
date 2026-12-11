import { useState } from "react";
import { useQuanah, useQuanahHexa, useSaveQuanahHexa } from "../api/hooks";
import { HexaBody, type HexaView } from "./HexaPage";

// Event World Quanah's HEXA tab (v6.1.0): the HEXA page for the Quanah character (its own levels, its class and
// level from the Quanah character), its fragments per hour of farming. Maxed HEXA and Sol Janus / Hecate on the
// Progress page follow what's wanted here.
export function QuanahHexaPage() {
  const q = useQuanah();
  const c = q.data?.character ?? null;
  const board = useQuanahHexa(c !== null);
  const save = useSaveQuanahHexa();
  const b = board.data;
  const [view, setView] = useState<HexaView>("tracker");
  return (
    <div className="hexa-page q-stack">
      <h1 className="visually-hidden">Quanah HEXA</h1>
      {(q.isError || board.isError || save.error) && (
        <p className="error block" role="alert">
          {(q.error ?? board.error ?? save.error)!.message}
        </p>
      )}
      {(q.isPending || (c && board.isPending)) && <p className="notice muted block">Loading…</p>}
      {q.data && !c && <p className="notice block">Make your Quanah character on the Gear tab first.</p>}
      {c && b && !b.known && <p className="notice block">HEXA for {c.job} isn't in the figures yet.</p>}
      {c && b?.known && <HexaBody b={b} onSave={save.change} view={view} onView={setView} perHour />}
    </div>
  );
}
