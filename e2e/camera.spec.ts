import { test, expect } from "@playwright/test";

test("turn the map, navigate by keyboard, attack and hand off", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("Nowa gra");
  await click("Dalej");
  await click("Rozpocznij mecz");
  await page.evaluate(() => {
    const key = "cogito-v1";
    const s = JSON.parse(localStorage.getItem(key)!);
    s.units[1].i = 24;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.reload();
  await click("Kontynuuj");
  await click("Rozpocznij turę");
  await expect(page.locator(".health")).toHaveCount(2);
  await click("Cała mapa");
  await click("Przybliż");
  await click("Obróć mapę");
  await page.keyboard.press("n");
  const target = page.locator(".attack");
  await expect(target).toBeVisible();
  await page.waitForTimeout(800);
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator("progress")).toHaveCount(2);
  await click("Atakuj");
  await expect(page.locator(".health").filter({ hasText: "6 ♥" })).toHaveCount(
    1,
  );
  await expect(page.locator(".health").filter({ hasText: "8 ♥" })).toHaveCount(
    1,
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".info")).toHaveCount(0);
  await click("Zakończ turę");
  await click("Potwierdź");
  await expect(page.locator(".pin")).toHaveCount(0);
  expect(errors).toEqual([]);
});
