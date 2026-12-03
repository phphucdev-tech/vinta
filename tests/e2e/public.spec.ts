import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home renders in Vietnamese and switches to English", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.locator("h1")).toBeVisible();

    const switcher = page.getByRole("group", { name: "Ngôn ngữ" }).first();
    await switcher.getByRole("link", { name: "EN" }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("group", { name: "Language" }).first().getByRole("link", { name: "VI" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });

  test("language switch keeps the current page", async ({ page }) => {
    await page.goto("/services");
    await page.getByRole("group", { name: "Ngôn ngữ" }).first().getByRole("link", { name: "EN" }).click();
    await expect(page).toHaveURL(/\/en\/services$/);
  });

  test("core pages respond and have a single h1", async ({ page }) => {
    for (const path of ["/services", "/pricing", "/process", "/projects", "/about", "/blog", "/faq", "/contact", "/order-lookup"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("h1"), path).toHaveCount(1);
    }
  });

  test("unknown routes return 404", async ({ page }) => {
    const response = await page.goto("/khong-ton-tai");
    expect(response?.status()).toBe(404);
  });

  test("VinTAI opens, answers suggestions and offers Zalo when no AI provider is configured", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Hỏi VinTAI" }).click();
    const panel = page.getByRole("dialog", { name: "VinTAI" });
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "Làm website bán hàng giá bao nhiêu?" }).click();
    await expect(panel.getByText("Làm website bán hàng giá bao nhiêu?").last()).toBeVisible();
    // The e2e server runs without GROQ/Cloudflare keys, so the route answers 503 and the widget falls back.
    await expect(panel.getByText(/VinTAI đang bận/)).toBeVisible();
    await expect(panel.getByRole("link", { name: "Nhắn Zalo cho VINTA" })).toHaveAttribute("href", /zalo\.me/);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("admin redirects anonymous visitors to login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin|\/login\?next=\/admin/);
  });
});
