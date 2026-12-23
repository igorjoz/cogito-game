import { test, expect } from "@playwright/test";
test("play across independent browsers, keep a separate room session", async ({
  browser,
}) => {
  const p = await browser.newPage(),
    q = await browser.newPage();
  for (const x of [p, q]) {
    await x.goto("/");
    await x.getByRole("button", { name: "Gra online" }).click();
  }
  await p.getByRole("button", { name: "Utwórz pokój" }).click();
  const code = await p.locator(".roomCode").innerText({ timeout: 8000 });
  await q.getByLabel("Kod pokoju").fill(code);
  await q.getByRole("button", { name: /Astronomowie/ }).click();
  await q.getByRole("button", { name: "Dołącz" }).click();
  await expect(q.getByText("Tura rywala")).toBeVisible();
  // The waiting player watches their own side of the board.
  await expect(q.locator("canvas")).toBeVisible({ timeout: 12000 });
  await expect(p.locator("canvas")).toBeVisible({ timeout: 12000 });
  await p.getByRole("button", { name: "Gospodarka" }).click();
  await p.getByRole("button", { name: /A1 • Kryształ/ }).click();
  await expect(p.getByText("Kryształy × 1")).toBeVisible();
  await p.getByTitle("Zamknij").click();
  await p.getByText("Zakończ turę").click();
  await p.getByText("Potwierdź").click();
  await expect(q.getByText("Zakończ turę")).toBeVisible({ timeout: 12000 });
  await expect(p.getByText("Tura rywala")).toBeVisible();
  await expect(p.locator("canvas")).toBeVisible();
  await q.reload();
  await q.getByText("Gra online").click();
  await q.getByText(/Wznów pokój/).click();
  await expect(q.locator("canvas")).toBeVisible();
  // The host gives up while waiting; both see the result.
  await p.getByRole("button", { name: "Poddaj się" }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Poddaj się" })
    .click();
  await expect(p.getByText("Matematycy poddają mecz")).toBeVisible();
  await expect(q.getByText(/Wygrywają Astronomowie/)).toBeVisible({
    timeout: 12000,
  });
  await p.close();
  await q.close();
});
test("random map against computer", async ({ page }) => {
  await page.goto("/");
  for (const name of [
    "Nowa gra",
    "Komputer",
    "Mapa klasyczna",
    "Dalej",
    "Rozpocznij mecz",
    "Zakończ turę",
    "Potwierdź",
    "Graj dalej",
  ])
    await page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  const s = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("cogito-v1")!),
  );
  expect(s.seed).toBeGreaterThan(0);
  expect(s.turn).toBe(2);
  expect(s.units.some((u: any) => u.p === 1 && u.i !== 108)).toBe(true);
});
