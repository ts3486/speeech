import { test, expect } from "@playwright/test";

test("user can start a session and view practice screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your AI speaking coach" })).toBeVisible();

  const startButton = page.getByRole("button", { name: "Start practice" });
  await expect(startButton).toBeEnabled();
  await startButton.click();

  await expect(page).toHaveURL(/practice/);
  await expect(page.getByRole("heading", { name: "Practice session" })).toBeVisible();
  await expect(page.getByText("Live coaching channel")).toBeVisible();

  await page.getByRole("link", { name: "History" }).click();
  await expect(page).toHaveURL(/history/);
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
});
