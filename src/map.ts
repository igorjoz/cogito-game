import { terrain } from "./data";
// Keep paired deposits and starting towns, shuffle natural terrain in opposite pairs.
// The two diagonals and routes between academies stay traversable without research.
export function generateMap(seed: number) {
  if (seed === 0) return terrain;
  const map = [...terrain],
    slots: number[] = [];
  let x = seed >>> 0;
  function random() {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  }
  for (let i = 0; i < 60; i++) {
    if (map[i] === "*" || [12, 16, 56].includes(i)) continue;
    const row = Math.floor(i / 11),
      col = i % 11;
    map[i] = map[120 - i] = ".";
    if (
      row !== col &&
      row + col !== 10 &&
      ![1, 5, 9].includes(col) &&
      ![1, 5, 9].includes(row)
    )
      slots.push(i);
  }
  for (const t of "wwwmmmmffffffffff") {
    const i = slots.splice(Math.floor(random() * slots.length), 1)[0];
    map[i] = map[120 - i] = t;
  }
  return map.join("");
}
