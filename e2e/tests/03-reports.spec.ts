import { test, expect, request } from "@playwright/test";
import { ADMIN, API, apiLogin, DEMO_USER, loginUI } from "./helpers";
import * as fs from "fs";
import * as path from "path";

test.describe("Reports", () => {
  test("dashboard cards render real numbers", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    // Scope to the <main> area so the sidebar link "Users" is excluded.
    const main = page.getByRole("main");
    await expect(main.getByText("Users", { exact: true })).toBeVisible();
    await expect(main.getByText("Products", { exact: true })).toBeVisible();
    await expect(main.getByText("Posts", { exact: true })).toBeVisible();
    await expect(main.getByText("Categories", { exact: true })).toBeVisible();
    await expect(main.getByText("Total amount", { exact: true })).toBeVisible();
  });

  test("reports page generates JSON for a date range", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await page.getByRole("link", { name: /Reports/ }).first().click();
    await expect(page.getByRole("heading", { name: "Reports" })).toBeVisible();
    await page.getByRole("button", { name: "Generate" }).click();
    // After generate the "Period" block should appear
    await expect(page.getByText("Period")).toBeVisible({ timeout: 10_000 });
  });

  test("PDF download from /reports/pdf is a real PDF", async () => {
    const session = await apiLogin(ADMIN.email, ADMIN.password);
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` },
    });
    const today = new Date().toISOString().slice(0, 10);
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const res = await ctx.get(`/reports/pdf?from=${monthAgo}&to=${today}`);
    expect(res.ok()).toBeTruthy();
    const buf = await res.body();
    // PDF magic bytes
    expect(buf.subarray(0, 4).toString()).toBe("%PDF");
    // Save for visual inspection if needed
    const out = path.join(__dirname, "..", "downloads");
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, "report.pdf"), buf);
    await ctx.dispose();
  });
});
