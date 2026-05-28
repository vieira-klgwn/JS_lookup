import { test, expect, request } from "@playwright/test";
import { ADMIN, API, DEMO_USER, loginUI, unique } from "./helpers";

test.describe("Smoke", () => {
  test("frontend root redirects to /login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("backend health endpoint", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.get("/");
    expect(res.ok()).toBeTruthy();
    expect(await res.text()).toContain("API is running");
    await ctx.dispose();
  });

  test("swagger docs are exposed", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.get("/api/docs");
    expect(res.ok()).toBeTruthy();
    expect(await res.text()).toContain("Swagger");
    await ctx.dispose();
  });
});

test.describe("Auth — login UI", () => {
  test("invalid login shows a friendly error and stays on /login", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("jane@example.com").fill("nope@example.com");
    await page.locator('input[type="password"]').fill("wrongpass");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator('text=/Invalid|Unauthorized|email/i').first()).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("admin can log in and see admin-only sidebar entry", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await expect(page.getByText("ADMIN", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Users/ })).toBeVisible();
  });

  test("demo user can log in and CANNOT see the admin Users link", async ({ page }) => {
    await loginUI(page, DEMO_USER.email, DEMO_USER.password);
    await expect(page.getByText("USER", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Users$/ })).toHaveCount(0);
  });
});

test.describe("Auth — registration", () => {
  const email = `new_${unique()}@example.com`;
  const password = "Newp@ss123";

  test("new user can register, lands on /dashboard, then logs out", async ({ page }) => {
    await page.goto("/register");
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input').filter({ hasText: "" }).nth(0).fill("Newby");        // first name
    // Use stable label-based filling
    const fields = page.locator("input");
    await fields.nth(0).fill("Newby");      // First name
    await fields.nth(1).fill("Tester");     // Last name
    await fields.nth(2).fill(email);        // Email
    await fields.nth(3).fill("");           // Phone
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole("button", { name: /Create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
    await expect(page.getByText("USER", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("registration shows error on duplicate email", async ({ page }) => {
    await page.goto("/register");
    const fields = page.locator("input");
    await fields.nth(0).fill("Dup");
    await fields.nth(1).fill("Licate");
    await fields.nth(2).fill(ADMIN.email); // already exists
    await fields.nth(3).fill("");
    await page.locator('input[type="password"]').fill("Abc12345");
    await page.getByRole("button", { name: /Create account/i }).click();
    await expect(page.locator('text=/already in use|Conflict/i').first()).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });
});

test.describe("Protected routes (client-side guard)", () => {
  test("unauthenticated visit to /dashboard bounces to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/, { timeout: 10_000 });
  });
});
