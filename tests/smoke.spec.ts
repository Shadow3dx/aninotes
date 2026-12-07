import { test, expect } from "@playwright/test";

test.describe("Public routes", () => {
  for (const path of ["/", "/search", "/tags", "/stats", "/members", "/login", "/register"]) {
    test(`renders ${path}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(400);
      await expect(page.locator("body")).toBeVisible();
    });
  }
});

test.describe("Protected route redirects", () => {
  for (const path of ["/admin", "/my-list", "/messages"]) {
    test(`redirects unauthenticated ${path} to /login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }
});

test.describe("API security", () => {
  test("/api/search does not expose passwordHash or email", async ({ request }) => {
    const response = await request.get("/api/search?q=a");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    for (const post of body) {
      if (post.author) {
        expect(post.author).not.toHaveProperty("passwordHash");
        expect(post.author).not.toHaveProperty("email");
      }
    }
  });
});
