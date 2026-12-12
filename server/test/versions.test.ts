import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every place that names the app's current version says the same one (v6.2.2, the owner: the handbook's "Now:" and
// DESIGN.md's "as of" had drifted behind). Read from the repository's own files, never the data folder.

const repo = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(path.join(repo, file), "utf8");
const first = (file: string, pattern: RegExp) => pattern.exec(read(file))?.[1] ?? `none in ${file}`;

describe("the current version, everywhere it's named", () => {
  const version = (JSON.parse(read("package.json")) as { version: string }).version;
  it("the four package.json files", () => {
    for (const part of ["server", "shared", "client"]) expect([part, (JSON.parse(read(`${part}/package.json`)) as { version: string }).version]).toEqual([part, version]);
  });
  it("CHANGELOG.md's latest entry, the handbook Roadmap's \"Now:\" and DESIGN.md's \"as of\"", () => {
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(first("CHANGELOG.md", /^## v(\d+\.\d+\.\d+)\b/m)).toBe(version);
    expect(first("handbook/versions/roadmap.md", /\*\*Now: v(\d+\.\d+\.\d+)\*\*/)).toBe(version);
    expect(first("DESIGN.md", /^## The app \(as of v(\d+\.\d+\.\d+)\)/m)).toBe(version);
  });
});
