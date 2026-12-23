import { test, expect } from "@playwright/test";
test("capture the observatory from a new game", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Nowa gra");
  await click("Dalej");
  await click("Rozpocznij mecz");
  for (let turn = 0; turn < 6; turn++) {
    await click("Rozpocznij turę");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(300);
    if (turn === 0 || turn === 2) {
      const box = (await canvas.boundingBox())!;
      const z = Math.max(
        Math.min(box.width / 1140, box.height / 640),
        Math.min(box.width / 360, box.height / 460),
      );
      const dy = Math.max(0, 325 * z - box.height / 2);
      for (const y of turn === 0 ? [-200, -100] : [-100, 0]) {
        await canvas.click({
          position: {
            x: box.width / 2,
            y: box.height / 2 + Math.min(200 * z, dy) + y * z,
          },
        });
      }
      await expect(page.getByText(/Po ruchu/)).toBeVisible();
    }
    await click("Zakończ turę");
    await click("Potwierdź");
  }
  await expect(page.getByText("Zdobycie Obserwatorium")).toBeVisible();
  await click("Rewanż");
  await expect(page.getByText("Runda 1 z 12")).toBeVisible();
});
for (const mobile of [true, false]) {
  test(mobile ? "touch" : "desktop", async ({ browser }) => {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 360, height: 800 }
        : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = async (name: string) => {
      const b = page.getByRole("button", { name, exact: true });
      if (mobile) await b.tap();
      else await b.click();
    };
    await page.goto("/");
    await click("Nowa gra");
    await click("Dalej");
    await click("Rozpocznij mecz");
    await click("Rozpocznij turę");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(300);
    const box = (await canvas.boundingBox())!;
    const z = Math.max(
      Math.min(box.width / 1140, box.height / 640),
      Math.min(box.width / 360, box.height / 460),
    );
    const dy = Math.max(0, 325 * z - box.height / 2);
    const touch = async (y: number) => {
      const position = {
        x: box.width / 2,
        y: box.height / 2 + Math.min(200 * z, dy) + y * z,
      };
      if (mobile) await canvas.tap({ position });
      else await canvas.click({ position });
    };
    await touch(-200);
    await expect(page.getByText(/Badacz •/)).toBeVisible();
    await touch(-150);
    await expect(page.getByText(/Po ruchu/)).toBeVisible();
    await click("Akademie");
    await page.getByText(/Poziom 1 • Rekrutuj/).click();
    await page.getByRole("button", { name: /Zwiadowca/ }).click();
    await click("Zakończ turę");
    await click("Potwierdź");
    await expect(canvas).toHaveCount(0);
    await page.reload();
    await click("Kontynuuj");
    await expect(page.getByText("Przekaż urządzenie")).toBeVisible();
    await click("Rozpocznij turę");
    await click("Badania");
    await page.getByRole("button", { name: /Eksploracja I Geodezja/ }).click();
    await expect(
      page.getByText("Odkrycia 1/16", { exact: false }),
    ).toBeVisible();
    await click("Zamknij");
    await page.evaluate(() => {
      const key = "cogito-v1";
      const s = JSON.parse(localStorage.getItem(key)!);
      s.turn = 23;
      localStorage.setItem(key, JSON.stringify(s));
    });
    await page.reload();
    await click("Kontynuuj");
    await click("Rozpocznij turę");
    await click("Zakończ turę");
    await click("Potwierdź");
    await expect(page.getByText(/Wygrywają/)).toBeVisible();
    expect(errors).toEqual([]);
    await page.close();
  });
}
