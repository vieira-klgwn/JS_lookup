import { test, expect, request } from "@playwright/test";
import { ADMIN, API, apiLogin } from "./helpers";

// ============================================================================
// Auth EDGE CASES — invalid login, expired token, refresh, forbidden routes,
// logout cleanup.
// ============================================================================

test.describe("API: refresh & invalid credentials", () => {
  test("login returns access + refresh tokens", async () => {
    const session = await apiLogin(ADMIN.email, ADMIN.password);
    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
    expect(session.user.role).toBe("ADMIN");
  });

  test("wrong password returns 401", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.post("/auth/login", {
      data: { email: ADMIN.email, password: "wrong-password" },
    });
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });

  test("refresh issues a new pair of tokens AND rotates the old refresh token", async () => {
    const session = await apiLogin(ADMIN.email, ADMIN.password);

    // 1) Refresh succeeds with the original refresh token
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.refreshToken}` },
    });
    const res = await ctx.post("/auth/refresh");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.accessToken).toBeTruthy();
    expect(body.refreshToken).toBeTruthy();
    await ctx.dispose();

    // 2) ROTATION: the OLD refresh token is no longer valid because the DB
    //    only stores the latest refresh hash. Re-using it must be rejected.
    const ctxOld = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.refreshToken}` },
    });
    const replay = await ctxOld.post("/auth/refresh");
    expect(replay.status()).toBe(403);
    await ctxOld.dispose();

    // 3) The NEW refresh token still works
    const ctxNew = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${body.refreshToken}` },
    });
    const second = await ctxNew.post("/auth/refresh");
    expect(second.ok()).toBeTruthy();
    await ctxNew.dispose();
  });

  test("using ACCESS token on /auth/refresh is rejected", async () => {
    const session = await apiLogin(ADMIN.email, ADMIN.password);
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` },
    });
    const res = await ctx.post("/auth/refresh");
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });

  test("after /auth/logout the old refresh token can no longer refresh", async () => {
    const session = await apiLogin(ADMIN.email, ADMIN.password);
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` },
    });
    const logout = await ctx.post("/auth/logout");
    expect(logout.ok()).toBeTruthy();
    await ctx.dispose();

    const ctx2 = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.refreshToken}` },
    });
    const res = await ctx2.post("/auth/refresh");
    expect(res.status()).toBe(403);
    await ctx2.dispose();
  });

  test("no token on /products → 401", async () => {
    const ctx = await request.newContext({ baseURL: API });
    const res = await ctx.get("/products");
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });

  test("USER cannot delete a product (RolesGuard blocks)", async () => {
    const session = await apiLogin("user@example.com", "User@12345");
    const ctx = await request.newContext({
      baseURL: API,
      extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` },
    });
    // Try to delete an existing product
    const list = await ctx.get("/products");
    const data = await list.json();
    if (data.data.length === 0) {
      // Create a product as admin so we have something to fail-delete
      const admin = await apiLogin(ADMIN.email, ADMIN.password);
      const adminCtx = await request.newContext({
        baseURL: API,
        extraHTTPHeaders: { Authorization: `Bearer ${admin.accessToken}` },
      });
      await adminCtx.post("/products", {
        data: { name: "RolesBlock", price: 1, quantity: 1 },
      });
      await adminCtx.dispose();
    }
    const list2 = await (
      await request.newContext({
        baseURL: API,
        extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` },
      })
    ).get("/products");
    const data2 = await list2.json();
    const first = data2.data[0];

    const res = await ctx.delete(`/products/${first.id}`);
    expect(res.status()).toBe(403);
    await ctx.dispose();
  });
});

test.describe("Forgot / reset password (DB-driven)", () => {
  test("forgot returns generic message and reset works with the token", async () => {
    // 1) Ask for reset
    const ctx = await request.newContext({ baseURL: API });
    const forgot = await ctx.post("/auth/forgot-password", {
      data: { email: ADMIN.email },
    });
    expect(forgot.ok()).toBeTruthy();
    const fbody = await forgot.json();
    expect(fbody.message).toMatch(/If that email exists/);

    // 2) Fetch the reset token from the DB via Prisma
    //    We do this via a tiny POST to a helper endpoint — but the project
    //    has none. So we use psql directly through Node's child_process.
    const { execSync } = await import("node:child_process");
    const token = execSync(
      `PGPASSWORD=klgwn psql -h localhost -U postgres -d exam_template -t -c "SELECT \\"resetToken\\" FROM \\"User\\" WHERE email='${ADMIN.email}';"`,
      { encoding: "utf-8" },
    ).trim();
    expect(token.length).toBeGreaterThan(20);

    // 3) Reset password to the same value so other tests aren't affected
    const reset = await ctx.post("/auth/reset-password", {
      data: { token, newPassword: ADMIN.password },
    });
    expect(reset.ok()).toBeTruthy();

    // 4) The token must NOT be reusable
    const replay = await ctx.post("/auth/reset-password", {
      data: { token, newPassword: ADMIN.password },
    });
    expect(replay.status()).toBe(400);

    // 5) Login still works with the same password
    const verify = await apiLogin(ADMIN.email, ADMIN.password);
    expect(verify.accessToken).toBeTruthy();
    await ctx.dispose();
  });
});
