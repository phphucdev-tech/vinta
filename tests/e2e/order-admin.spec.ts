import { expect, test, type Page } from "@playwright/test";
import { E2E_ADMIN } from "./constants";

const CUSTOMER = { name: "Khách E2E", phone: "0912000111", email: "khach.e2e@vinta.test" };

async function fillContact(page: Page): Promise<void> {
  await page.getByLabel("Họ tên").fill(CUSTOMER.name);
  await page.getByLabel("Số điện thoại").fill(CUSTOMER.phone);
  await page.getByLabel("Email", { exact: true }).fill(CUSTOMER.email);
  await page.getByRole("checkbox", { name: /Tôi đồng ý/ }).check();
}

async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/login?next=/admin");
  await page.getByLabel("Email").fill(E2E_ADMIN.email);
  await page.getByLabel("Mật khẩu").fill(E2E_ADMIN.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  // Match the pathname: "/login?next=/admin" also ends with "/admin".
  await page.waitForURL((url) => url.pathname === "/admin");
}

async function openAdminOrder(page: Page, code: string): Promise<void> {
  await page.goto(`/admin/orders?q=${code}`);
  await page.getByRole("link", { name: code }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Đơn ${code}`);
}

test.describe.serial("order, mock payment and admin", () => {
  let paidCode = "";
  let quoteCode = "";

  test("customer orders a website and pays the deposit through mock PayOS", async ({ page }) => {
    await page.goto("/order/website");
    await page.getByRole("radio").first().check();
    await fillContact(page);
    await page.getByRole("button", { name: /Đặt và cọc/ }).click();

    await expect(page).toHaveURL(/\/payos-mock\?orderCode=\d+/);
    await page.getByRole("button", { name: "Giả lập thanh toán thành công" }).click();

    await expect(page).toHaveURL(/\/payment\/success/);
    await expect(page.getByRole("heading", { name: "Thanh toán xong, cảm ơn bạn" })).toBeVisible();
    paidCode = (await page.locator(".order-code").first().innerText()).trim();
    expect(paidCode).toMatch(/^VT-\d{6}-[2-9A-HJ-NP-Z]{4}$/);
  });

  test("quote-only service creates an order without payment", async ({ page }) => {
    await page.goto("/order/chatbot-ai");
    await fillContact(page);
    await page.getByRole("button", { name: "Gửi yêu cầu khảo sát" }).click();
    await expect(page.getByText("VINTA đã nhận yêu cầu")).toBeVisible();
    quoteCode = (await page.locator(".order-code").first().innerText()).trim();
    expect(quoteCode).toMatch(/^VT-/);
  });

  test("admin sees the paid order and moves it to in progress", async ({ page }) => {
    await loginAsAdmin(page);
    await openAdminOrder(page, paidCode);
    await expect(page.locator(".admin-head .status")).toHaveText("Đã cọc");

    await page.getByLabel("Chuyển sang").selectOption("in_progress");
    await page.getByLabel(/Ghi chú cho lịch sử/).fill("Bắt đầu làm sau cuộc gọi E2E");
    await page.getByRole("button", { name: "Lưu trạng thái" }).click();

    await expect(page.getByRole("status")).toHaveText("Đã đổi trạng thái đơn.");
    await expect(page.locator(".admin-head .status")).toHaveText("Đang làm");
  });

  test("admin quotes the survey order and the customer can pay the balance", async ({ page }) => {
    await loginAsAdmin(page);
    await openAdminOrder(page, quoteCode);
    await page.getByLabel("Giá chốt (đ)").fill("6.600.000");
    await page.getByRole("button", { name: "Chốt giá và gửi khách" }).click();
    await expect(page.locator(".admin-head .status")).toHaveText("Đã chốt giá");

    await page.context().clearCookies();
    await page.goto("/order-lookup");
    await page.getByLabel("Mã đơn").fill(quoteCode);
    await page.getByLabel("Email hoặc số điện thoại").fill(CUSTOMER.phone);
    await page.getByRole("button", { name: "Tra cứu" }).click();
    await expect(page.getByRole("button", { name: /Thanh toán 6\.600\.000/ })).toBeVisible();
  });

  test("order lookup rejects the wrong contact", async ({ page }) => {
    await page.goto("/order-lookup");
    await page.getByLabel("Mã đơn").fill(paidCode);
    await page.getByLabel("Email hoặc số điện thoại").fill("0999999999");
    await page.getByRole("button", { name: "Tra cứu" }).click();
    // Next's route announcer is also role=alert, so target the form's own message.
    await expect(page.locator(".form-alert")).toContainText("Không có đơn nào khớp");
    await expect(page.locator(".order-code")).toHaveCount(0);
  });
});
