import { test, expect } from "@playwright/test";
import { createGame } from "../src/engine";
for (const skip of [true, false]) {
  test(
    "visible bot attack " + (skip ? "skipped" : "played back"),
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const s = createGame({ first: 0, second: 3, bot: true });
      s.units[1].i = 24;
      s.units[1].t = 6;
      s.units[1].h = 8;
      s.players[1].pw = 0;
      s.turn = 6;
      await page.goto("/");
      await page.evaluate(
        (s) => localStorage.setItem("cogito-v1", JSON.stringify(s)),
        s,
      );
      await page.reload();
      const click = async (name: string) =>
        page.getByRole("button", { name, exact: true }).click();
      await click("Kontynuuj");
      await expect(page.locator(".health")).toHaveCount(2);
      await page.keyboard.press("t");
      await expect(page.locator(".threat.danger")).toHaveCount(1);
      await page.keyboard.press("h");
      await page.keyboard.press("m");
      await page.keyboard.press("m");
      await expect(page.locator(".mini polygon")).toHaveAttribute(
        "points",
        /.+,/,
      );
      await click("Zakończ turę");
      await click("Potwierdź");
      await expect(page.locator(".playback")).toBeVisible();
      const save = () =>
        page.evaluate(() => localStorage.getItem("cogito-v1")!);
      const initial = await save();
      expect(JSON.parse(initial).turn).toBe(8);
      if (skip) await page.keyboard.press("Space");
      else await page.locator(".playback button").first().click();
      await click("Graj dalej");
      await expect(page.locator(".playback")).toHaveCount(0);
      expect(await save()).toBe(initial);
      await page.reload();
      await click("Kontynuuj");
      await expect(page.locator(".health").first()).toHaveText(
        JSON.parse(initial).units[0].h + " ♥",
      );
      expect(errors).toEqual([]);
    },
  );
}
test("mobile settings survive reload and minimap supports touch", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    hasTouch: true,
  });
  await page.goto("/");
  await page.getByTitle("Ustawienia").tap();
  await page.getByLabel("Animacje mapy").uncheck();
  await page.getByLabel("Jakość grafiki").selectOption("0");
  await page.reload();
  await page.getByTitle("Ustawienia").tap();
  await expect(page.getByLabel("Animacje mapy")).not.toBeChecked();
  await expect(page.getByLabel("Jakość grafiki")).toHaveValue("0");
  await page.getByTitle("Zamknij").tap();
  for (const name of [
    "Nowa gra",
    "Komputer",
    "Dalej",
    "Rozpocznij mecz",
    "Minimapa (M)",
  ])
    await page.getByRole("button", { name, exact: true }).tap();
  const outline = page.locator(".mini polygon");
  const old = await outline.getAttribute("points");
  await page.locator(".mini").tap({ position: { x: 90, y: 90 } });
  await expect(outline).not.toHaveAttribute("points", old!);
  await page.close();
});
