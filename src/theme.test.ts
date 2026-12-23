import { expect, test } from "vitest";
import { factions as peoples } from "./data";
import { actions, factions, ui } from "./theme";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function checkContrast(light: string, dark: string) {
  const ratio = (luminance(light) + 0.05) / (luminance(dark) + 0.05);
  expect(ratio, `${light} / ${dark}`).toBeGreaterThanOrEqual(4.5);
}

test("faction labels stay readable on normal and selected cards", () => {
  expect(peoples.map((f) => f[2])).toEqual(factions.map((f) => f.ui));
  for (const faction of factions) {
    checkContrast(ui.vanilla, faction.ui);
    checkContrast(ui.mint, faction.ui);
  }
});

test("panel text and action labels retain sufficient contrast", () => {
  for (const surface of [
    ui.parchment, ui.mint, actions.available, actions.disabled, actions.completed,
  ]) {
    checkContrast(surface, ui.ink);
    checkContrast(surface, ui.slate);
  }
  for (const fill of [ui.teal, ui.danger, actions.attack, actions.heal, actions.loss]) {
    checkContrast(ui.vanilla, fill);
  }
});
