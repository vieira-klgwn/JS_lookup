import { test, expect } from "@playwright/test";
import { ADMIN, DEMO_USER, loginUI } from "./helpers";

test.describe("Admin: full CRUD on /products", () => {
  test("create, search, edit, delete a product", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await page.getByRole("link", { name: /Products/ }).first().click();
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();

    // CREATE
    await page.getByRole("button", { name: /New product/i }).click();
    const inputs = page.locator("input.input, input").locator('visible=true');
    const name = `LaptopE2E_${Date.now()}`;
    await page.locator('input').nth(2).fill(name);           // name (after search inputs)
    // Use better selectors: target by label text via the modal scoped
    await page.locator('label:has-text("Name") input').fill(name);
    await page.locator('label:has-text("Description") input').fill("Test desc");
    await page.locator('label:has-text("Price") input').fill("4999");
    await page.locator('label:has-text("Quantity") input').fill("3");
    await page.getByRole("button", { name: "Save" }).click();

    // SEARCH
    await page.getByPlaceholder("Search...").fill(name);
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText(name)).toBeVisible();

    // EDIT (open Edit on first row)
    await page.getByRole("button", { name: /^Edit$/ }).first().click();
    await page.locator('label:has-text("Price") input').fill("5999");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("5,999")).toBeVisible();

    // DELETE (confirm dialog)
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /^Delete$/ }).first().click();
    await expect(page.getByText(name)).toHaveCount(0);
  });
});

test.describe("User: cannot see admin actions on /products", () => {
  test("USER role hides New / Edit / Delete on products", async ({ page }) => {
    await loginUI(page, DEMO_USER.email, DEMO_USER.password);
    await page.getByRole("link", { name: /Products/ }).first().click();
    await expect(page.getByRole("button", { name: /New product/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Edit$/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Delete$/ })).toHaveCount(0);
  });
});

test.describe("User: visiting /dashboard/users (admin only) redirects", () => {
  test("regular user is bounced away from Users page", async ({ page }) => {
    await loginUI(page, DEMO_USER.email, DEMO_USER.password);
    await page.goto("/dashboard/users");
    // The page client-side guard sends them back to /dashboard
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10_000 });
  });
});
