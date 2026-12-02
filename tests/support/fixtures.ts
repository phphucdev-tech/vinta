import { getDb, openDatabase, runMigrations, setDbHandle } from "@/server/db/client";
import { optionChoices, serviceOptions, services } from "@/server/db/schema";
import { setPaymentGateway } from "@/server/payments/gateway";
import type { OrderInput } from "@/lib/validation";

/** Fresh in-memory database per test so cases never share orders or payments. */
export function resetDatabase(): void {
  const handle = openDatabase(":memory:");
  runMigrations(handle.db);
  setDbHandle(handle);
  setPaymentGateway(undefined);
}

export function seedWebsiteService(overrides: Partial<typeof services.$inferInsert> = {}): number {
  const db = getDb();
  const service = db
    .insert(services)
    .values({
      slug: "website",
      category: "infrastructure",
      nameVi: "Website & Landing Page",
      nameEn: "Website & Landing Page",
      summaryVi: "Trang web",
      summaryEn: "Websites",
      basePrice: 3_080_000,
      ...overrides,
    })
    .returning()
    .get();
  const tier = db
    .insert(serviceOptions)
    .values({ serviceId: service.id, kind: "tier", key: "type", labelVi: "Loại", labelEn: "Type" })
    .returning()
    .get();
  db.insert(optionChoices)
    .values([
      { optionId: tier.id, key: "landing", labelVi: "Landing page", labelEn: "Landing page", priceDelta: 0 },
      { optionId: tier.id, key: "company", labelVi: "Website doanh nghiệp", labelEn: "Company website", priceDelta: 2_410_000 },
    ])
    .run();
  return service.id;
}

export function orderInput(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    serviceSlug: "website",
    selections: { type: "company" },
    name: "Nguyễn Thị Lan",
    phone: "0912345678",
    email: "lan@example.com",
    company: undefined,
    requirements: "Cần web giới thiệu tiệm bánh",
    needsInvoice: false,
    invoiceCompany: undefined,
    invoiceTaxCode: undefined,
    invoiceAddress: undefined,
    invoiceEmail: undefined,
    acceptTerms: true,
    locale: "vi",
    ...overrides,
  };
}
