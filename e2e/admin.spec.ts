import { expect, test } from "@playwright/test";

test("the company dashboard is closed to anyone who isn't signed in as staff", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/distributors", "/admin/payments", "/admin/leads", "/admin/deliverables"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  expect((await request.get("/admin/payments/export")).status()).toBe(401);
  // Kept out of search results.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("asking for a sign-in link gives the same answer for any email", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Work email").fill("someone@example.com");
  await page.getByRole("button", { name: /Email me a sign-in link/ }).click();
  await expect(page.getByRole("status")).toContainText("If that email is on the team list");
});

test("a made-up sign-in link is refused", async ({ page }) => {
  await page.goto("/admin/auth?token=not-a-real-token");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/login\?expired=1$/);
  await expect(page.getByText("That link has expired or was already used.")).toBeVisible();
});
