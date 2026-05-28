import { test, expect } from "@playwright/test";
import { ADMIN, loginUI } from "./helpers";

test.describe("Admin: full CRUD on /dashboard/posts (1:N + N:M)", () => {
  test("create a post with categories, edit, delete, download ticket", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);

    // Make sure categories exist (seed already inserts 4)
    await page.getByRole("link", { name: /Categories/ }).first().click();
    await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
    await expect(page.getByText("News")).toBeVisible();

    // Now go to Posts
    await page.getByRole("link", { name: /Posts/ }).first().click();
    await expect(page.getByRole("heading", { name: "Posts" })).toBeVisible();

    // CREATE
    await page.getByRole("button", { name: /New post/i }).click();
    const title = `PostE2E_${Date.now()}`;
    await page.locator('label:has-text("Title") input').fill(title);
    await page.locator('label:has-text("Content") textarea').fill("This is content");
    await page.locator('label:has-text("Amount") input').fill("1500");
    // pick first category
    await page.locator('label:has-text("Categories") select').selectOption({ index: 0 });
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(title)).toBeVisible({ timeout: 10_000 });

    // EDIT amount
    const row = page.locator("tr", { hasText: title });
    await row.getByRole("button", { name: "Edit" }).click();
    await page.locator('label:has-text("Amount") input').fill("2000");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("tr", { hasText: title }).getByText("2,000")).toBeVisible();

    // PDF DOWNLOAD
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("tr", { hasText: title }).getByRole("button", { name: "PDF" }).click(),
    ]);
    expect(download.suggestedFilename()).toContain("ticket-");

    // DELETE
    page.once("dialog", (d) => d.accept());
    await page.locator("tr", { hasText: title }).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(title)).toHaveCount(0);
  });
});

test.describe("Admin: users management", () => {
  test("admin can create a new user with USER role, then delete them", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await page.getByRole("link", { name: /Users/ }).first().click();
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();

    const email = `adm_${Date.now()}@example.com`;

    await page.getByRole("button", { name: /New user/i }).click();
    await page.locator('label:has-text("First name") input').fill("Created");
    await page.locator('label:has-text("Last name") input').fill("ByAdmin");
    await page.locator('label:has-text("Email") input').fill(email);
    await page.locator('label:has-text("Phone (optional)") input').fill("");
    await page.locator('label:has-text("Password") input').fill("ChangeMe1!");
    await page.locator('label:has-text("Role") select').selectOption("USER");
    await page.getByRole("button", { name: "Save" }).click();

    // SEARCH and verify
    await page.getByPlaceholder(/Search/).fill(email);
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText(email)).toBeVisible();

    // DELETE
    page.once("dialog", (d) => d.accept());
    await page.locator("tr", { hasText: email }).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(email)).toHaveCount(0);
  });
});
