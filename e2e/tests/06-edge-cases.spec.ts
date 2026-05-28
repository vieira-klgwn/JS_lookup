import { test, expect, request } from "@playwright/test";
import { ADMIN, API, apiLogin, DEMO_USER, loginUI } from "./helpers";

// ============================================================================
// Deeper edge cases. These were missing before — adding now for higher
// QA confidence the way an examiner would test.
// ============================================================================

test.describe("UI auto-refresh on expired access token", () => {
  test("frontend silently refreshes when access token is gone but refresh token is valid", async ({ page, context }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);

    // Simulate an expired/missing access token by deleting it from localStorage
    // (the refresh token stays). The next API call from the dashboard should
    // then receive a 401, trigger /auth/refresh in the interceptor, and the
    // page should keep working without redirect to /login.
    await page.evaluate(() => localStorage.removeItem("accessToken"));

    await page.getByRole("link", { name: /Products/ }).first().click();
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible({ timeout: 15_000 });
    // Still authenticated:
    await expect(page).toHaveURL(/\/dashboard\/products/);
    // New access token was written to storage by the interceptor:
    const newToken = await page.evaluate(() => localStorage.getItem("accessToken"));
    expect(newToken && newToken.length > 50).toBeTruthy();
  });
});

test.describe("Validation pipe rejects bad input", () => {
  test("register with too-short password is rejected with 400 + clear message", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.post("/auth/register", {
      data: {
        email: "v_" + Date.now() + "@example.com",
        firstName: "V",
        lastName: "P",
        password: "abc", // < 6 chars
      },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    const msg = Array.isArray(body.message) ? body.message.join(",") : body.message;
    expect(msg).toMatch(/Password/i);
    await ctx.dispose();
  });

  test("register with non-email field is rejected", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.post("/auth/register", {
      data: {
        email: "not-an-email",
        firstName: "V",
        lastName: "P",
        password: "abcdef",
      },
    });
    expect(res.status()).toBe(400);
    await ctx.dispose();
  });

  test("register with extra field is whitelisted out (forbidNonWhitelisted)", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.post("/auth/register", {
      data: {
        email: "w_" + Date.now() + "@example.com",
        firstName: "V",
        lastName: "P",
        password: "abcdef",
        role: "ADMIN", // attacker tries to self-promote
      },
    });
    expect(res.status()).toBe(400); // forbidNonWhitelisted rejects unknown fields
    await ctx.dispose();
  });
});

test.describe("Pagination + search work on /products", () => {
  test("pagination meta is consistent and search narrows results", async () => {
    const admin = await apiLogin(ADMIN.email, ADMIN.password);
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${admin.accessToken}` },
    });

    // Seed at least 15 products so pagination is meaningful.
    for (let i = 0; i < 15; i++) {
      await ctx.post("/products", {
        data: { name: `PageTestX${i}`, price: 10 + i, quantity: i },
      });
    }
    const page1 = await ctx.get("/products?page=1&limit=10");
    const page1json = await page1.json();
    expect(page1json.data.length).toBe(10);
    expect(page1json.meta.totalPages).toBeGreaterThanOrEqual(2);

    const page2 = await ctx.get("/products?page=2&limit=10");
    const page2json = await page2.json();
    expect(page2json.data.length).toBeGreaterThan(0);
    // No overlap between page 1 and page 2:
    const ids1 = new Set(page1json.data.map((p: any) => p.id));
    const ids2 = new Set(page2json.data.map((p: any) => p.id));
    for (const id of ids2) expect(ids1.has(id)).toBe(false);

    // Search narrows:
    const search = await ctx.get("/products?search=PageTestX5");
    const sjson = await search.json();
    expect(sjson.data.length).toBeGreaterThan(0);
    expect(sjson.data.every((p: any) => p.name.includes("PageTestX5"))).toBe(true);

    // CLEANUP
    const all = await ctx.get("/products?limit=100");
    const alljson = await all.json();
    for (const p of alljson.data) {
      if (p.name.startsWith("PageTestX")) {
        await ctx.delete(`/products/${p.id}`);
      }
    }
    await ctx.dispose();
  });
});

test.describe("Multi-user isolation on /posts", () => {
  test("a USER cannot edit another USER's post (403); ADMIN can", async () => {
    // USER creates a post
    const user = await apiLogin(DEMO_USER.email, DEMO_USER.password);
    const userCtx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${user.accessToken}` },
    });
    const create = await userCtx.post("/posts", {
      data: { title: `MyOwn_${Date.now()}`, content: "hello", amount: 50 },
    });
    expect(create.ok()).toBeTruthy();
    const post = await create.json();

    // Register a SECOND user and try to edit that post
    const ctx = await request.newContext({ baseURL: API });
    const email = `intruder_${Date.now()}@example.com`;
    const reg = await ctx.post("/auth/register", {
      data: { email, firstName: "In", lastName: "Truder", password: "abcdef" },
    });
    const intruder = await reg.json();
    await ctx.dispose();

    const intruderCtx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${intruder.accessToken}` },
    });
    const intruderEdit = await intruderCtx.put(`/posts/${post.id}`, {
      data: { title: "HACKED" },
    });
    expect(intruderEdit.status()).toBe(403);
    await intruderCtx.dispose();

    // ADMIN CAN edit it
    const admin = await apiLogin(ADMIN.email, ADMIN.password);
    const adminCtx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${admin.accessToken}` },
    });
    const adminEdit = await adminCtx.put(`/posts/${post.id}`, {
      data: { title: "Admin-Edited" },
    });
    expect(adminEdit.ok()).toBeTruthy();

    // Cleanup
    await adminCtx.delete(`/posts/${post.id}`);
    await userCtx.dispose();
    await adminCtx.dispose();
  });
});

test.describe("UI: full logout cleanup", () => {
  test("after logout the access token is gone and refresh token is gone from storage", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    const before = await page.evaluate(() => ({
      a: localStorage.getItem("accessToken"),
      r: localStorage.getItem("refreshToken"),
    }));
    expect(before.a && before.r).toBeTruthy();

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);

    const after = await page.evaluate(() => ({
      a: localStorage.getItem("accessToken"),
      r: localStorage.getItem("refreshToken"),
    }));
    expect(after.a).toBeNull();
    expect(after.r).toBeNull();
  });

  test("attempting /dashboard after logout bounces to login", async ({ page }) => {
    await loginUI(page, ADMIN.email, ADMIN.password);
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard/products");
    await expect(page).toHaveURL(/\/login$/);
  });
});
