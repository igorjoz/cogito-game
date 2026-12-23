import { test, expect } from "@playwright/test";
test("budget and grant at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  for (const n of [
    "Nowa gra",
    "Dalej",
    "Rozpocznij mecz",
    "Rozpocznij turę",
    "Gospodarka",
  ])
    await click(n);
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: /A1 • Kryształ/ }).click();
  await panel.getByRole("button", { name: /C1 • Próbka/ }).click();
  await click("+3 PW teraz");
  await panel.getByRole("button", { name: /Zbuduj laboratorium/ }).click();
  await expect(panel.getByText("+5 PW na turę")).toBeVisible();
  await expect(panel.getByText(/Kryształy × 0/)).toBeVisible();
  expect(
    await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThan(3);
});
