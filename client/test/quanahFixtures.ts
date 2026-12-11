import type { QuanahItemView } from "../src/api/types";

// A made-up Quanah item (a Libae hat by default), for the Quanah page and helper tests.
export const qItem = (o: Partial<QuanahItemView> = {}): QuanahItemView => ({
  key: "libae-hat",
  name: "Libae's Supercharged Hat",
  icon: null,
  letter: "H",
  level: 160,
  starMax: 30,
  flames: true,
  potential: true,
  rule: "hat",
  ring: false,
  levelBox: false,
  levelConfirmed: true,
  attBox: false,
  bossBox: false,
  modes: [0, 0, 0, 0, 0, 0, 0],
  spares: false,
  saved: { have: false, stars: 0, flames: {}, potential: null },
  lines: { lines: 0, prime: 0 },
  doublePrime: false,
  flameScore: 0,
  flameBest: 239.93,
  ...o,
});
