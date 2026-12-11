import { useState } from "react";
import { useQuanah, useQuanahHexa, useQuanahSettings, useSaveQuanahHexa } from "../api/hooks";
import { RATE_ROWS } from "../lib/quanahSettings";
import { HexaBody, type HexaView } from "./HexaPage";

// Event World Quanah's HEXA tab (v6.1.0): the HEXA page for the Quanah character (its own levels, its class and
// level from the Quanah character), with the hours at each activity's fragments an hour (Settings': v6.2.0). Maxed HEXA and Sol Janus / Hecate on the
// Progress page follow what's wanted here.
export function QuanahHexaPage() {
  const q = useQuanah();
  const c = q.data?.character ?? null;
  const board = useQuanahHexa(c !== null);
  const save = useSaveQuanahHexa();
  const settings = useQuanahSettings();
  const b = board.data;
  const [view, setView] = useState<HexaView>("tracker");
  return (
    <div className="hexa-page q-stack">
      <h1 className="visually-hidden">Quanah HEXA</h1>
      {(q.isError || board.isError || settings.isError || save.error) && (
        <p className="error block" role="alert">
          {(q.error ?? board.error ?? settings.error ?? save.error)!.message}
        </p>
      )}
      {(q.isPending || (c && board.isPending)) && <p className="notice muted block">Loading…</p>}
      {q.data && !c && <p className="notice block">Make your Quanah character on the Gear tab first.</p>}
      {c && b && !b.known && <p className="notice block">HEXA for {c.job} isn't in the figures yet.</p>}
      {c && b?.known && <HexaBody b={b} onSave={save.change} view={view} onView={setView} farming={RATE_ROWS.map(([a, name]) => [name, settings.data?.rates[a].hexa ?? null] as const).filter(([, r]) => r !== null)} />}
    </div>
  );
}
