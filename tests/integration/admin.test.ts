import { beforeEach, describe, expect, it } from "vitest";
import { changeOrderStatus, csvCell, ordersToCsv, saveAdminNote, setQuotedPrice } from "@/server/admin/orders-admin";
import { deleteResourceRow, getResourceRow, parseResourceForm, ResourceWriteError, saveResourceRow } from "@/server/admin/resource-store";
import { getResource } from "@/server/admin/resources";
import { formToSetting, settingToForm } from "@/server/admin/settings-forms";
import { createOrder, getOrderById, listOrderEvents, OrderError } from "@/server/orders";
import { amountDue } from "@/server/payments/service";
import { getSetting } from "@/server/settings";
import { detectImage } from "@/server/uploads";
import { orderInput, resetDatabase, seedWebsiteService } from "../support/fixtures";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.append(name, value);
  return data;
}

function requireResource(key: string) {
  const resource = getResource(key);
  if (!resource) throw new Error(`missing resource ${key}`);
  return resource;
}

const FAQ_FIELDS = {
  questionVi: "Bao lâu thì xong?",
  questionEn: "How long does it take?",
  answerVi: "Từ 5 ngày.",
  answerEn: "From 5 days.",
  groupKey: "general",
  sortOrder: "3",
  isActive: "on",
};

beforeEach(() => {
  resetDatabase();
  seedWebsiteService();
});

describe("admin order actions", () => {
  it("rejects a status jump the admin table does not allow", () => {
    const order = createOrder(orderInput());
    expect(() => changeOrderStatus(order.id, "completed", "admin:1")).toThrow(OrderError);
    expect(getOrderById(order.id)?.status).toBe("new");
  });

  it("records an event with the note when the status changes", () => {
    const order = createOrder(orderInput());
    changeOrderStatus(order.id, "in_progress", "admin:1", "kickoff call done");
    const latest = listOrderEvents(order.id).find((event) => event.toStatus === "in_progress");
    expect(latest).toMatchObject({ fromStatus: "new", toStatus: "in_progress", actor: "admin:1", note: "kickoff call done" });
  });

  it("quotes an order, moves it to quoted and makes the full price payable", async () => {
    const order = createOrder(orderInput());
    const { order: quoted, isEmailed } = await setQuotedPrice(order.id, 7_000_000, "admin:1");
    expect(quoted.status).toBe("quoted");
    expect(quoted.quotedPrice).toBe(7_000_000);
    // No SMTP in tests: the quote is saved even though the email is skipped.
    expect(isEmailed).toBe(false);
    expect(amountDue(quoted)?.amount).toBe(7_000_000);
  });

  it("refuses to quote a finished order", async () => {
    const order = createOrder(orderInput());
    changeOrderStatus(order.id, "in_progress", "admin:1");
    changeOrderStatus(order.id, "completed", "admin:1");
    await expect(setQuotedPrice(order.id, 1_000_000, "admin:1")).rejects.toBeInstanceOf(OrderError);
  });

  it("saves the internal note", () => {
    const order = createOrder(orderInput());
    saveAdminNote(order.id, "call after 5pm");
    expect(getOrderById(order.id)?.adminNote).toBe("call after 5pm");
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas typed by customers", () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("+84 912")).toBe(`"'+84 912"`);
    expect(csvCell(null)).toBe("");
    expect(csvCell(1200)).toBe(`"1200"`);
  });

  it("starts with a UTF-8 BOM and has one line per order plus header", () => {
    const order = createOrder(orderInput());
    const csv = ordersToCsv([order]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain(order.code);
  });
});

describe("generic resource editor", () => {
  it("parses a valid FAQ form and round-trips it through the database", () => {
    const faqs = requireResource("faqs");
    const { values, errors } = parseResourceForm(faqs, form(FAQ_FIELDS));
    expect(errors).toEqual({});
    const id = saveResourceRow(faqs, null, values);
    expect(getResourceRow(faqs, id)).toMatchObject({ questionVi: "Bao lâu thì xong?", sortOrder: 3, isActive: true });
    deleteResourceRow(faqs, id);
    expect(getResourceRow(faqs, id)).toBeNull();
  });

  it("reports required, slug and number errors per field", () => {
    const faqs = requireResource("faqs");
    const { errors } = parseResourceForm(faqs, form({ ...FAQ_FIELDS, questionVi: "", groupKey: "Bad Group", sortOrder: "abc" }));
    expect(Object.keys(errors).sort()).toEqual(["groupKey", "questionVi", "sortOrder"]);
  });

  it("keeps an empty service price as null (quote after survey)", () => {
    const services = requireResource("services");
    const { values } = parseResourceForm(services, form({ basePrice: "", depositPercent: "" }));
    expect(values.basePrice).toBeNull();
    expect(values.depositPercent).toBeNull();
  });

  it("accepts dotted thousands in prices", () => {
    const services = requireResource("services");
    const { values, errors } = parseResourceForm(services, form({ basePrice: "2.500.000" }));
    expect(values.basePrice).toBe(2_500_000);
    expect(errors.basePrice).toBeUndefined();
  });

  it("refuses image URLs that are neither uploads nor https", () => {
    const team = requireResource("team");
    const { errors } = parseResourceForm(team, form({ name: "An", roleVi: "Dev", roleEn: "Dev", avatarUrl: "javascript:alert(1)" }));
    expect(errors.avatarUrl).toBeDefined();
  });

  it("turns a duplicate slug into a write error", () => {
    const categories = requireResource("post-categories");
    const { values } = parseResourceForm(categories, form({ nameVi: "Mẹo", nameEn: "Tips", slug: "meo", sortOrder: "0" }));
    saveResourceRow(categories, null, values);
    expect(() => saveResourceRow(categories, null, values)).toThrow(ResourceWriteError);
  });

  it("never deletes services, which orders reference", () => {
    const services = requireResource("services");
    expect(() => deleteResourceRow(services, 1)).toThrow(ResourceWriteError);
  });

  it("validates quantity bounds across fields", () => {
    const options = requireResource("service-options");
    const { errors } = parseResourceForm(
      options,
      form({ kind: "quantity", key: "pages", labelVi: "Trang", labelEn: "Pages", minQty: "5", maxQty: "2", unitPrice: "0" }),
    );
    expect(errors._form).toBeDefined();
  });
});

describe("settings forms", () => {
  it("flattens localized settings for the form and rebuilds them", () => {
    const contact = getSetting("contact");
    const flat = settingToForm(contact);
    expect(flat.addressVi).toBe(contact.address.vi);
    const rebuilt = formToSetting(contact, { ...flat, addressEn: "District 3" });
    expect(rebuilt.address).toEqual({ vi: contact.address.vi, en: "District 3" });
    expect(rebuilt.phone).toBe(contact.phone);
  });

  it("keeps numeric settings numeric", () => {
    const payment = getSetting("payment");
    expect(formToSetting(payment, { defaultDepositPercent: 40 })).toEqual({ defaultDepositPercent: 40 });
  });
});

describe("upload sniffing", () => {
  it("recognises images by magic bytes and refuses SVG text", () => {
    expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe("jpg");
    expect(detectImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))?.extension).toBe("png");
    expect(detectImage(Buffer.from("RIFF0000WEBPVP8 ", "latin1"))?.extension).toBe("webp");
    expect(detectImage(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
  });
});
