import { Page, expect, request } from "@playwright/test";

export const API = "http://localhost:3000";
export const ADMIN = { email: "admin@example.com", password: "Admin@12345" };
export const DEMO_USER = { email: "user@example.com", password: "User@12345" };

export async function loginUI(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("jane@example.com").fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10_000 });
}

export async function logoutUI(page: Page) {
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

// Direct API helper used for setup/teardown and assertion only.
export async function apiLogin(email: string, password: string) {
  const ctx = await request.newContext({ baseURL: API });
  const res = await ctx.post("/auth/login", { data: { email, password } });
  if (!res.ok()) throw new Error(`Login failed: ${res.status()} ${await res.text()}`);
  const body = await res.json();
  await ctx.dispose();
  return body as {
    accessToken: string;
    refreshToken: string;
    user: { id: number; email: string; role: string };
  };
}

export function unique(label = "tester") {
  return `${label}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}
