import { useEffect, useRef, useState } from "react";
import { type BoxRule, readBox } from "../lib/quanahSettings";

// The Quanah pages' number box, saved when it's left or Enter is pressed (once: leaving it after Enter sends nothing
// more). Emptied where it can be: not known yet. Anything its rule doesn't allow goes back to what's saved (v6.1.1).
// `start`: its starting value, with a small button that puts it back (v6.2.0, the owner: gold when it's been changed).
const asNumber = (t: string) => Number(t);
const asText = (v: number) => String(v);
export function Box({ value, label, rule, onCommit, parse = asNumber, show = asText, size = "sm", start }: { value: number | null; label: string; rule: BoxRule; onCommit: (v: number | null) => void; parse?: (t: string) => number; show?: (v: number) => string; size?: "sm" | "md" | "exp"; start?: number | null }) {
  const [text, setText] = useState(value === null ? "" : show(value));
  const sent = useRef<number | null>(value);
  useEffect(() => {
    sent.current = value;
    setText(value === null ? "" : show(value));
  }, [value, show]);
  const commit = () => {
    const read = readBox(text, rule, parse);
    const v = read === undefined ? sent.current : read;
    setText(v === null ? "" : show(v));
    if (v !== sent.current) {
      sent.current = v;
      onCommit(v);
    }
  };
  const box = <input className={`s-in${size === "md" ? "" : ` ${size}`}`} aria-label={label} placeholder="—" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />;
  if (start === undefined) return box;
  const same = value === start;
  return (
    <span className="s-box">
      {box}
      <button type="button" className="s-reset" disabled={same} aria-label={`${label}: back to its starting value`} title={same ? "The starting value" : `Back to the starting value (${start === null ? "empty" : show(start)})`} onClick={() => onCommit(start)}>
        ↻
      </button>
    </span>
  );
}
